/**
 * 《背文雁》更新协议客户端（v1.15.0）。
 *
 * 【检查 ≠ 更新】v1.10 起两者彻底分离：
 *   - check() 只拉取版本清单、判断有无新版、更新界面状态，绝不下载网页、
 *     绝不替换页面、绝不跳转，用户或启动时调用都不产生任何「更新」动作；
 *   - applyUpdate() 只有用户点了「立即更新」才会执行：网页版应用新 HTML，
 *     APK 版打开官网下载页。没有任何代码路径会自动应用更新。
 *   - 启动后的静默检查仅用于开屏「发现新版本」提示，提示本身也不更新。
 *
 * 【v1.14.0 修复打开出现旧版本画面】软件版（file://）不再做整页热更新：
 *   assets/index.html 与 APK 绑定，旧实现用 document.write 把页面换成新版后，
 *   下次冷启动又从 assets 读回旧版界面，形成「打开旧画面 → 再更新到新版」
 *   的循环。现在软件版点「立即更新」一律打开官网下载页安装新 APK，版本
 *   一次对齐；网页版仍保留热更新，但替换前先盖载入遮罩，消除可见跳变。
 *   配合 pwa-assets/sw.js 的导航网络优先，网页版打开即最新版，不再先出旧页。
 *
 * 两条通道共用清单时间戳防缓存、product / packageName 双重校验、统一相对路径
 * 解析、失败静默降级；全部网络行为旁路于离线背诵主流程：
 *   - file:// 页面且 window.__UPDATE_BASE__ 为空 → 完全跳过，不联网、不报错；
 *   - 清单不可达 / 超时 / 字段缺失 / 校验失败 → 静默结束，绝不阻塞；
 *   - 任何失败都不清理 localStorage、不打断当前作答、不使用 alert。
 *
 * 查询串透传：resolveFrom() 是全模块唯一的 URL 派生工具，使用
 * new URL(rel, baseHref) 解析（中文 APK 文件名自动百分号编码，禁止字符串拼接），
 * 并把当前页 location.search 与清单 URL 的 search 合并继承到派生 URL，
 * 保证带 ?sharecode=... 的分享链接下静态资源不会被访问控制拦截。
 *
 * 本文件不含 JSX，仅导出纯逻辑与一个 React hook；UI 渲染在 pagesExtra.jsx。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { appTip } from './core.js';

/** 本地页面三段版本号，与清单 version / apkVersion / webVersion / versionName 一致。 */
export const APP_VERSION = '1.25.0';
/** 本地版本码，与 APK android:versionCode / versionCode 一致。 */
export const APP_VERSION_CODE = 143;
/** 产品标识，清单双重校验字段之一。 */
export const PRODUCT = '背语雁';
/** 安卓包名，清单双重校验字段之一。 */
export const PACKAGE_NAME = 'com.beiyuyan.wenyan';

/* 官网 / 网页版入口：APK 内是 file:// 页面，相对路径无效，必须用绝对地址。
   openExternal() 在 APK 内走 WenyanExternal 桥接，以系统浏览器打开。 */
/** 官网首页（版本、更新日志、APK 下载）。 */
export const SITE_URL = 'https://xdbzys.github.io/beiyuyan/';
/** 网页版（无需安装，打开即背）。 */
export const WEB_APP_URL = 'https://xdbzys.github.io/beiyuyan/app/';
/** 隐私说明页。 */
export const PRIVACY_URL = 'https://xdbzys.github.io/beiyuyan/privacy.html';

const CHECK_DELAY_MS = 2000;
const REQUEST_TIMEOUT_MS = 5000;
const MAX_HTML_SOURCES = 3;
const IDLE_POLL_MS = 1500;
const MAX_IDLE_POLL = 40;
const WEB_READY_KEY = 'wenyan_web_update_ready';
/** 网页版已实际应用的版本码：独立于 APK 的 APP_VERSION_CODE，避免网页热更新后反复提示。 */
const WEB_APPLIED_VERSION_CODE = 'wenyan_web_applied_version_code';
const BOOTSTRAP_KEY = 'wenyan_bootstrap';
const APK_SHA256_RE = /^[0-9a-f]{64}$/;
/** 上次运行时的版本号，用来判断「刚更新完，第一次打开」。 */
const LAST_VERSION_KEY = 'wenyan_last_version';

/**
 * 历史更新日志（离线内置，随单文件一起打包，断网也能查）。
 *
 * 只记录用户能感知的功能变更：新增 / 调整 / 删除 / 修复。
 * 打包、发布、同步、校验、签名、脚本、构建号等幕后操作一律不写进来。
 * 官网 deploy/changelog.json 由此同源生成，二者内容保持一致。
 */
