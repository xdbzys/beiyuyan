#!/usr/bin/env node
/**
 * 《背文雁》版本清单生成器（Node ESM，零第三方依赖）。
 *
 * 产出：
 *   deploy/version.json          24 键（16 必填 + 8 选填）—— APK 客户端读取
 *   deploy/app-update.json      26 键（17 必填 + 9 选填）—— 网页版读取
 *   deploy/app/app-update.json  26 键等价副本，相对路径按 /app/ 基准重写
 *   deploy/背文雁.apk           由 /workspace/背文雁.apk 复制
 *   deploy/app/index.html.gz    webGzUrl 选填加速源
 *
 * 真实性：apkSize 由 stat 计算，apkSha256 由 SHA-256 计算，禁止手写或编造。
 * 未回填 UPDATE_BASE（android/update-base.conf 为空）时输出预发布态：
 * apkSize=0 / apkSha256=""，客户端解释为「暂无可用更新」并静默跳过。
 *
 * 清单内绝不硬编码域名（唯一例外 apkUrlCdn 默认空串）；所有路径字段一律相对。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEPLOY = path.join(ROOT, 'deploy');
const APP_DIR = path.join(DEPLOY, 'app');
const FINAL_APK = '/workspace/\u80cc\u6587\u96c1.apk';
const DEPLOY_APK = path.join(DEPLOY, '\u80cc\u6587\u96c1.apk');
const BASE_CONF = path.join(ROOT, 'android', 'update-base.conf');
const ANDROID_MANIFEST = path.join(ROOT, 'android', 'AndroidManifest.xml');
const SITE_INDEX = path.join(DEPLOY, 'index.html');

const PRODUCT = '\u80cc\u8bed\u96c1';
const PACKAGE_NAME = 'com.beiyuyan.wenyan';
const VERSION = '1.24.0';
const VERSION_CODE = 142;
const MIN_VERSION_CODE = 100;
const RELEASE_DATE = '2027-01-02';
const MIN_SDK = 21;

// 用户可见的更新日志只写功能变化：新增 / 调整 / 删除 / 修复。
// 打包、发布、同步、校验、签名、脚本、构建号等幕后操作一律不写进来。
// RELEASE_HISTORY 与 src/update.js 的 RELEASE_NOTES 同源，改动时两处一起改。
const CURRENT_NOTES = [
  '内容 · 补齐 61 个高考高频义项（全库 401 个义项 / 711 条例句）：信（诚信 / 信任 / 随意）、治（医治 / 训练）、望（盼望 / 农历十五）、行（品行 / 将要）、坐（坐下 / 座位）、族（家族）、卒（士兵 / 死）等「摘要里讲了却练不到」的义项全部可背可考',
  '内容 · 修正 2 处例句错误：「战、守、迁皆不及施」正为文天祥《指南录后序》；「则」表条件改用《论语·为政》「学而不思则罔」原句',
  '内容 · 固定结构由 34 条改为 43 条：去掉重复的「无乃……与（欤）」条目，补齐且夫、已而、既而、俄而、未几、无何、比及、至于、庶几、而已 10 个高频结构',
  '学习 · 课文点字新增「本篇考点例句」卡：给出该字在本篇对应的义项、成分、原句、翻译与一键温习，不再只给通用义项',
  '学习 · 词条详情新增「课内篇目」：列出该字出现的全部课文，一键跳到课文原文',
  '学习 · 课文页支持按篇名 / 作者 / 名句搜索，并可只看已默写篇目；默写记录按组保存，显示「第几组 / 共几组」与历史最佳正确率',
  '学习 · 背诵小结新增「重练本轮错题」；错词本支持按字 / 例句 / 义译 / 篇目搜索'
]
const CHANGELOG = ['v' + VERSION + ' 义项补全 / 课文语境 / 固定结构补齐']
  .concat(CURRENT_NOTES).join('\n');

/** 官网「更新日志」区块用的历史记录，最新在前。 */
const RELEASE_HISTORY = [
  { version: 'v' + VERSION, items: CURRENT_NOTES },
  {
    version: 'v1.23.1',
    items: [
      '新增 · 专项训练：背诵页一键按「通假字 / 古今异义 / 词类活用 / 多音字 / 句式考点」成套组卷，走独立温习流程，高考专项突破不再逐词找',
      '新增 · 句式自测：句式页「看例句辨句式」四选一练习，答后给翻译、句式分析与判别规则，末尾出小结并可换一批重练',
      '新增 · 默写错句考点闭环：默写小结新增「温习错句考点」，把错句中挖空的考点字对应词条组成温习队列（上限 30 题）',
      '修复 · 断点回归测试环境：浏览器回归套件改为独立进程组启动与整组回收，不再出现测试间状态串扰',
      '优化 · 通假字标签判定兼容释义「通「X」」写法，词条详情与知识类型统计更准',
      '优化 · 38 个高频义项各补一条真实课内 / 经典用例（如「一狼仍从」「佛印绝类弥勒」），单一例句义项明显减少'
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
      '修复 · 预发布态清单不再误走软件内下载，改为打开官网下载页并提示安装包尚未就绪；网页版采用独立已应用版本码判断更新，避免反复提示',
      '修复 · 筛选条件无匹配例句时显示明确空态与「重置筛选」按钮，不再静默改用全库题目',
      '完善 · 软件内下载安装包增加 SHA-256 与大小校验，失败自动切换备用源，通过后才调起安装器；手动检查按失败原因区分提示',
      '新增 · 首次启动三步引导可跳过且不再提示；新增全局字号倍率令牌与移动端热区、安全区适配',
      '删除 · 下线未使用的听读底层桥接与残留样式，学习进度、错词本与设置均原样保留'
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
      '新增 · 例句范围新增「真题」选项，直接练高考文言文原句',
      '新增 · 不答题也可以跳到下一题，方便快速浏览',
      '调整 · 未收录课文的例句不再显示「课文原文」按钮，避免点了跳不到',
      '新增 · 词库词条详情显示掌握程度与答题情况',
      '新增 · 词条详情按不同用法筛选例句',
      '新增 · 课文阅读页可切换显示句子成分和翻译',
      '调整 · 答对但未掌握的义项下次优先换另一条例句',
      '优化 · 词性选择从下拉框改为横向 chip',
      '新增 · 「我的」页新增每日任务，配合艾宾浩斯记忆法',
      '调整 · 高考真题例句扩充到 58 条',
      '调整 · 软件名改为「背文雁」'
    ]
  },
  {
    version: 'v1.14.0',
    items: [
      '修复 · 打开软件不再先显示旧版本画面：网页版直接加载最新版，软件版升级后版本一次对齐',
      '调整 · 温习改为温习做过的题目，直接进入背诵页重做，不再跳到错词本',
      '新增 · 词库增加「错词本」板块，与实词库、虚词库并列，错题按词归拢可随时温习',
      '新增 · 进度、错词本与设置自动双份保存并生成快照，升级或清理存储后打开自动恢复'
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

/** 内部备注字段保留兼容，但不再写入幕后操作说明。 */
const DEV_NOTES = '更新由用户手动确认，功能变更以 changelog 为准。';


/** 字段类型表：int 为 Number.isInteger，string 为 typeof string，bool 为 typeof boolean。 */
const FIELD_TYPES = Object.freeze({
  product: 'string',
  packageName: 'string',
  version: 'string',
  versionCode: 'int',
  apkVersion: 'string',
  apkVersionCode: 'int',
  webVersion: 'string',
  webVersionCode: 'int',
  minVersionCode: 'int',
  releaseDate: 'string',
  minSdk: 'int',
  webUrl: 'string',
  webGzUrl: 'string',
  apkUrl: 'string',
  apkUrlCdn: 'string',
  apkSize: 'int',
  apkSha256: 'string',
  changelog: 'string',
  devNotes: 'string',
  webHtmlUrl: 'string',
  // 灰度 / 渠道可选扩展字段：旧客户端一概忽略，不影响原有双通道更新协议。
  minSupportedVersion: 'string',
  forceUpdate: 'bool',
  publishedAt: 'string',
  channel: 'string',
  rollout: 'int',
  manifestVersion: 'int'
});

/** 可选扩展字段（旧客户端可忽略）。 */
const OPTIONAL_EXTRA_FIELDS = Object.freeze([
  'minSupportedVersion', 'forceUpdate', 'publishedAt', 'channel', 'rollout', 'manifestVersion'
]);

/** version.json 的 24 个键（16 必填 + 8 选填）。 */
const VERSION_FIELDS = Object.freeze([
  'product', 'packageName', 'version', 'versionCode', 'apkVersion',
  'apkVersionCode', 'webVersion', 'webVersionCode', 'minVersionCode',
  'releaseDate', 'minSdk', 'webUrl', 'webGzUrl', 'apkUrl', 'apkUrlCdn',
  'apkSize', 'apkSha256', 'changelog'
].concat(OPTIONAL_EXTRA_FIELDS));

/** app-update.json 的 26 个键（17 必填 + 9 选填）。 */
const APP_UPDATE_FIELDS = Object.freeze(
  VERSION_FIELDS.concat(['devNotes', 'webHtmlUrl'])
);

/** 两份清单各自的必填键。 */
const VERSION_REQUIRED = Object.freeze(
  VERSION_FIELDS.filter(function (key) {
    return key !== 'webGzUrl' && key !== 'apkUrlCdn' && OPTIONAL_EXTRA_FIELDS.indexOf(key) < 0;
  })
);
const APP_UPDATE_REQUIRED = Object.freeze(
  APP_UPDATE_FIELDS.filter(function (key) {
    return key !== 'webGzUrl' && key !== 'apkUrlCdn' && key !== 'devNotes'
      && OPTIONAL_EXTRA_FIELDS.indexOf(key) < 0;
  })
);

/** 一律相对路径的字段（apkUrlCdn 是唯一允许绝对地址的选填字段）。 */
const RELATIVE_FIELDS = Object.freeze([
  'webUrl', 'webGzUrl', 'webHtmlUrl', 'apkUrl'
]);

/**
 * 内置白名单校验：键集合、必填齐全、类型正确、版本号一致、无硬编码域名。
 * @param {object} manifest 待校验清单
 * @param {string} label 清单名（用于报错）
 * @param {string[]} fields 期望的完整键集合
 * @param {string[]} required 必填键集合
 * @throws {Error} 任一不符即抛出，构建失败
 */
function validateManifest(manifest, label, fields, required) {
  const actual = Object.keys(manifest).sort();
  const expected = fields.slice().sort();
  if (actual.length !== expected.length || actual.some(function (key, i) { return key !== expected[i]; })) {
    const missing = expected.filter(function (key) { return actual.indexOf(key) < 0; });
    const extra = actual.filter(function (key) { return expected.indexOf(key) < 0; });
    throw new Error(label + ' 键位不符（期望 ' + expected.length + ' 键，实际 ' + actual.length
      + ' 键）；缺少=[' + missing.join(',') + '] 多余=[' + extra.join(',') + ']');
  }

  required.forEach(function (key) {
    const value = manifest[key];
    const type = FIELD_TYPES[key];
    if (type === 'int' && (!Number.isInteger(value) || value < 0)) {
      throw new Error(label + '.' + key + ' 必须是非负整数，实际=' + JSON.stringify(value));
    }
    if (type === 'string' && typeof value !== 'string') {
      throw new Error(label + '.' + key + ' 必须是字符串，实际=' + JSON.stringify(value));
    }
    // apkSha256 是必填键，但预发布态明确允许空串（客户端解释为「暂无可用更新」）。
    if (type === 'string' && value.length === 0 && key !== 'apkSha256') {
      throw new Error(label + '.' + key + ' 为必填字符串，不得为空');
    }
  });

  // 选填字段若出现，类型也须正确。
  fields.filter(function (key) { return required.indexOf(key) < 0; }).forEach(function (key) {
    const value = manifest[key];
    const type = FIELD_TYPES[key];
    if (type === 'string' && typeof value !== 'string') {
      throw new Error(label + '.' + key + ' 选填字段类型错误');
    }
    if (type === 'int' && !Number.isInteger(value)) {
      throw new Error(label + '.' + key + ' 选填字段类型错误');
    }
    if (type === 'bool' && typeof value !== 'boolean') {
      throw new Error(label + '.' + key + ' 选填字段类型错误');
    }
  });

  // 扩展字段的取值范围与兼容性约束。
  if (manifest.forceUpdate !== false) {
    throw new Error(label + '.forceUpdate 本产品恒为 false，禁止强制升级');
  }
  if (!(manifest.rollout >= 0 && manifest.rollout <= 100)) {
    throw new Error(label + '.rollout 必须是 0~100 的百分比');
  }
  if (manifest.manifestVersion < 1) {
    throw new Error(label + '.manifestVersion 必须 >= 1');
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(manifest.publishedAt)) {
    throw new Error(label + '.publishedAt 必须是 ISO 8601 时间');
  }
  if (!manifest.channel || !manifest.minSupportedVersion) {
    throw new Error(label + '.channel / minSupportedVersion 不得为空');
  }

  // 五处版本号一致：清单内三处 + changelog 首行 + AndroidManifest versionName（后面单独校验）。
  if (manifest.version !== VERSION || manifest.apkVersion !== VERSION || manifest.webVersion !== VERSION) {
    throw new Error(label + ' version / apkVersion / webVersion 必须同为 ' + VERSION);
  }
  if (!manifest.changelog.startsWith('v' + VERSION)) {
    throw new Error(label + '.changelog 首行必须以 v' + VERSION + ' 开头');
  }
  if (manifest.versionCode !== VERSION_CODE
    || manifest.apkVersionCode !== VERSION_CODE
    || manifest.webVersionCode !== VERSION_CODE
    || manifest.minVersionCode !== MIN_VERSION_CODE) {
    throw new Error(label + ' minVersionCode 必须为 ' + MIN_VERSION_CODE);
  }
  if (manifest.product !== PRODUCT || manifest.packageName !== PACKAGE_NAME) {
    throw new Error(label + ' product / packageName 双重校验失败');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(manifest.releaseDate)) {
    throw new Error(label + '.releaseDate 必须是 YYYY-MM-DD');
  }
  if (manifest.apkSha256 !== '' && !/^[0-9a-f]{64}$/.test(manifest.apkSha256)) {
    throw new Error(label + '.apkSha256 必须是 64 位小写十六进制或空串');
  }

  RELATIVE_FIELDS.forEach(function (key) {
    const value = manifest[key];
    if (typeof value === 'string' && (value.indexOf('://') >= 0 || value.startsWith('//'))) {
      throw new Error(label + '.' + key + ' 硬编码了域名，必须为相对路径：' + value);
    }
  });
  if (manifest.apkUrlCdn !== '' && manifest.apkUrlCdn.indexOf('://') < 0) {
    throw new Error(label + '.apkUrlCdn 若为非空必须是绝对地址');
  }
}

/** 读取 android/update-base.conf（跳过注释与空行），非空表示已回填最终 URL。 */
function readUpdateBase() {
  if (!fs.existsSync(BASE_CONF)) return '';
  const lines = fs.readFileSync(BASE_CONF, 'utf8').split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) continue;
    return line;
  }
  return '';
}

/** 校验 AndroidManifest.xml 的 versionName / versionCode，作为第五处版本号。 */
function validateAndroidVersion() {
  if (!fs.existsSync(ANDROID_MANIFEST)) {
    throw new Error('缺少 ' + ANDROID_MANIFEST);
  }
  const xml = fs.readFileSync(ANDROID_MANIFEST, 'utf8');
  const name = /android:versionName="([^"]+)"/.exec(xml);
  const code = /android:versionCode="(\d+)"/.exec(xml);
  if (!name || name[1] !== VERSION) {
    throw new Error('APK versionName 必须为 ' + VERSION + '，实际=' + (name ? name[1] : '未找到'));
  }
  if (!code || Number(code[1]) !== VERSION_CODE) {
    throw new Error('APK versionCode 必须为 ' + VERSION_CODE + '，实际=' + (code ? code[1] : '未找到'));
  }
  return { versionName: name[1], versionCode: Number(code[1]) };
}