export const RELEASE_NOTES = [
  {
    version: 'v1.25.0',
    items: [
      '学习 · 温习节奏升级为自适应间隔：记得牢的句子温习越拉越开，老是忘的句子自动加密安排；初学期节奏不变，老记录自动兼容，无需任何设置',
      '学习 · 每轮选题按「紧急度」排定：超期最久的先来、反复答错的惯犯优先，到期题超过一轮容量时保证最需要温习的句子一定入选',
      '默写 · 小结新增「高频错字」诊断：自动聚合本组写错的字，点一下只重练含这个字的句子，薄弱字一目了然',
      '统计 · 「我的」页新增「易错字 Top」：按答错次数列出薄弱字，点一下直接打开词条温习',
      '内容 · 补充 8 条单例句义项的第二条真实课内例句（乃·于是、被·通披、是·判断、亡·灭亡、信·诚信、行·品行、易·容易、求·索求），全库例句增至 719 条',
      '修复 · 全文文案统一为正式术语「温习」，与新功能命名保持一致'
    ]
  },
  {
    version: 'v1.24.0',
    items: [
      '内容 · 补齐 61 个高考高频义项（全库 401 个义项 / 711 条例句）：信（诚信 / 信任 / 随意）、治（医治 / 训练）、望（盼望 / 农历十五）、行（品行 / 将要）、坐（坐下 / 座位）、族（家族）、卒（士兵 / 死）等「摘要里讲了却练不到」的义项全部可背可考',
      '内容 · 修正 2 处例句错误：「战、守、迁皆不及施」正为文天祥《指南录后序》；「则」表条件改用《论语·为政》「学而不思则罔」原句',
      '内容 · 固定结构由 34 条改为 43 条：去掉重复的「无乃……与（欤）」条目，补齐且夫、已而、既而、俄而、未几、无何、比及、至于、庶几、而已 10 个高频结构',
      '学习 · 课文点字新增「本篇考点例句」卡：给出该字在本篇对应的义项、成分、原句、翻译与一键温习，不再只给通用义项',
      '学习 · 词条详情新增「课内篇目」：列出该字出现的全部课文，一键跳到课文原文',
      '学习 · 课文页支持按篇名 / 作者 / 名句搜索，并可只看已默写篇目；默写记录按组保存，显示「第几组 / 共几组」与历史最佳正确率',
      '学习 · 背诵小结新增「重练本轮错题」；错词本支持按字 / 例句 / 义译 / 篇目搜索'
    ]
  },
  {
    version: 'v1.23.2',
    items: [
      '修复 · 更新时退出系统安装界面后再次点更新不再重复下载：同版本已校验安装包直接复用并秒开安装界面，页面明确提示「打开安装界面」',
      '完善 · 下载中断支持断点续传，最终仍以整包 SHA-256 校验为准；版本变化或缓存损坏时自动清理旧包重下',
    ]
  },
  {
    version: 'v1.23.1',
    items: [
      '新增 · 专项训练：背诵页一键按「通假字 / 古今异义 / 词类活用 / 多音字 / 句式考点」成套组卷，走独立温习流程，高考专项突破不再逐词找',
      '新增 · 句式自测：句式页「看例句辨句式」四选一练习，答后给翻译、句式分析与判别规则，末尾出小结并可换一批重练',
      '新增 · 默写错句考点闭环：默写小结新增「温习错句考点」，把错句中挖空的考点字对应词条组成温习队列（上限 30 题）',
      '修复 · 断点回归测试环境：浏览器回归套件改为独立进程组启动与整组回收，不再出现测试间状态串扰',
      '优化 · 通假字标签判定兼容释义「通「X」」写法，词条详情与知识类型统计更准',
      '优化 · 38 个高频义项各补一条真实课内 / 经典用例（如「一狼仍从」「佛印绝类弥勒」），单一例句义项明显减少',
    ]
  },
  {
    version: 'v1.21.0',
    items: [
      '全新 · 界面换为「宣纸朱墨」书卷主题：暖宣纸底、朱砂主色、宋体标题与描金细线；浅色 / 深色 / 护眼三套主题同步重做',
      '新增 · 全局动效：页面切换、换题入场、选项对错反馈（正确轻弹 / 错误轻抖）、底部导航胶囊指示、闪卡入场、引导上滑与弹窗浮现',
      '新增 · 今日任务卡加入进度条与「日课」卷首水印，开始学习后收起为细条',
      '优化 · 顶栏、主按钮、词库三板块、词条详情、闪卡卡面、空态与提示统一为同一套宣纸令牌，彩色开关改为低饱和东方色盘',
      '修复 · 切换底部栏目时回到页面顶部，不再把上一页的滚动位置带过去',
      '优化 · 辅助文字对比度提升，键盘聚焦显示描边；动效会遵循系统的「减少动态效果」设置'
    ]
  },
  {
    version: 'v1.20.0',
    items: [
      '新增 · 背诵页首屏「今日任务」主卡片，展示今日新词、待温习、错词与预计用时；完成后可复盘错词或继续加练',
      '新增 · 判定后微练习扩展为同类句判断、古今异义、词类活用、通假识别、特殊句式五类，可随时切换',
      '完善 · 错词本超过 100 条时分批加载，长列表不再卡顿；更新检查失败与备份恢复失败统一提示并支持重试',
      '完善 · 新手引导、页内提示与错误提示文案集中统一；填空输入时软键盘弹出自动滚动到可视区',
      '修复 · 关闭「考句中成分」后断点续学不再停在空白题面；答完退出重开自动续到下一题，刚答过的句子在冷却期内不重复出现'
    ]
  },
  {
    version: 'v1.19.0',
    items: [
      '内容质量 · 新增作者端词库校验脚本并接入发布门禁，修正 18 条重复补充例句与 1 条缺失出处字段，发布前拦截字段缺失 / 义项重复 / 错配 / 干扰项不足',
      '知识体系 · 词条与解析区展示考频、知识类型与出处标签，旧字段缺失时显示「待标注」；义项按常考高频稳定排序；判定后新增「同类句判断」微练习',
      '背诵体验 · Q2 填空支持常见同义表述并明示标准义译；新增「手滑改判」且不增加当日题量；解析区默认只显示义译与核心例句，其余折叠；新增长按标记掌握并跳过与断点续学',
      '温习调度 · 简化 SM-2 展示「下次温习：X 天后」；新增近 7/30 天遗忘率、高频错误知识类型与纯本地周报',
      '词库与错词本 · 搜索防抖 200ms、最近查看 chips、知识类型筛选与底部快捷操作栏；错词本支持按知识类型筛选、三种排序与错词重测',
      '界面与引导 · 新增页内 Tip、统一空态 / 错误态组件、设置页字号滑块与 SettingsRow；触控热区不小于 44px，输入自动滚动避让键盘，全站令牌化无硬编码纯白纯黑'
    ]
  },
  {
    version: 'v1.18.6',
    items: [
      '修复 · 预发布态清单（安装包大小 0 或校验值缺失）不再误走软件内下载，改为打开官网下载页并提示安装包尚未就绪',
      '修复 · 网页版采用独立已应用版本码判断更新，避免热更新后反复提示；版本比较仍以版本码为准，禁止降级',
      '修复 · 筛选条件无匹配例句时显示明确空态与「重置筛选」按钮，不再静默改用全库题目',
      '完善 · 软件内下载安装包增加 SHA-256 与大小校验，校验失败自动切换备用源，通过后才调起安装器',
      '完善 · 手动检查更新按失败原因区分提示：清单校验失败 / 检查超时 / 网络不可达',
      '新增 · 首次启动三步引导，可跳过且不再提示；新增全局字号倍率令牌与移动端热区、安全区适配',
      '删除 · 下线未使用的听读底层桥接与残留样式，学习进度、错词本与设置均原样保留'
    ]
  },
  {
    version: 'v1.18.5',
    items: [
      '规范 · 字词释义统一采用正式术语「义译」（现代义译、义译 + 例句、看这句义译、全部义译等），语法与句意说明采用「语义」',
      '规范 · 重做已做题统一称「温习」，错题记录统一称「错词本」；口语化的按钮与提示语改为正式表述',
      '修正 · 顶栏与学习概览的词库统计改为按数据动态计算，明确区分高考必考词与高频补充词'
    ]
  },
  {
    version: 'v1.18.4',
    items: [
      '调整 · 闪卡「只显示例句」改为每次点开都重新随机：翻到新卡、切换显示模式往返、切到其他页再切回闪卡，例句顺序都会重新打乱，不再被缓存成固定顺序，每次都是一套新的随机自测'
    ]
  },
  {
    version: 'v1.18.3',
    items: [
      '调整 · 闪卡「只显示例句」模式下例句顺序打乱：不再按义项顺序连续排列，同一义项的多句也会分散开，避免靠固定位置猜义项，更像随机自测',
      '调整 · 闪卡底部中间「看义译」按钮：点击后直接跳到「义译 + 例句」并展开显示全部义译，不再需要多点一次「展开」'
    ]
  },
  {
    version: 'v1.18.2',
    items: [
      '调整 · 闪卡背词默认改为「只显示例句」：翻开先只有例句，自己回想这个字在句中的义译，更贴合背诵自测；原「义译 + 例句」模式完整保留，随时可切回',
      '新增 · 「只显示例句」模式下每条例句下加了「看这句义译」按钮：背完可逐句单独展开核对，显示该字在这一句里的义译与全句翻译，一句一个开关、互不影响，换词或换模式自动收起'
    ]
  },
  {
    version: 'v1.18.1',
    items: [
      '修复 · 答过的题短时间内仍会重复出现：旧版冷却在「这个义项只剩刚答过的那一句」或「开启艾宾浩斯、到期题不够」时会失效，刚答过的句子会被再次抽出。现改为组题阶段直接换一句或跳过该句，单句义项与多句义项、开 / 关记忆法都一致遵守冷却',
      '完善 · 冷却时间戳在答完当刻立即写入本地，退出软件或中途被系统强退后再进来，仍按剩余冷却时间继续避免重复，不会因为重开软件而把「答过先别再出」的规则清零'
    ]
  },
  {
    version: 'v1.18.0',
    items: [
      '改版 · 「温习」从跳转背诵页改为打开独立温习界面（像背群英一样进入专门界面）：有专属顶栏（返回 / 标题 / 退出）与答题进度条，隐藏词库切换、常用开关、更多设置等背诵页控件，界面更聚焦；退出后回到你进入温习前的页面（我的 / 词库 / 错词本等）',
      '完善 · 温习界面固定用「语境判义项」答题，继续沿用原来的出题与判分逻辑；底部导航与全局顶栏在温习时隐藏，返回键可随时退出温习'
    ]
  },
  {
    version: 'v1.17.9',
    items: [
      '校正 · 固定句式知识性错误：「如……何」的省略号被丢成「如何」，导致与另一固定句式「如何/何如」(怎么样) 混淆成两个「如何」，还与例句「如太行、王屋何？」及译法「把……怎么办」三处矛盾。现按高考权威改回拆开式「如……何 / 奈……何 / 若……何」(中间插名词代词，译「把……怎么样」)，不拆开式「何如 / 如何 / 若何 / 奈何」(译「怎么样/怎么办」) 单列，二者不再混淆',
      '完善 · 固定句式标志、规则与「何」字考点同步补上「省略号不能丢」的辨析：认准「如……何」中间要夹名词代词、「奈何/何如」不拆开，避免省略号丢失造成句式误判'
    ]
  },
  {
    version: 'v1.17.8',
    items: [
      '校正 · 文言文固定句式知识：「得无」「无乃」等揣测结构的句末疑问语气词（乎 / 与 / 欤 / 耶 / 邪）本可替换、译法不变，原先把格式写死为「得无……乎 / 无乃……乎」，现补全为可换语气词并注明同义结构（得毋 / 得微 / 得非），与「得无教我猎虫所耶」等例句不再矛盾',
      '校正 · 「无乃……欤」条目与例句「无乃尔是过与」用字不一致：现统一为「无乃……与（欤）」并注明与上条同结构、译法相同；「其……乎 / 岂…… / 安……」等反问格式同样补注句末语气词可换',
      '完善 · 固定句式规则与考场提示新增通用规律：认准「得无 / 无乃」等前半结构才是关键，不必拘泥末字是不是「乎」；「得」字条考点的「得无」释义同步补全'
    ]
  },
  {
    version: 'v1.17.7',
    items: [
      '修复 · 背诵页「考句中成分」开关中途重开导致判分错误：关闭成分后直接答 Q2、此时再把开关打开，会误显示「Q1 错误」并把答对的 Q2 一起判错、错收录错词本。现已让中途重开时回到未答的 Q1 正常作答，并加判分兜底——Q1 没作答过就不计入对错',
      '修复 · 「我的」页每日任务错误提示「艾宾浩斯记忆法已开启」：关闭记忆法时，只要历史留下到期记录仍会显示到期温习数并宣称记忆法已开启。现改为关闭记忆法时不再把 due 当作今日到期，提示回到「暂无到期温习内容」',
      '修复 · 专项温习从中间题开始：新开一轮温习若沿用上一轮「开始新一轮」累加的轮次，超过 10 题时会从第 (roundKey%页数)×10 题开始、甚至漏掉第一题。现已在新温习开始时把轮次归零，始终从第一题出起'
    ]
  },
  {
    version: 'v1.17.6',
    items: [
      '调整 · 背诵页「例句模式」（一义一句 / 同义多句）开关从「更多设置」提到常用开关区，与「难度」并列常显，无需展开即可切换：关 = 一义一句（每个义译每轮只出一句，最久没考的优先），开 = 同义多句（同一义译多带一句例句，两例之间至少隔 4 题）',
      '优化 · 记句冷却改为结合记忆法：每条例句按各自艾宾浩斯曲线到期间隔决定多久不再重复出现——答错约 10 分钟、新学 / 刚对封顶 30 分钟，回答过一句后短时间内不会马上再出现另一句；艾宾浩斯开启时仍直接按到期排期'
    ]
  },
  {
    version: 'v1.17.5',
    items: [
      '新增 · 背诵页「考句中成分」开关（常显在背诵页常用开关区，主题色天平图标）：关闭后，背诵时跳过「该词在句中充当什么成分」这一问（Q1），直接考「现代义译」（Q2）；开启则先判成分再定义译，与原流程一致。默认开',
      '修复 · 关掉「考句中成分」后，新一题会空白无题：下一题函数用了空依赖的 useCallback，闭包捕获的是旧设置，关掉开关后新题仍被旧值设为 Q1、又被隐藏，现已让该函数读取最新设置'
    ]
  },
  {
    version: 'v1.17.4',
    items: [
      '修复 · 课文详情页打开即闪退/白屏：上一版「判断成分」开关所在的课文详情组件，把一个 useMemo 写在了「篇目列表」提前返回之后，导致列表态与详情态 Hooks 数量不一致，React 整页崩溃——开关工具栏因此完全不显示。已把该 useMemo 移到提前返回之前，详情页与「判断成分」开关恢复正常',
      '说明 · 此修复不影响离线进度与设置；已装旧版（含网页版与安卓版）打开后会自动收到本更新提示'
    ]
  },
  {
    version: 'v1.17.3',
    items: [
      '修复 · 成分判定全词库复核（非单字）：遍历 341 个义项并模拟全部课文逐字标注，修正「属/其」两处误判——「桑竹之属」的「属」由谓语改为宾语、「其一犬坐」的「其」由主语改为定语；与「倍」同属一类（某义项在一篇是谓语、在另一篇是其他成分，按例句出处分别判定）',
      '优化 · 「判断成分」开关与按例句匹配的逻辑已是词库级通用能力，覆盖全部 138 词、所有课文，不再局限于单个字'
    ]
  },
  {
    version: 'v1.17.2',
    items: [
      '新增 · 课文逐字标注新增「判断成分」独立开关：默认关闭，关时只显示现代义译；开启后考点字再显示句子成分（与「显示标注」拆成两个开关，互不影响）',
      '修复 · 课文成分判定更严谨：只按本篇考点例句匹配义项，无明确依据的不强行判断成分；如《过秦论》「十倍之地」的「倍」由谓语修正为定语'
    ]
  },
  {
    version: 'v1.17.1',
    items: [
      '修复 · 安卓版升级安装后一打开就闪退：安装包内一个组件类名写错，系统启动应用时找不到会直接崩溃，现已修正；已装旧版请到官网下载页重新安装一次即可恢复',
      '优化 · 应用内下载安装包时，外部存储暂不可用的设备自动改用内部存储，下载更稳'
    ]
  },
  {
    version: 'v1.17.0',
    items: [
      '修复 · 手机返回键改为逐级返回：从各级页面一层层退回背诵页，不再按一次就退出应用；确认弹层、词条详情、课文详情都优先逐层关闭',
      '新增 · 背诵页答题后的「详细考点」也能按用法筛选：一词多义给选项，点一个只看这一个义项的例句，与词库详情一致',
      '调整 · 错词页取消「全部错题温习」按钮，错题汇编为「错词本」，可在背诵页与实词 / 虚词并列直接选择成套温习',
      '调整 · 温习功能回到背群英的做法并优化：复用背诵流程出题、温习入口提供错词本专项温习与最近练习词条（点进词条详情温习），不再另做独立温习页',
      '新增 · 课文逐字标注同时显示「成分 + 义译」，一键开关，义译与该字义项对应'
    ]
  },
  {
    version: 'v1.16.0',
    items: [
      '优化 · 安卓版更新做到软件内完成：点「下载并更新」直接在软件里下载安装包，带进度条，下载完自动跳到安装界面，不用再开浏览器手动下载',
      '优化 · 下载优先走 CDN 直链（清单 apkUrlCdn），没有则走官网直链，整体更快'
    ]
  },
  {
    version: 'v1.15.0',
    items: [
      '修复 · 旧版本能正确检测到新版本更新：不再依赖 APK 大小判断，版本号更高即提示更新',
      '新增 · 例句范围增加「全部」选项，可同时练习课内、真题和课外例句',
      '新增 · 不答题也可以跳到下一题，方便快速浏览',
      '调整 · 未收录课文的例句不再显示「课文原文」按钮，避免点了跳不到',
      '新增 · 词库词条详情显示掌握程度（完全掌握 / 单义掌握）与答题情况',
      '新增 · 词条详情按不同用法筛选例句，点哪个义项只看那个义项的例句',
      '新增 · 课文阅读页可切换显示句子成分和翻译',
      '调整 · 答对但未掌握的义项下次优先换另一条例句，避免重复练同一句',
      '优化 · 词性选择从下拉框改为横向 chip，更直观',
      '新增 · 「我的」页新增每日任务，配合艾宾浩斯记忆法安排今日温习与新学',
      '新增 · 高考真题例句扩充到 58 条，例句范围新增「真题」选项可直接练高考原句',
      '调整 · 软件名改为「背文雁」'
    ]
  },
  {
    version: 'v1.13.2',
    items: [
      '调整 · 背诵页常用开关改为背群英同款彩色磁贴：2 列排布、带图标与当前状态，点整块即可切换',
      '调整 · 开关用颜色区分开与关，浅色 / 深色 / 护眼三套配色都清晰可读',
      '调整 · 收紧手机端留白，题目和四个选项打开软件依旧首屏可见'
    ]
  },
  {
    version: 'v1.13.1',
    items: [
      '调整 · 背诵页常用开关改为紧凑排布，题目和选项打开软件就能看到',
      '调整 · 「答后展开词条全文」收进「更多设置」，常显区只留常用开关'
    ]
  },
  {
    version: 'v1.13.0',
    items: [
      '新增 · 答题后可展开该词在词库里的全部内容：全部义译、例句、考点与关联词，附开关控制',
      '调整 · 自动下一题、自动标记掌握、隐藏已掌握、难度、作答方式等常用开关直接平铺在背诵页，不用点开就能看到和切换',
      '新增 · 软件版可用音量键翻到下一题（背群英同款），带独立开关；网页版键盘也能操作',
      '调整 · 常用开关从折叠面板移出，低频设置仍收在「更多设置」，避免重复'
    ]
  },
  {
    version: 'v1.12.0',
    items: [
      '新增 · 答题音效：每次作答即时反馈，答对与答错用两种不同音效',
      '新增 · 提供 5 套音效，可分别试听答对与答错，并可随时开关',
      '调整 · 「下一题间隔」改为左右滑动的滚轮选择',
      '新增 · 间隔时间增加到 10 档，补上「立即」和 0.5 秒、1.5 秒等档位',
      '修复 · 选「立即」后答完直接进下一题，不再强制等待 1 秒'
    ]
  },
  {
    version: 'v1.11.0',
    items: [
      '新增 · 「我的」新增「打开官网」「打开网页版」入口，一键直达',
      '调整 · 官网版本信息与更新日志打开即显示，不用再等联网加载',
      '调整 · 网页版再次打开直接读本地缓存，并新增载入画面，不再白屏等待',
      '调整 · 官网页面图片全部换成软件图标，页面主色改为同款红色'
    ]
  },
  {
    version: 'v1.10.0',
    items: [
      '调整 · 检查更新只查询版本清单，不再自动替换页面；必须点「立即更新」才会执行',
      '调整 · 开屏提示只告知有新版本，不会自动更新；点「立即更新」才下载',
      '新增 · 「我的」新增更新日志，可查看每个版本的功能变更',
      '新增 · 更新完成后首次打开会提示已更新，并显示本次更新日志',
      '调整 · 更新日志只列功能变化，去掉与功能无关的内容'
    ]
  },
  {
    version: 'v1.9.0',
    items: [
      '新增 · 句式覆盖高考全部考点：9 类句式 44 条例句，另有 34 个固定结构速查',
      '新增 · 打开软件发现新版本时开屏提示，可「以后再说」或「不再提示该版本」',
      '新增 · 护眼模式，顶栏主题改为浅色 / 深色 / 护眼三档切换',
      '调整 · 官网图标统一为红底「言」'
    ]
  },
  {
    version: 'v1.8.0',
    items: [
      '新增 · 艾宾浩斯记忆法开关，答对后间隔递增、答错 10 分钟后再来',
      '调整 · 同一个义译的例句不再连着考，答过又没掌握的例句短时间内不重复',
      '调整 · 删除本轮进度，改为所选词库掌握进度（实词 / 虚词）',
      '新增 · 闪卡可切换「义译 + 例句 / 只显示例句」',
      '调整 · 自动标记掌握移到背诵页，闪卡不再出现语境模式的设置',
      '调整 · 关联词只显示词库已收录的字；温习入口移到「我的」前部'
    ]
  },
  {
    version: 'v1.7.0',
    items: [
      '调整 · 删除「义项」分类，只分实词 120 / 虚词 18 两大板块',
      '新增 · 每个义译配多条例句，背诵时随机抽取，可切换「同义多句」',
      '新增 · 手动标记掌握；某个义译的全部例句都答对才自动标记掌握',
      '新增 · 每个词配易混 / 近义 / 反义关联词',
      '修复 · 切换底部板块后背诵页不再重新抽题'
    ]
  }
];

/** 本次会话是否已完成启动静默检查（模块级，document.write 换页后重置）。 */
let autoCheckStarted = false;

/* ------------------------------------------------------------------ *
 * 统一 URL 工具（全局复用，禁止在其它地方手写字符串拼接）
 * ------------------------------------------------------------------ */

/** @returns {string} 当前页面完整 URL（含查询串） */
function pageHref() {
  try { return String(window.location.href || ''); } catch (error) { return ''; }
}

/** @returns {boolean} 是否运行在 APK 的 file:// WebView 内 */
function isFileProtocol() {
  try { return window.location.protocol === 'file:'; } catch (error) { return false; }
}

/** 把注入的 UPDATE_BASE 规范化为以 / 结尾、保留查询串的绝对 URL。 */
function normalizeBase(raw) {
  if (!raw) return '';
  try {
    const url = new URL(String(raw));
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    url.hash = '';
    return url.href;
  } catch (error) {
    return '';
  }
}

/** 读取 MainActivity 内存注入的站点根地址。 */
function injectedBase() {
  try {
    const raw = window.__UPDATE_BASE__;
    return typeof raw === 'string' ? raw.trim() : '';
  } catch (error) {
    return '';
  }
}

/**
 * 计算清单基准候选。
 * - file:// 且无 __UPDATE_BASE__ → 空数组（完全跳过检查，等价上一版离线行为）；
 * - 有注入值 → 只用注入值（可含 ?sharecode=...，由 resolveFrom 透传）；
 * - 网页版 → 当前目录与其上级目录两个候选，命中 product 校验者为准。
 *   version.json 只在站点根维护，故优先上级目录，避免在 /app/ 下产生一次
 *   预期 404（浏览器会把它记成 console error）；app-update.json 在 /app/
 *   有等价副本，故优先当前目录，让副本真正被使用且相对路径自洽。
 * @param {string} [fileName] 清单文件名，用于决定候选顺序
 * @returns {string[]} 基准 URL 数组
 */