/** 以 /app/ 为基准重写相对路径，保证等价副本自洽。 */
function rewriteForApp(manifest) {
  const copy = JSON.parse(JSON.stringify(manifest));
  copy.webUrl = './';
  copy.webGzUrl = './index.html.gz';
  copy.webHtmlUrl = './index.html';
  copy.apkUrl = '../\u80cc\u6587\u96c1.apk';
  return copy;
}

/**
 * 把版本信息与累计更新日志内联写进官网首页，官网打开时无需等待清单请求即可显示。
 * 幂等：每次运行都替换整块占位内容；JSON 里的 `<` 转义，避免闭合 script 标签。
 * @param {object} manifest 本次生成的 version.json 数据
 * @returns {number} 写入的内联 JSON 字节数
 */
function injectSiteInlineData(manifest) {
  if (!fs.existsSync(SITE_INDEX)) {
    throw new Error('官网 index.html 不存在，无法写入内联版本数据');
  }
  const html = fs.readFileSync(SITE_INDEX, 'utf8');
  const payload = JSON.stringify({
    product: manifest.product,
    version: manifest.version,
    versionCode: manifest.versionCode,
    releaseDate: manifest.releaseDate,
    minSdk: manifest.minSdk,
    packageName: manifest.packageName,
    apkSize: manifest.apkSize,
    apkSha256: manifest.apkSha256,
    apkUrl: manifest.apkUrl,
    changelog: manifest.changelog,
    releases: RELEASE_HISTORY
  }).replace(/</g, '\\u003c');
  const block = /(<script id="siteInlineData"[^>]*>)[\s\S]*?(<\/script>)/;
  if (!block.test(html)) {
    throw new Error('官网 index.html 缺少 siteInlineData 占位块，无法内联版本数据');
  }
  const next = html.replace(block, function (whole, open, close) {
    return open + payload + close;
  });
  fs.writeFileSync(SITE_INDEX, next, 'utf8');
  return Buffer.byteLength(payload, 'utf8');
}