function updateBases(fileName) {
  const injected = normalizeBase(injectedBase());
  if (isFileProtocol()) return injected ? [injected] : [];
  if (injected) return [injected];
  let here = '';
  let parent = '';
  try {
    here = new URL('./', pageHref()).href;
    parent = new URL('../', pageHref()).href;
  } catch (error) {
    return [];
  }
  const ordered = fileName === 'version.json' ? [parent, here] : [here, parent];
  const result = [];
  ordered.forEach(function (base) {
    if (result.indexOf(base) < 0) result.push(base);
  });
  return result;
}

/**
 * 把来源 URL 的查询串合并继承到目标 URL（目标已有同名参数优先保留）。
 * @param {URL} target 目标 URL 对象（原地修改）
 * @param {string[]} sources 需要继承的 URL / 查询串来源
 * @returns {URL} target
 */
function inheritQuery(target, sources) {
  sources.forEach(function (source) {
    if (!source) return;
    let params;
    try {
      params = new URL(String(source), pageHref()).searchParams;
    } catch (error) {
      return;
    }
    params.forEach(function (value, key) {
      if (!target.searchParams.has(key)) target.searchParams.append(key, value);
    });
  });
  return target;
}

/**
 * 全模块唯一的相对路径解析工具。
 *
 * 用 new URL(rel, baseHref) 完成解析（禁止字符串拼接），中文文件名由浏览器
 * 自动百分号编码；随后继承当前页与基准 URL 的查询串，保证分享链接凭据透传。
 *
 * @param {string} rel 相对路径（或可选的绝对 apkUrlCdn）
 * @param {string} baseHref 基准 URL，通常是实际拿到响应的清单 URL
 * @returns {string} 解析后的绝对 URL；rel 为空时返回空串
 */
export function resolveFrom(rel, baseHref) {
  const relative = String(rel == null ? '' : rel);
  if (!relative) return '';
  const base = new URL(String(baseHref || pageHref()), pageHref());
  const target = new URL(relative, base);
  inheritQuery(target, [pageHref(), base.href]);
  return target.href;
}

/**
 * 生成带时间戳的清单 URL（防缓存），并继承查询串。
 * @param {string} fileName 清单文件名，如 'version.json'
 * @param {string} baseHref 基准 URL
 * @returns {string}
 */
export function manifestUrl(fileName, baseHref) {
  const href = resolveFrom(fileName, baseHref);
  if (!href) return '';
  const url = new URL(href);
  url.searchParams.set('v', String(Date.now()));
  return url.href;
}

/** 官网下载页 URL：从清单 URL 推导站点根并挂上 #download。 */
function downloadPageUrl(manifest) {
  const url = new URL(resolveFrom('./', manifest.url));
  if (/\/app\/$/.test(url.pathname)) {
    url.pathname = url.pathname.slice(0, -4);
  }
  url.hash = 'download';
  return url.href;
}

/* ------------------------------------------------------------------ *
 * 网络层：单次请求、超时、静默失败
 * ------------------------------------------------------------------ */

/**
 * 带超时的单次 GET，不重试、不产生重试风暴。
 * @param {string} url 目标 URL
 * @param {number} timeoutMs 超时毫秒
 * @returns {Promise<Response>}
 */
function fetchResponse(url, timeoutMs) {
  return new Promise(function (resolve, reject) {
    let settled = false;
    const timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      reject(new Error('请求超时'));
    }, Math.max(1000, timeoutMs));
    try {
      fetch(url, { cache: 'no-store', redirect: 'follow', credentials: 'omit' })
        .then(function (resp) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (!resp || !resp.ok) {
            reject(new Error('HTTP ' + (resp ? resp.status : 0)));
            return;
          }
          resolve(resp);
        })
        .catch(function (err) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(err);
        });
    } catch (err) {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    }
  });
}

/**
 * 读取响应正文并解码为 UTF-8 文本；gzip 源在支持 DecompressionStream 时解压。
 * @param {Response} response fetch 响应
 * @returns {Promise<string>}
 */
async function readBodyText(response) {
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('当前环境不支持 gzip 解压');
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).text();
  }
  return new TextDecoder('utf-8').decode(bytes);
}

/**
 * 把单次清单请求异常归类，供手动检查给出可区分的提示。
 * @param {string} stage 'fetch'|'json'
 * @param {unknown} error 异常
 * @returns {string} network / timeout / http_404 / json_invalid
 */
function classifyFetchError(stage, error) {
  const msg = String(error && error.message ? error.message : error);
  if (stage === 'json') return 'json_invalid';
  if (msg === '请求超时') return 'timeout';
  if (/HTTP 404\b/.test(msg)) return 'http_404';
  return 'network';
}

/**
 * 多基准拉取清单，返回第一个通过 product / packageName 双重校验的结果。
 * 全部失败时返回带 failures 原因集合的失败结果，供手动检查区分提示；
 * 静默检查与离线路径仍表现为「无清单」，绝不阻塞学习。
 * @param {string} fileName 清单文件名
 * @returns {Promise<{data: object|null, url: string, base: string, failures: string[]}|null>}
 */
async function fetchManifest(fileName) {
  const bases = updateBases(fileName);
  if (!bases.length) return null;
  const failures = [];
  for (let i = 0; i < bases.length; i += 1) {
    const url = manifestUrl(fileName, bases[i]);
    if (!url) continue;
    let data;
    try {
      const response = await fetchResponse(url, REQUEST_TIMEOUT_MS);
      const text = await readBodyText(response);
      try {
        data = JSON.parse(text);
      } catch (jsonError) {
        if (failures.indexOf('json_invalid') < 0) failures.push('json_invalid');
        continue;
      }
    } catch (error) {
      const reason = classifyFetchError('fetch', error);
      if (failures.indexOf(reason) < 0) failures.push(reason);
      continue;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      if (failures.indexOf('json_invalid') < 0) failures.push('json_invalid');
      continue;
    }
    if (data.product !== PRODUCT || data.packageName !== PACKAGE_NAME) {
      if (failures.indexOf('product_mismatch') < 0) failures.push('product_mismatch');
      continue;
    }
    return { data: data, url: url, base: bases[i], failures: failures };
  }
  return { data: null, url: '', base: '', failures: failures };
}