/** 生成 deploy/app/index.html.gz（webGzUrl 选填加速源），失败时静默跳过。 */
function emitGzipSource() {
  const source = path.join(APP_DIR, 'index.html');
  if (!fs.existsSync(source)) {
    return '未生成（deploy/app/index.html 不存在，请先 npm run build；客户端会自动跳过该源）';
  }
  const gz = zlib.gzipSync(fs.readFileSync(source), { level: 9 });
  const target = path.join(APP_DIR, 'index.html.gz');
  fs.writeFileSync(target, gz);
  return target + ' (' + gz.length + ' 字节)';
}

function main() {
  const androidVersion = validateAndroidVersion();
  const updateBase = readUpdateBase();
  const isFinal = updateBase.length > 0;

  // 预发布态清单必须写 apkSize=0 / apkSha256=""，客户端据此静默跳过；
  // realApkSize 仅用于摘要核对与站内占位包，不进入清单。
  let apkSize = 0;
  let apkSha256 = '';
  let realApkSize = 0;
  if (fs.existsSync(FINAL_APK)) {
    const bytes = fs.readFileSync(FINAL_APK);
    realApkSize = fs.statSync(FINAL_APK).size;
    if (isFinal) {
      apkSize = realApkSize;
      apkSha256 = crypto.createHash('sha256').update(bytes).digest('hex');
    }
    // 预发布态：仍复制一份 APK 作为站内占位，保证下载区链接可访问；
    // 清单里 apkSize=0 / apkSha256=""，客户端解释为「暂无可用更新」。
    fs.mkdirSync(DEPLOY, { recursive: true });
    fs.copyFileSync(FINAL_APK, DEPLOY_APK);
  } else {
    console.log('[gen-manifests] 警告：未找到 ' + FINAL_APK + '，站内 APK 暂缺（预发布态）');
  }

  const base = {
    product: PRODUCT,
    packageName: PACKAGE_NAME,
    version: VERSION,
    versionCode: VERSION_CODE,
    apkVersion: VERSION,
    apkVersionCode: VERSION_CODE,
    webVersion: VERSION,
    webVersionCode: VERSION_CODE,
    minVersionCode: MIN_VERSION_CODE,
    releaseDate: RELEASE_DATE,
    minSdk: MIN_SDK,
    webUrl: './app/',
    webGzUrl: './app/index.html.gz',
    apkUrl: './\u80cc\u6587\u96c1.apk',
    apkUrlCdn: '',
    apkSize: apkSize,
    apkSha256: apkSha256,
    changelog: CHANGELOG,
    minSupportedVersion: '1.0.0',
    forceUpdate: false,
    publishedAt: RELEASE_DATE + 'T00:00:00+08:00',
    channel: 'stable',
    rollout: 100,
    manifestVersion: 1
  };
  const rootAppUpdate = Object.assign({}, base, {
    devNotes: DEV_NOTES,
    webHtmlUrl: './app/index.html'
  });
  const appAppUpdate = rewriteForApp(rootAppUpdate);

  // 发布脚本内置白名单：任一不符即抛错，构建失败。
  validateManifest(base, 'version.json', VERSION_FIELDS, VERSION_REQUIRED);
  validateManifest(rootAppUpdate, 'app-update.json', APP_UPDATE_FIELDS, APP_UPDATE_REQUIRED);
  validateManifest(appAppUpdate, 'app/app-update.json', APP_UPDATE_FIELDS, APP_UPDATE_REQUIRED);

  fs.mkdirSync(APP_DIR, { recursive: true });
  const targets = [
    { file: path.join(DEPLOY, 'version.json'), data: base },
    { file: path.join(DEPLOY, 'app-update.json'), data: rootAppUpdate },
    { file: path.join(APP_DIR, 'app-update.json'), data: appAppUpdate }
  ];
  targets.forEach(function (item) {
    fs.writeFileSync(item.file, JSON.stringify(item.data, null, 2) + '\n', 'utf8');
  });

  // 官网「更新日志」区块读它，展示累计的功能变更而不是只显示当前版本。
  fs.writeFileSync(
    path.join(DEPLOY, 'changelog.json'),
    JSON.stringify({
      product: PRODUCT,
      packageName: PACKAGE_NAME,
      latest: 'v' + VERSION,
      releases: RELEASE_HISTORY
    }, null, 2) + '\n',
    'utf8'
  );

  // 官网首屏内联数据：版本信息与更新日志随清单一起更新，打开即显示。
  const inlineBytes = injectSiteInlineData(base);

  // 生成后回读校验 apkSize / apkSha256 与最终产物一致。
  targets.forEach(function (item) {
    const reread = JSON.parse(fs.readFileSync(item.file, 'utf8'));
    if (reread.apkSize !== apkSize || reread.apkSha256 !== apkSha256) {
      throw new Error(item.file + ' 回读后 apkSize / apkSha256 与计算值不一致');
    }
  });

  const gzInfo = emitGzipSource();

  console.log('=== 背文雁 版本清单生成 ===');
  console.log('模式: ' + (isFinal ? '正式发布态（已回填 UPDATE_BASE）' : '预发布态（UPDATE_BASE 为空，客户端静默跳过更新）'));
  console.log('UPDATE_BASE: ' + (updateBase || '（空）'));
  console.log('APK 源文件: ' + FINAL_APK);
  console.log('apkSize（清单写入值）: ' + apkSize + ' 字节'
    + (realApkSize ? '；APK 实际 ' + realApkSize + ' 字节' : ''));
  if (!isFinal) {
    console.log('预发布态硬约束: 清单 apkSize=0 且 apkSha256=""；站内 APK 仅为可访问占位，非最终交付');
  }
  console.log('apkSha256: ' + (apkSha256 || '（空 = 暂无可用更新）'));
  console.log('APK 版本: versionName=' + androidVersion.versionName
    + ' / versionCode=' + androidVersion.versionCode);
  console.log('清单 1: ' + targets[0].file + ' (' + VERSION_FIELDS.length + ' 键)');
  console.log('清单 2: ' + targets[1].file + ' (' + APP_UPDATE_FIELDS.length + ' 键)');
  console.log('清单 3: ' + targets[2].file + ' (' + APP_UPDATE_FIELDS.length + ' 键，相对路径按 /app/ 重写)');
  console.log('站内 APK: ' + DEPLOY_APK + (fs.existsSync(DEPLOY_APK) ? ' (已复制)' : ' (未生成)'));
  console.log('更新日志: ' + path.join(DEPLOY, 'changelog.json') + ' (' + RELEASE_HISTORY.length + ' 个版本)');
  console.log('官网内联数据: ' + SITE_INDEX + ' (' + inlineBytes + ' 字节)');
  console.log('gzip 加速源: ' + gzInfo);
  console.log('字段校验: 必填齐全 ✓ 类型正确 ✓ 五处版本号一致 ✓ 相对路径无域名 ✓ 回读一致 ✓');
  if (!isFinal) {
    console.log('提示: 发布拿到公网根 URL 后依次执行：');
    console.log("  UPDATE_BASE='<公网根URL>/' bash android/build-apk.sh");
    console.log('  node scripts/gen-manifests.mjs');
  } else {
    // P0 发布门禁：正式发布态禁止 apkSize=0 / apkSha256 为空的清单进入部署。
    const gate = spawnSync(process.execPath,
      [path.join(ROOT, 'scripts', 'release-gate.mjs')], { stdio: 'inherit' });
    if (gate.status !== 0) process.exit(gate.status || 1);
  }
}

main();