/* ------------------------------------------------------------------ *
 * 通道 A：网页内容热更新
 * ------------------------------------------------------------------ */

/**
 * 版本闸门：响应正文必须含目标 webVersion，防止 CDN 缓存把页面回退到旧版。
 * @param {string} text HTML 正文
 * @param {string} want 目标版本号
 * @returns {boolean}
 */
function passesVersionGate(text, want) {
  if (!want) return false;
  const match = /APP_VERSION\s*=\s*['"]([\d.]+)['"]/.exec(text);
  if (match) return match[1] === want;
  return text.indexOf('"' + want + '"') >= 0
    || text.indexOf("'" + want + "'") >= 0
    || text.indexOf(want) >= 0;
}

/** 空闲后再 reload，避免打断当前作答。 */
function scheduleIdleReload(appliedCode) {
  let attempts = 0;
  const tick = function () {
    attempts += 1;
    if (attempts > MAX_IDLE_POLL) return;
    try {
      if (appliedCode) window.localStorage.setItem(WEB_APPLIED_VERSION_CODE, String(appliedCode));
      window.localStorage.removeItem(WEB_READY_KEY);
    } catch (error) { /* 忽略 */ }
    try { window.location.reload(); } catch (error) { /* 忽略 */ }
  };
  setTimeout(tick, IDLE_POLL_MS);
}

/** 整页替换前盖住当前画面的载入层 id。 */
const UPDATE_COVER_ID = 'wenyanUpdateCover';

/**
 * 整页替换前先盖一层「正在更新」载入画面：
 * 避免用户看到旧界面瞬间跳成新界面（这也是旧版本画面被感知到的原因之一）。
 * 新 HTML 自带 bootSplash，document.write 后由它无缝接管，React 挂载后移除。
 */
function coverWithLoading() {
  try {
    if (document.getElementById(UPDATE_COVER_ID)) return;
    const cover = document.createElement('div');
    cover.id = UPDATE_COVER_ID;
    cover.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;'
      + 'display:flex;flex-direction:column;align-items:center;justify-content:center;'
      + 'gap:12px;background:#fff;color:#1e293b;'
      + 'font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif');
    const icon = document.createElement('div');
    icon.setAttribute('style', 'width:64px;height:64px;border-radius:18px;'
      + 'background:#C62828;color:#101010;font-size:48px;line-height:64px;'
      + 'text-align:center;font-weight:700');
    icon.textContent = '言';
    const label = document.createElement('div');
    label.setAttribute('style', 'font-size:14px;opacity:.7');
    label.textContent = '正在更新到新版本…';
    cover.appendChild(icon);
    cover.appendChild(label);
    document.body.appendChild(cover);
  } catch (error) { /* 无 body 或 DOM 异常时静默跳过，不阻塞更新 */ }
}

/** 替换失败时移除载入层，让用户回到原页面而不是卡在遮罩上。 */
function removeLoadingCover() {
  try {
    const cover = document.getElementById(UPDATE_COVER_ID);
    if (cover && cover.parentNode) cover.parentNode.removeChild(cover);
  } catch (error) { /* 忽略 */ }
}

/**
 * 应用新 HTML（仅网页版；软件版 file:// 已在 applyUpdate 跳过此路径）：
 * - 替换前盖载入遮罩，document.write 后由新页面 bootSplash 接管；
 * - document.write 替换，不清理任何 localStorage，进度 / 错词本 / 设置原样保留；
 * - 记录已应用的网页版版本码，避免再次检查时重复提示。
 * @param {string} newHtml 通过版本闸门的新页面
 * @returns {Promise<boolean>} true=已替换；false=替换异常
 */
async function applyWebHtml(newHtml, appliedCode) {
  coverWithLoading();
  try {
    try {
      if (appliedCode) window.localStorage.setItem(WEB_APPLIED_VERSION_CODE, String(appliedCode));
      window.localStorage.removeItem(WEB_READY_KEY);
    } catch (error) { /* 忽略 */ }
    document.open();
    document.write(newHtml);
    document.close();
    return true;
  } catch (error) {
    removeLoadingCover();
    return false;
  }
}

/**
 * 通道 A 状态机：S1 清单 → S2 校验 → S3 版本比对 → S5 多源下载
 * → S7 版本闸门 → 替换 / 就绪。任何失败静默降级。
 * @param {{data: object, url: string}|null} manifest app-update.json 结果
 * @returns {Promise<string>} 'skip'|'latest'|'applied'|'ready'|'failed'
 */
async function runWebChannel(manifest) {
  if (!manifest || !manifest.data) return 'skip';
  const data = manifest.data;
  const want = String(data.webVersion || '');
  const remoteCode = Number(data.webVersionCode);
  if (!want || !Number.isFinite(remoteCode)) return 'skip';
  let appliedWebCode = 0;
  try { appliedWebCode = Number(window.localStorage.getItem(WEB_APPLIED_VERSION_CODE) || 0); } catch (error) { /* 忽略 */ }
  if (!(remoteCode > appliedWebCode && want !== APP_VERSION)) return 'latest';

  const sources = [data.webHtmlUrl, data.webUrl, data.webGzUrl]
    .filter(function (item) { return typeof item === 'string' && item.length > 0; })
    .slice(0, MAX_HTML_SOURCES);

  for (let i = 0; i < sources.length; i += 1) {
    let href = '';
    try { href = resolveFrom(sources[i], manifest.url); } catch (error) { continue; }
    if (!href) continue;
    try {
      const response = await fetchResponse(href, REQUEST_TIMEOUT_MS);
      const text = await readBodyText(response);
      if (!text || !(text.indexOf('<!doctype') >= 0 || text.indexOf('<html') >= 0)) continue;
      if (!passesVersionGate(text, want)) continue;
      const applied = await applyWebHtml(text, remoteCode);
      return applied ? 'applied' : 'ready';
    } catch (error) {
      // 该源失败（下载失败 / gzip 不支持 / 版本闸门不通过）：换下一个源
    }
  }
  return 'failed';
}

/* ------------------------------------------------------------------ *
 * 通道 B：APK 版本更新（P0 不做应用内安装）
 * ------------------------------------------------------------------ */

/**
 * 判定 APK 是否有可用更新。
 * v1.15.0 修复：版本检测不再依赖 apkSize/sha256 —— 只要 versionCode 比本地高就算有更新，
 * apkSize/sha256 只用于判断能否直接下载安装。预发布态（apkSize=0）也能检测到新版。
 * @param {{data: object, url: string}|null} manifest version.json 结果
 * @returns {object|null} 更新信息；清单不可达时 null
 */
function evaluateApk(manifest) {
  if (!manifest || !manifest.data) return null;
  const data = manifest.data;
  const size = Number(data.apkSize);
  const sha = typeof data.apkSha256 === 'string' ? data.apkSha256 : '';
  const usable = Number.isFinite(size) && size > 0 && APK_SHA256_RE.test(sha);
  const remoteCode = Number(data.apkVersionCode);
  const minCode = Number(data.minVersionCode);
  // 版本检测独立于 APK 可用性：versionCode 更高就有更新，无论 APK 是否已上传
  const versionNewer = (Number.isFinite(remoteCode) && remoteCode > APP_VERSION_CODE)
    || (Number.isFinite(minCode) && APP_VERSION_CODE < minCode);
  return {
    usable: usable,
    hasUpdate: versionNewer,
    version: String(data.apkVersion || data.version || ''),
    versionCode: remoteCode,
    changelog: String(data.changelog || ''),
    releaseDate: String(data.releaseDate || ''),
    minSdk: Number(data.minSdk) || 21,
    apkSize: size,
    apkSha256: sha,
    downloadUrl: downloadPageUrl(manifest),
    // 应用内直接下载用的 APK 直链：apkUrlCdn（若有且为绝对地址）优先于 apkUrl，
    // 两者都相对清单 URL 解析成绝对地址，交给原生 HttpURLConnection 下载。
    apkDirectUrl: (typeof data.apkUrl === 'string' && data.apkUrl)
      ? resolveFrom(data.apkUrl, manifest.url) : '',
    // 只允许 http/https 绝对地址：拦截 javascript:/file:/data: 等伪协议。
    apkCdnUrl: (function () {
      const raw = typeof data.apkUrlCdn === 'string' ? data.apkUrlCdn.trim() : '';
      if (!raw) return '';
      try {
        const u = new URL(raw);
        return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
      } catch (error) {
        return '';
      }
    })()
  };
}

/**
 * 依据清单失败原因给出可区分的手动检查提示。
 * @param {Array<{failures: string[]}>} manifests 两个通道的清单结果
 * @returns {string}
 */
function failureMessage(manifests) {
  const reasons = [];
  manifests.forEach(function (m) {
    if (m && Array.isArray(m.failures)) reasons.push.apply(reasons, m.failures);
  });
  const set = new Set(reasons);
  if (set.has('http_404') || set.has('product_mismatch') || set.has('json_invalid')) {
    return '清单校验失败，请稍后重试';
  }
  if (set.has('timeout')) return '检查超时，请检查网络';
  return '网络不可达，请检查网络';
}

/**
 * 用系统浏览器 / Intent 打开官网下载页；网页版退化为 window.open。
 * @param {string} url 目标地址
 */
export function openExternal(url) {
  if (!url) return;
  try {
    const bridge = window.WenyanExternal;
    if (bridge && typeof bridge.open === 'function') {
      bridge.open(url);
      return;
    }
  } catch (error) { /* 落到网页实现 */ }
  try {
    const win = window.open(url, '_blank');
    if (!win) window.location.href = url;
  } catch (error) {
    try { window.location.href = url; } catch (ignored) { /* 静默降级 */ }
  }
}

/**
 * 当前运行环境是否支持「应用内下载并安装 APK」。
 * 仅软件版(file://) 且原生注入了 WenyanUpdate.download 时为真；网页版恒假。
 * @returns {boolean}
 */
export function inAppSupported() {
  try {
    const bridge = window.WenyanUpdate;
    return !!(bridge && typeof (bridge.downloadVerified || bridge.download) === 'function');
  } catch (error) {
    return false;
  }
}

/* ------------------------------------------------------------------ *
 * React hook：检查只查询，更新必须用户手动触发
 * ------------------------------------------------------------------ */

const INITIAL_STATE = Object.freeze({
  status: 'idle',
  message: '尚未检查更新',
  checking: false,
  apk: null,
  manifest: null,
  webManifest: null,
  applying: false,
  applyResult: '',
  downloadProgress: 0,
  downloadStatus: '',
  apkCached: false,
  lastCheckedAt: 0
});

/**
 * 查询原生层是否已缓存与目标版本一致、校验通过的安装包。
 * 网页版或旧壳没有 hasCachedApk 接口时返回 false，行为与旧版完全一致。
 */
export function cachedApkReady(info) {
  try {
    const bridge = window.WenyanUpdate;
    return !!(bridge && typeof bridge.hasCachedApk === 'function'
      && info && typeof info.apkSha256 === 'string' && APK_SHA256_RE.test(info.apkSha256)
      && bridge.hasCachedApk(info.apkSha256, Number(info.apkSize) || 0));
  } catch (error) {
    return false;
  }
}

/**
 * 版本更新控制器。在 App 根组件调用一次，返回值经 AppContext 传给「我的」页。
 *
 * check()       只拉取清单、判断状态，绝不下载 / 替换 / 跳转；
 * applyUpdate() 仅由用户点「立即更新」调用，才真正执行网页替换或打开下载页。
 * 启动静默检查只为开屏提示服务，不会触发任何更新动作。
 */
export function useUpdateCheck() {
  const [state, setState] = useState(function () { return Object.assign({}, INITIAL_STATE); });
  const runningRef = useRef(false);

  // 上次运行的版本与本次不同 → 刚更新完，第一次打开要展示更新日志。
  const [justUpdated, setJustUpdated] = useState(function () {
    let prev = '';
    try { prev = String(window.localStorage.getItem(LAST_VERSION_KEY) || ''); } catch (error) { return null; }
    return prev && prev !== APP_VERSION ? { from: prev, to: APP_VERSION } : null;
  });

  useEffect(function () {
    try { window.localStorage.setItem(LAST_VERSION_KEY, APP_VERSION); } catch (error) { /* 忽略 */ }
  }, []);

  const dismissUpdated = useCallback(function () { setJustUpdated(null); }, []);

  const check = useCallback(async function check(silent) {
    const isSilent = silent !== false;
    if (runningRef.current) return;

    if (!updateBases().length) {
      setState(function (prev) {
        return Object.assign({}, prev, {
          status: 'skipped',
          message: '更新检查已关闭 · 离线可用',
          checking: false
        });
      });
      return;
    }

    runningRef.current = true;
    if (!isSilent) {
      setState(function (prev) {
        return Object.assign({}, prev, { status: 'checking', message: '检查中…', checking: true });
      });
    }

    try {
      const [apkManifest, webManifest] = await Promise.all([
        fetchManifest('version.json'),
        fetchManifest('app-update.json')
      ]);
      const apk = evaluateApk(apkManifest);
      // v1.15.0 修复：同时检查 web 清单的版本号，任一通道发现新版都算有更新。
      // 解决只有 version.json 可达但 app-update.json 不可达（或反向）时漏检的问题。
      let webNewer = false;
      if (webManifest && webManifest.data) {
        const webCode = Number(webManifest.data.webVersionCode);
        const webVer = String(webManifest.data.webVersion || '');
        let appliedWebCode = 0;
        try { appliedWebCode = Number(window.localStorage.getItem(WEB_APPLIED_VERSION_CODE) || 0); } catch (error) { /* 忽略 */ }
        if (Number.isFinite(webCode) && webCode > appliedWebCode && webVer !== APP_VERSION) {
          webNewer = true;
        }
      }
      const hasUpdate = (apk && apk.hasUpdate) || webNewer;
      const hasManifest = !!(apk || (webManifest && webManifest.data));
      const failMsg = failureMessage([apkManifest, webManifest]);
      const anyFailure = [apkManifest, webManifest].some(function (m) {
        return m && Array.isArray(m.failures) && m.failures.length > 0;
      });
      const status = hasUpdate ? 'available' : (hasManifest ? 'latest' : 'failed');
      const message = hasUpdate
        ? '发现新版本 v' + (apk ? apk.version : (webManifest ? webManifest.data.webVersion : ''))
        : (hasManifest ? '已是最新版本' : failMsg);

      // 自动静默检查失败：完全不动 UI，离线主流程无感。
      if (isSilent && status === 'failed') return;

      setState(function (prev) {
        return Object.assign({}, prev, {
          status: status,
          message: message,
          apk: apk,
          manifest: apkManifest ? apkManifest.data : prev.manifest,
          // 只把网页清单暂存起来，等用户点「立即更新」再用；此处绝不应用。
          webManifest: webManifest || prev.webManifest,
          apkCached: isFileProtocol() && cachedApkReady(apk),
          checking: false,
          lastCheckedAt: Date.now()
        });
      });

      if (!isSilent && status !== 'available' && (status === 'failed' || anyFailure)) {
        appTip(failMsg, '版本更新');
      }

      // v1.10：这里曾经直接跑 runWebChannel 自动替换整页，已移除。
      // 检查就是检查，不产生任何下载、替换或跳转。
    } catch (error) {
      if (!isSilent) {
        const errMsg = '网络不可达，请检查网络';
        setState(function (prev) {
          return Object.assign({}, prev, {
            status: 'failed',
            message: errMsg,
            checking: false
          });
        });
        appTip(errMsg, '版本更新');
      }
    } finally {
      runningRef.current = false;
    }
  }, []);

  const goDownload = useCallback(function () {
    const info = state.apk;
    if (info && info.downloadUrl) openExternal(info.downloadUrl);
  }, [state.apk]);

  /**
   * 真正执行更新 —— 只有用户点「立即更新」才会走到这里。
   * 软件版(file://) 且支持应用内安装时：优先走「软件内直接下载 APK + 调起安装器」，
   * 不跳浏览器、不手动找下载页，进度由 window.__wenyanApkProgress 实时回传；
   * 下载完成原生层自动跳到系统安装界面，用户点一次「安装」即可。
   * 网页版：应用通过版本闸门的新 HTML；降级路径才打开官网下载页。
   * @returns {Promise<string>} applied / ready / downloading / download / none / failed / busy
   */
  const applyUpdate = useCallback(async function () {
    if (state.applying) return 'busy';
    setState(function (prev) {
      return Object.assign({}, prev, {
        applying: true, applyResult: '', downloadStatus: '', downloadProgress: 0
      });
    });
    let result = 'none';
    try {
      // 软件版且清单 APK 已就绪（usable）→ 软件内直接下载、校验并调起安装。
      // 预发布态 apkSize=0 / sha256 为空时禁止走应用内下载，降级到官网下载页。
      if (isFileProtocol() && state.apk && state.apk.hasUpdate) {
        const info = state.apk;
        if (!info.usable) {
          appTip('安装包尚未就绪，请稍后重试或前往官网下载', '版本更新');
          if (info.downloadUrl) openExternal(info.downloadUrl);
          setState(function (prev) {
            return Object.assign({}, prev, {
              applying: false, applyResult: 'download', downloadStatus: '', downloadProgress: 0
            });
          });
          return 'download';
        }
        if (inAppSupported()) {
          const primary = info.apkCdnUrl || info.apkDirectUrl;
          const fallback = info.apkCdnUrl ? info.apkDirectUrl : '';
          if (primary) {
            setState(function (prev) {
              return Object.assign({}, prev, {
                applying: false, applyResult: 'downloading',
                downloadStatus: 'downloading', downloadProgress: 0
              });
            });
            try {
              const bridge = window.WenyanUpdate;
              if (typeof bridge.downloadVerified === 'function') {
                bridge.downloadVerified(primary, fallback, info.apkSha256, info.apkSize);
              } else {
                bridge.download(primary);
              }
              return 'downloading';
            } catch (err) {
              // 接口异常：落到下面的降级路径。
            }
          }
        }
      }
      // 网页版：网页热更新；没有 web 更新则无动作。
      if (!isFileProtocol() && state.webManifest) {
        const webResult = await runWebChannel(state.webManifest);
        if (webResult === 'ready') {
          setState(function (prev) {
            return Object.assign({}, prev, {
              applying: false, applyResult: 'ready', downloadStatus: 'ready', downloadProgress: 0
            });
          });
          return 'ready';
        }
        if (webResult === 'applied') return webResult;
      }
      const info = state.apk;
      if (info && info.hasUpdate && info.downloadUrl) {
        openExternal(info.downloadUrl);
        result = 'download';
      } else if (isFileProtocol()) {
        // 不支持应用内安装（极少见）：退回官网下载页。
        openExternal(SITE_URL + '#download');
        result = 'download';
      }
    } catch (error) {
      result = 'failed';
    }
    setState(function (prev) {
      return Object.assign({}, prev, { applying: false, applyResult: result, downloadStatus: '' });
    });
    return result;
  }, [state.applying, state.webManifest, state.apk]);

  useEffect(function () {
    if (autoCheckStarted) return;
    autoCheckStarted = true;
    // 启动静默检查只用于「发现新版本」开屏提示，不应用任何更新。
    const timer = setTimeout(function () { check(true); }, CHECK_DELAY_MS);
    return function () { clearTimeout(timer); };
  }, [check]);

  // 原生层下载 APK 时实时回传进度（percent 为 0-100，status 见 WenyanUpdate）。
  // installing_back 表示用户从系统安装界面退出 / 取消返回，安装包已校验留在私有目录，
  // 此时不再需要重新下载，点「打开安装界面」即可直接复装。
  // 注册一次即可：App 根组件只挂载一次，且软件版(file://) 不做整页热更新，
  // 不会因 document.write 而丢失此回调。
  useEffect(function () {
    try {
      window.__wenyanApkProgress = function (percent, status) {
        const nextStatus = status || 'downloading';
        setState(function (prev) {
          return Object.assign({}, prev, {
            downloadProgress: percent < 0 ? prev.downloadProgress : percent,
            downloadStatus: nextStatus,
            apkCached: nextStatus === 'installing_back'
              ? true
              : (nextStatus === 'installing' || nextStatus === 'downloading'
                || nextStatus === 'verifying' ? prev.apkCached : false)
          });
        });
      };
    } catch (error) { /* 忽略 */ }
    return function () {
      try { delete window.__wenyanApkProgress; } catch (ignored) { /* 忽略 */ }
    };
  }, []);

  return {
    status: state.status,
    message: state.message,
    checking: state.checking,
    apk: state.apk,
    manifest: state.manifest,
    webManifest: state.webManifest,
    applying: state.applying,
    applyResult: state.applyResult,
    downloadProgress: state.downloadProgress,
    downloadStatus: state.downloadStatus,
    apkCached: state.apkCached,
    inAppSupported: inAppSupported(),
    lastCheckedAt: state.lastCheckedAt,
    justUpdated: justUpdated,
    dismissUpdated: dismissUpdated,
    check: check,
    goDownload: goDownload,
    applyUpdate: applyUpdate
  };
}
