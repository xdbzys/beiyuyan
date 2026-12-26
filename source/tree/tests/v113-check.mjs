#!/usr/bin/env node
/**
 * v1.14.0 回归：打开即最新版 · 温习复习回答过的题目 · 词库新增错词库 ·
 * 数据三层自动备份自愈；并保留 v1.13.x 彩色磁贴 / 答后展开 / 音量键全部回归。
 *
 *  1) 版本号 1.14.0/116 同源、累计 10 个版本日志且只写功能变化；
 *  2) 静态：SW 导航网络优先与版本闸门、软件版不再整页热更新、
 *     温习从 studyLog 取回答过的题、词库三块并列含错词库、
 *     localStorage 双写影子备份 / 全量快照 / 文件与 IndexedDB 镜像 / 启动自愈、
 *     6 项常显开关 2 列彩色磁贴整块按钮（图标 + 文字 + 状态 + 主题色）、
 *     浅色/深色/护眼三套配色、答后展开移进「更多设置」、
 *     音量键标签不含「软件版」、Android 音量键桥接与 App 私有文件备份、
 *     手机端留白收紧保证首屏可见、构建产物同步；
 *  3) 浏览器实测：2 列 × 3 行彩色磁贴整块切换并持久化、二档循环、
 *     题目与四个选项（含真实最长例句）首屏可见、答后展开全文、
 *     音量键回调与键盘等价键、闪卡不出现语境设置，
 *     以及打开不出现旧版 / 温习不跳错词本 / 错词库视图 / 三层数据自愈。
 *
 * 用法：node tests/v113-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }

const ROOT = '/workspace/wenyan-recite';
const DEPLOY = path.join(ROOT, 'deploy');
const results = [];
function check(name, ok, extra) {
  results.push({ name, ok: !!ok, extra: extra == null ? '' : String(extra) });
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  [' + extra + ']' : ''));
}
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- 1. 版本与更新日志 ---------------- */
console.log('\n[1] 版本号与更新日志');
const upd = await import('../src/update.js');
const notes = upd.RELEASE_NOTES;
check('版本号为 1.14.0 / 116',
  upd.APP_VERSION === '1.14.0' && upd.APP_VERSION_CODE === 116,
  upd.APP_VERSION + ' / ' + upd.APP_VERSION_CODE);
check('内置 10 个版本日志，最新为 v1.14.0',
  notes.length === 10 && notes[0].version === 'v1.14.0',
  notes.map((r) => r.version).join(','));
const allLines = notes.reduce((a, r) => a.concat(r.items || []), []);
const banned = /同步|构建|校验|签名|脚本|发布|打包|SHA|git|deploy|versionCode|测试通过|逐字节|清单生成|操控端|服务端/;
check('日志不含操控端 / 幕后操作内容',
  !allLines.some((l) => banned.test(l)), allLines.filter((l) => banned.test(l)).join(' | '));
check('日志条目都以功能动词开头',
  allLines.every((l) => /^(新增|调整|删除|修复|优化) · /.test(l)));
const latest = notes[0].items;
check('本版日志写明打开即新版 / 温习复习做过的题 / 错词库 / 数据自动备份',
  latest.some((l) => /打开软件不再先显示旧版本画面/.test(l))
  && latest.some((l) => /温习改为复习回答过的题目/.test(l) && /不再跳到错词本/.test(l))
  && latest.some((l) => /错词库/.test(l) && /实词库/.test(l) && /虚词库/.test(l))
  && latest.some((l) => /自动双份保存/.test(l) && /自动恢复/.test(l)), latest.join(' | '));
const v1132 = (notes.find((r) => r.version === 'v1.13.2') || { items: [] }).items;
check('v1.13.2 历史日志仍保留（彩色磁贴 / 三套主题 / 首屏可见）',
  v1132.some((l) => /背群英同款彩色磁贴/.test(l))
  && v1132.some((l) => /颜色区分开与关/.test(l))
  && v1132.some((l) => /题目和四个选项/.test(l) && /首屏可见/.test(l)), v1132.join(' | '));
const v1131 = (notes.find((r) => r.version === 'v1.13.1') || { items: [] }).items;
check('v1.13.1 历史日志仍保留（紧凑排布 / 答后展开收进更多设置）',
  v1131.some((l) => /紧凑排布/.test(l))
  && v1131.some((l) => /答后展开词条全文/.test(l) && /更多设置/.test(l)), v1131.join(' | '));
const v1130 = (notes.find((r) => r.version === 'v1.13.0') || { items: [] }).items;
check('v1.13.0 历史日志仍保留（答后展开 / 平铺 / 音量键）',
  v1130.some((l) => /展开该词在词库里的全部内容/.test(l))
  && v1130.some((l) => /常用开关直接平铺/.test(l))
  && v1130.some((l) => /音量键翻到下一题/.test(l)), v1130.join(' | '));

const pkg = JSON.parse(read('package.json'));
const versionJson = JSON.parse(read('deploy/version.json'));
const changelog = JSON.parse(read('deploy/changelog.json'));
const appUpdate = JSON.parse(read('deploy/app-update.json'));
check('版本号在各清单 / 配置中一致',
  pkg.version === '1.14.0' && versionJson.version === '1.14.0'
  && versionJson.versionCode === 116 && /versionCode="116"/.test(read('android/AndroidManifest.xml'))
  && /versionName="1.14.0"/.test(read('android/AndroidManifest.xml'))
  && /app-version" content="1.14.0"/.test(read('index.html')));
check('清单 changelog 首行为本版', versionJson.changelog.startsWith('v1.14.0'));
check('累计日志 10 个版本，首条为本版',
  changelog.releases.length === 10 && changelog.releases[0].version === 'v1.14.0'
  && changelog.latest === 'v' + versionJson.version, changelog.releases.map((r) => r.version).join(','));
check('清单 changelog 不含幕后操作内容', !banned.test(versionJson.changelog));
check('内部备注不写幕后操作', !banned.test(appUpdate.devNotes || ''));
const genSrc = read('scripts/gen-manifests.mjs');
check('清单日志与内置日志同源', latest.every((l) => genSrc.indexOf(l) >= 0));
const siteHtml = read('deploy/index.html');
check('官网内联数据已刷新到 1.14.0', /"version":"1\.14\.0"/.test(siteHtml));

/* ---------------- 2. 静态结构 ---------------- */
console.log('\n[2] 彩色磁贴开关 / 更多设置 / 词条全文 / 音量键（静态）');
const core = await import('../src/core.js');
check('默认设置含 answerDetail / volumeKeyControl，默认都是关',
  core.DEFAULT_SETTINGS.answerDetail === false && core.DEFAULT_SETTINGS.volumeKeyControl === false);
const learnSrc = read('src/pagesLearn.jsx');
check('背诵页有常显 quickSettings 区（不依赖 showConfig）',
  /className="quickSettings"/.test(learnSrc)
  && /\{!isFlash && !standalone \? \(/.test(learnSrc)
  && !/\{showConfig \? \([\s\S]{0,400}quickSettings/.test(learnSrc));
const qsKeys = ['autoNext', 'autoMaster', 'hideMasteredInQueue', 'volumeKeyControl', 'difficulty', 'q2Mode'];
check('常显区列齐 6 项开关 / 选择',
  qsKeys.every((k) => learnSrc.indexOf('data-setting="' + k + '"') >= 0),
  qsKeys.filter((k) => learnSrc.indexOf('data-setting="' + k + '"') < 0).join(',') || '全部');
// 常显区切片：从 quickSettings 开始到「低频设置」注释前，里面不应再有 answerDetail
const qsSlice = learnSrc.slice(learnSrc.indexOf('<div className="quickSettings"'), learnSrc.indexOf('低频设置仍可折叠'));
check('常显区不再包含「答后展开词条全文」开关',
  !/data-setting="answerDetail"/.test(qsSlice) && !/答后展开词条全文/.test(qsSlice));
// 折叠面板切片：answerDetail 应出现在 configPanel 里
const panelSlice = learnSrc.slice(learnSrc.indexOf('<div className="configPanel">'), learnSrc.indexOf('{scopeFallback'));
check('「答后展开词条全文」收进「更多设置」折叠面板',
  /data-setting="answerDetail"/.test(panelSlice) && /答后展开词条全文/.test(panelSlice));
check('折叠面板不重复常显的 5 个开关',
  !/隐藏已掌握义项/.test(panelSlice)
  && !/自动标记掌握/.test(panelSlice)
  && !/>自动下一题</.test(panelSlice)
  && !/configRowLabel">难度/.test(panelSlice)
  && !/现代意思作答/.test(panelSlice));
check('折叠摘要折叠提示改为「更多设置」', /更多设置/.test(learnSrc));
check('音量键标签去掉「软件版」三个字',
  /className="qsLabel">音量键翻题</.test(learnSrc)
  && !/音量键翻题（软件版）/.test(learnSrc));
check('常显区仍是干净网格：无标题 / 大段说明 / 旧胶囊控件',
  !/qsHint/.test(qsSlice) && !/qsHead/.test(qsSlice) && !/常用开关<\/b>/.test(qsSlice)
  && !/qsCtl/.test(qsSlice) && !/quickToggleBtn/.test(qsSlice));
// v1.14.0：6 项改为整块彩色磁贴按钮，带图标 / 状态 / 主题色
check('8 项开关都是整块 button 磁贴（qsTile），带图标与状态文字',
  (qsSlice.match(/<button type="button"/g) || []).length === 8
  // 布尔磁贴是动态 className（{'qsItem qsTile' + on/off}），二档磁贴是静态 className
  && (qsSlice.match(/qsItem qsTile/g) || []).length === 8
  && /<Icon name="next"/.test(qsSlice) && /<Icon name="checkCircle"/.test(qsSlice)
  && /<Icon name="eyeOff"/.test(qsSlice) && /<Icon name="sound"/.test(qsSlice)
  && /<Icon name="flame"/.test(qsSlice) && /<Icon name="pattern"/.test(qsSlice)
  && /<Icon name="layers"/.test(qsSlice) && /<Icon name="scale"/.test(qsSlice)
  && (qsSlice.match(/className="qsState"/g) || []).length === 8);
check('每块磁贴带独立主题色 data-tone（蓝/绿/紫/青/红/琥珀）',
  ['blue', 'green', 'violet', 'teal', 'rose', 'amber']
    .every((t) => qsSlice.indexOf('data-tone="' + t + '"') >= 0));
check('布尔磁贴按开关值上 on/off 类，二档磁贴常显当前档位并可点整块循环切换',
  /app\.settings\.autoNext \? ' on' : ' off'/.test(qsSlice)
  && /changeDifficulty\(difficulty === 'easy' \? 'hard' : 'easy'\)/.test(qsSlice)
  && /q2Mode: app\.settings\.q2Mode === 'fill' \? 'choice' : 'fill'/.test(qsSlice));
check('新增图标 checkCircle / flame / eyeOff 已在 ui.jsx 注册',
  /checkCircle:/.test(read('src/ui.jsx')) && /flame:/.test(read('src/ui.jsx'))
  && /eyeOff:/.test(read('src/ui.jsx')));
check('DONE 阶段按 answerDetail 渲染词条全文',
  /app\.settings\.answerDetail \? <WordFullBrief wordId=\{unit\.wordId\}/.test(learnSrc));
check('音量键全局回调 + 网页键盘等价键',
  /window\.__wenyanVolumeKey = advance/.test(learnSrc)
  && /PageDown/.test(learnSrc) && /ArrowRight/.test(learnSrc)
  && /document\.addEventListener\('keydown'/.test(learnSrc));
check('音量键只在 DONE 翻题，未答完给提示不破坏作答',
  /s\.phase !== 'DONE'/.test(learnSrc) && /答完这一题后/.test(learnSrc)
  && /if \(s\.goNext\) s\.goNext\(\)/.test(learnSrc));
check('开关状态同步给安卓桥接 WenyanVolume.setEnabled',
  /WenyanVolume\.setEnabled\(enabled\)/.test(learnSrc));

const wordFullSrc = read('src/wordFull.jsx');
check('词条全文组件导出且复用词库数据',
  /export function WordFullBrief/.test(wordFullSrc)
  && /senseUnitsOf\(s\.id, app\.index\)/.test(wordFullSrc)
  && /relatedOf\(word, app\.index\)/.test(wordFullSrc)
  && /polyphoneOf\(word\.char\)/.test(wordFullSrc));
check('词条全文列全部意思与全部例句（不折叠）',
  /senses\.map\(function \(s, i\)/.test(wordFullSrc)
  && /units\.map\(function \(u\)/.test(wordFullSrc)
  && !/units\.slice\(0, 2\)/.test(wordFullSrc)
  && !/moreEgBtn/.test(wordFullSrc));
check('词条全文含考点 / 高考提示 / 关联词 / 多音 / 古今异义 / 词类活用',
  /examPointBox/.test(wordFullSrc) && /高考提示/.test(wordFullSrc)
  && /relatedBox/.test(wordFullSrc) && /polyBox/.test(wordFullSrc)
  && /guBox/.test(wordFullSrc) && /flexBox/.test(wordFullSrc));
check('词条全文为只读（无跳转 / 无操作按钮）',
  !/openDetail/.test(wordFullSrc) && !/startReview/.test(wordFullSrc)
  && !/toggleMastered/.test(wordFullSrc) && /relatedChip static/.test(wordFullSrc));

const javaSrc = read('android/src/com/beiyuyan/wenyan/MainActivity.java');
check('Android 注册 WenyanVolume 桥接并保存开关状态',
  /JS_VOLUME_NAME = "WenyanVolume"/.test(javaSrc)
  && /addJavascriptInterface\(new VolumeBridge\(\), JS_VOLUME_NAME\)/.test(javaSrc)
  && /private volatile boolean volumeKeyEnabled/.test(javaSrc)
  && /@JavascriptInterface\s+public void setEnabled/.test(javaSrc));
check('onKeyDown 拦截音量上 / 下键并转发页面翻题',
  /KEYCODE_VOLUME_UP/.test(javaSrc) && /KEYCODE_VOLUME_DOWN/.test(javaSrc)
  && /volumeKeyEnabled/.test(javaSrc)
  && /window\.__wenyanVolumeKey/.test(javaSrc)
  && /return true;/.test(javaSrc));
check('开关关闭时音量键交回系统（super.onKeyDown）',
  /return super\.onKeyDown\(keyCode, event\);/.test(javaSrc));

const css = read('src/styles.css');
check('常显区改为 2 列彩色磁贴网格（grid，不再是 flex 胶囊 / 横滑）',
  /\.qsGrid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(css)
  && !/\.qsGrid\{display:flex/.test(css)
  && !/\.qsGrid\{flex-wrap:nowrap;overflow-x:auto/.test(css));
check('磁贴整块按钮样式 + 开/关两态配色（主题色 rgb 派生）',
  /\.qsTile\{/.test(css) && /\.qsTile\.on\{/.test(css) && /\.qsTile\.off\{/.test(css)
  && /background:rgba\(var\(--t\),\.09\)/.test(css)
  && /--tile-off-bg/.test(css)
  && /\.qsLabel\{/.test(css) && /\.qsState\{/.test(css));
check('6 个主题色 + 浅色 / 深色 / 护眼三套都给了可读色值',
  ['blue', 'green', 'violet', 'teal', 'rose', 'amber']
    .every((t) => css.indexOf('.qsTile[data-tone="' + t + '"]{--t:') >= 0)
  && (css.match(/html\[data-theme="dark"\] \.qsTile\[data-tone=/g) || []).length === 6
  && (css.match(/html\[data-theme="eye"\] \.qsTile\[data-tone=/g) || []).length === 6
  && /html\[data-theme="dark"\]\{--tile-off-bg/.test(css)
  && /html\[data-theme="eye"\]\{--tile-off-bg/.test(css));
check('手机端（≤480px，不按高度区分）收紧上半部与题卡留白，保证题目选项首屏可见',
  /@media \(max-width:480px\)\{/.test(css)
  && /\.learnPage \.card\{/.test(css)
  && /\.learnPage \.masterProgress\{/.test(css)
  && /\.learnPage \.exampleText\{/.test(css)
  && /\.topbar\{margin-bottom:7px/.test(css));
check('词条全文样式仍在',
  /\.wordFullBrief\{/.test(css) && /\.wfbTitle\{/.test(css));

const appHtml = read('deploy/app/index.html');
const singleHtml = readFileSync('/workspace/背语雁.html', 'utf8');
check('网页版 / 单文件版都打包了彩色磁贴开关与词条全文',
  /quickSettings/.test(appHtml) && /qsTile/.test(appHtml) && /wordFullBrief/.test(appHtml)
  && /音量键翻题/.test(appHtml) && !/音量键翻题（软件版）/.test(appHtml)
  && /quickSettings/.test(singleHtml) && /qsTile/.test(singleHtml) && /wordFullBrief/.test(singleHtml)
  && !/音量键翻题（软件版）/.test(singleHtml));
check('构建产物含音量键回调（源码 / 产物同步）',
  /__wenyanVolumeKey/.test(appHtml) && /__wenyanVolumeKey/.test(singleHtml));
check('构建产物含 2 列磁贴网格 + 三套主题色样式（源码 / 产物同步）',
  /\.qsGrid\{display:grid;grid-template-columns:repeat\(2/.test(appHtml)
  && /\.qsTile\.on\{/.test(appHtml) && /data-tone/.test(appHtml)
  && /\.qsGrid\{display:grid;grid-template-columns:repeat\(2/.test(singleHtml)
  && /\.qsTile\.on\{/.test(singleHtml) && /data-tone/.test(singleHtml));

/* ---------------- 2b. v1.14.0 新增（静态） ---------------- */
console.log('\n[2b] 打开即新版 / 温习 / 错词库 / 数据保护（静态）');
const swSrc = read('pwa-assets/sw.js');
const swBuilt = read('deploy/app/sw.js');
check('SW 导航改为网络优先，不再缓存优先立即返回旧页面',
  /function networkFirstNavigation/.test(swSrc)
  && /event\.respondWith\(networkFirstNavigation\(request\)\)/.test(swSrc)
  && !/return cached \|\| network;/.test(swSrc)
  && /NAV_TIMEOUT_MS/.test(swSrc));
check('SW 有版本闸门，拦住 CDN 回源更旧版本',
  /function readAppVersion/.test(swSrc) && /function compareVersion/.test(swSrc)
  && /compareVersion\(remoteVersion, CACHE_VERSION\) < 0/.test(swSrc));
check('SW 离线 / 超时回退缓存，超时后后台继续写缓存',
  /function cachedNavigation/.test(swSrc) && /network\.catch/.test(swSrc));
check('SW 构建产物已注入当前版本且含网络优先逻辑',
  /const CACHE_VERSION = '1\.14\.0';/.test(swBuilt)
  && /function networkFirstNavigation/.test(swBuilt));

const updSrc = read('src/update.js');
check('软件版 file:// 跳过整页热更新，直接打开官网下载页',
  /if \(!isFileProtocol\(\) && state\.webManifest\)/.test(updSrc)
  && /else if \(isFileProtocol\(\)\)/.test(updSrc)
  && /SITE_URL \+ '#download'/.test(updSrc));
check('网页版整页替换前盖载入遮罩，消除旧→新跳变',
  /function coverWithLoading/.test(updSrc) && /coverWithLoading\(\);/.test(updSrc)
  && /wenyanUpdateCover/.test(updSrc));

const coreSrc = read('src/core.js');
check('温习从 studyLog 取回答过的题（buildReviewUnits）',
  /export function buildReviewUnits/.test(coreSrc)
  && /byUnitId\[u\.unitId\] = u/.test(coreSrc));
check('数据保护：双写影子备份 + 读回校验 + 损坏自愈',
  /const BAK_SUFFIX = '__bak'/.test(coreSrc)
  && /window\.localStorage\.getItem\(key\) === text/.test(coreSrc)
  && /function parseStored/.test(coreSrc)
  && /key \+ BAK_SUFFIX/.test(coreSrc));
check('数据保护：全量快照 + 文件镜像 + IndexedDB 镜像 + 启动自愈',
  /export const SNAPSHOT_KEY/.test(coreSrc)
  && /export function saveSnapshot/.test(coreSrc)
  && /WenyanBackup/.test(coreSrc)
  && /restoreFromIndexedDb/.test(coreSrc)
  && /export function restoreFromLocalOrFile/.test(coreSrc));
check('重置会连影子 / 快照 / 外部备份一起清',
  /window\.localStorage\.removeItem\(SNAPSHOT_KEY\)/.test(coreSrc)
  && /clearBackup\(\)/.test(coreSrc));

const mainSrc = read('src/main.jsx');
check('启动先同步自愈再初始化 state，并异步补 IndexedDB 自愈（含 5 秒快照兜底）',
  /try \{ restoreFromLocalOrFile\(\); \}/.test(mainSrc)
  && /restoreFromIndexedDb\(900\)/.test(mainSrc)
  // 快照既可内联对象字面量，也可先构造 data 再写入；只校验确实调用了 saveSnapshot。
  && /saveSnapshot\(/.test(mainSrc)
  // 连续答题会不断重启 1.2s 防抖，故加 5 秒上限兜底，保证快照最多滞后 5 秒。
  && /lastSnapshotAtRef/.test(mainSrc)
  && />= 5000/.test(mainSrc));
check('写入失败给一次提示（不再静默丢数据）',
  /function persist/.test(mainSrc) && /storageWarned/.test(mainSrc));

const extraSrc = read('src/pagesExtra.jsx');
check('温习按钮改为复习回答过的题目，不再跳错词本',
  /复习回答过的题目/.test(extraSrc) && /app\.startReview\(units\)/.test(extraSrc)
  && !/app\.setTab\('wrong'\)/.test(extraSrc));
check('「我的」页说明自动备份，不再要求手动导出导入升级',
  /自动双份保存/.test(extraSrc) && !/从旧版升级请先/.test(extraSrc));

const libSrc = read('src/pagesLibrary.jsx');
check('词库三块并列，新增错词库板块与共享分组函数',
  /\['实词', '虚词', '错词'\]/.test(libSrc)
  && /function WrongLibraryView/.test(libSrc)
  && /function groupWrongItems/.test(libSrc)
  && /libraryType === '错词'/.test(libSrc));
check('复习队列按 roundKey 轮转，退出按钮改「退出复习」',
  /roundKey % pages/.test(learnSrc) && /退出复习/.test(learnSrc));
const css2 = read('src/styles.css');
check('词库三块并排样式 + 错词库配色',
  /\.libBoards \{ display: grid; grid-template-columns: repeat\(3, 1fr\)/.test(css2)
  && /\.libBoard\.wrong/.test(css2));

const java2 = read('android/src/com/beiyuyan/wenyan/MainActivity.java');
check('Android 注册 WenyanBackup 并原子写 App 私有文件备份',
  /JS_BACKUP_NAME = "WenyanBackup"/.test(java2)
  && /addJavascriptInterface\(new BackupBridge\(\), JS_BACKUP_NAME\)/.test(java2)
  && /private final class BackupBridge/.test(java2)
  && /renameTo\(dst\)/.test(java2));
check('网页版 / 单文件版都打包了新功能与快照键',
  /错词库/.test(appHtml) && /复习回答过的题目/.test(appHtml)
  && /wenyan_auto_snapshot/.test(appHtml) && /WenyanBackup/.test(appHtml)
  && /错词库/.test(singleHtml) && /wenyan_auto_snapshot/.test(singleHtml));
check('官网文案同步本版功能',
  /错词库/.test(siteHtml) && /温习会/.test(siteHtml) && /自动恢复/.test(siteHtml));

/* ---------------- 3. 浏览器实测 ---------------- */
console.log('\n[3] 浏览器实测');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip',
  '.apk': 'application/vnd.android.package-archive'
};
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (rel === '/' || rel === '/app' || rel === '/app/') rel = rel === '/' ? '/index.html' : '/app/index.html';
  const file = path.join(DEPLOY, rel);
  if (!file.startsWith(DEPLOY) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404); res.end('404'); return;
  }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await puppeteer.launch({
  executablePath: exe, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

/** 每个页面注入干净设置 + 假的 WenyanVolume 桥接，记录 setEnabled 调用。 */
function seedPage(page, settings) {
  return page.evaluateOnNewDocument(function (s) {
    localStorage.setItem('wenyan_settings', JSON.stringify(s));
    window.__WENYAN_VOL_CALLS__ = [];
    window.WenyanVolume = {
      setEnabled: function (v) { window.__WENYAN_VOL_CALLS__.push(!!v); }
    };
  }, settings || {});
}
async function openSingle(page) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0,
    { timeout: 15000 });
  await sleep(140);
}
const CLEAN = { autoNext: false, q2Mode: 'choice' };

try {
  /* ---- A. 彩色磁贴常显 + 2 列 3 行 + 首屏可见 + 整块点击 + 持久化 ---- */
  const A = await browser.newPage();
  await seedPage(A, CLEAN);
  await openSingle(A);
  const visible = await A.evaluate(() => {
    const qs = document.querySelector('.quickSettings');
    const tiles = qs ? Array.from(qs.querySelectorAll('.qsItem')) : [];
    const tops = Array.from(new Set(tiles.map((e) => Math.round(e.getBoundingClientRect().top)))).length;
    const cols = Array.from(new Set(tiles.map((e) => Math.round(e.getBoundingClientRect().left)))).length;
    const tab = document.querySelector('.tabbar');
    const opts = Array.from(document.querySelectorAll('.compOptions button'))
      .map((b) => Math.round(b.getBoundingClientRect().bottom));
    const q = document.querySelector('.questionAreaWrap');
    const one = tiles[0];
    const onTile = qs ? qs.querySelector('.qsTile.on') : null;
    const offTile = qs ? qs.querySelector('.qsTile.off') : null;
    const styleOf = (el) => el ? { color: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor } : null;
    return {
      exists: !!qs,
      expanded: document.querySelector('.configSummary')
        ? document.querySelector('.configSummary').getAttribute('aria-expanded') : 'none',
      rows: tops, cols: cols,
      qsHeight: qs ? Math.round(qs.getBoundingClientRect().height) : -1,
      tabTop: tab ? Math.round(tab.getBoundingClientRect().top) : 99999,
      questionTop: q ? Math.round(q.getBoundingClientRect().top) : -1,
      lastOptBottom: opts.length ? opts[opts.length - 1] : -1,
      optCount: opts.length,
      tileTag: one ? one.tagName : '',
      hasIcon: one ? !!one.querySelector('svg') : false,
      onStyle: styleOf(onTile), offStyle: styleOf(offTile),
      items: tiles.map((el) => ({
        key: el.getAttribute('data-setting'),
        tone: el.getAttribute('data-tone'),
        label: el.querySelector('.qsLabel') ? el.querySelector('.qsLabel').innerText : '',
        state: el.querySelector('.qsState') ? el.querySelector('.qsState').innerText.trim() : ''
      }))
    };
  });
  check('不点开「更多设置」就能看到彩色磁贴开关区',
    visible.exists && visible.expanded === 'false', 'expanded=' + visible.expanded);
  check('常显区含 6 项磁贴，均为整块 button、带图标、状态与主题色',
    visible.items.length === 6 && visible.tileTag === 'BUTTON' && visible.hasIcon
    && visible.items.every((it) => it.label && it.state && it.tone),
    visible.items.map((it) => it.key + ':' + it.label + '/' + it.state).join(' | '));
  const qsLabels = visible.items.map((it) => it.label).join(' ');
  check('常显区含自动下一题 / 自动标记掌握 / 隐藏已掌握 / 难度 / 作答方式 / 音量键翻题',
    /自动下一题/.test(qsLabels) && /自动标记掌握/.test(qsLabels)
    && /隐藏已掌握/.test(qsLabels) && /难度/.test(qsLabels)
    && /作答方式/.test(qsLabels) && /音量键翻题/.test(qsLabels));
  check('常显区不再含「答后展开词条全文」，音量键标签不含「软件版」',
    !/答后展开词条全文/.test(qsLabels) && !/软件版/.test(qsLabels), qsLabels);
  check('磁贴排成 2 列 × 3 行彩色网格',
    visible.rows === 3 && visible.cols === 2,
    '行数=' + visible.rows + ' 列数=' + visible.cols + ' 高度=' + visible.qsHeight);
  check('开态与关态磁贴颜色不同（彩色 vs 中性灰）',
    !!visible.onStyle && !!visible.offStyle && visible.onStyle.color !== visible.offStyle.color,
    '开=' + JSON.stringify(visible.onStyle) + ' 关=' + JSON.stringify(visible.offStyle));
  check('题目与四个选项打开软件就在首屏可见（不被底栏遮挡）',
    visible.questionTop < visible.tabTop && visible.optCount >= 2
    && visible.lastOptBottom <= visible.tabTop,
    '题目top=' + visible.questionTop + ' 末选项bottom=' + visible.lastOptBottom + ' 底栏top=' + visible.tabTop);

  // 点整块磁贴切换布尔开关并验证写入 localStorage
  async function clickSetting(page, key) {
    await page.evaluate(function (k) {
      const el = document.querySelector('.qsItem[data-setting="' + k + '"]');
      if (el) el.click();
    }, key);
    await sleep(150);
  }
  await clickSetting(A, 'autoMaster');
  await clickSetting(A, 'volumeKeyControl');
  const toggled = await A.evaluate(() => JSON.parse(localStorage.getItem('wenyan_settings') || '{}'));
  check('点整块磁贴即时切换开关并持久化',
    toggled.autoMaster === false && toggled.volumeKeyControl === true,
    JSON.stringify({ autoMaster: toggled.autoMaster, volumeKeyControl: toggled.volumeKeyControl }));
  // 状态文字与 on/off 类随之更新
  const stateAfter = await A.evaluate(() => {
    const g = (k) => { const e = document.querySelector('.qsTile[data-setting="' + k + '"]'); return e ? { cls: e.className, st: e.querySelector('.qsState').innerText.trim() } : null; };
    return { autoMaster: g('autoMaster'), volumeKeyControl: g('volumeKeyControl') };
  });
  check('切换后磁贴状态文字与 on/off 类同步更新',
    /off/.test(stateAfter.autoMaster.cls) && stateAfter.autoMaster.st === '关'
    && /on/.test(stateAfter.volumeKeyControl.cls) && stateAfter.volumeKeyControl.st === '开',
    JSON.stringify(stateAfter));

  // 二档磁贴：点整块在两档间循环切换
  await clickSetting(A, 'difficulty');   // easy -> hard
  await clickSetting(A, 'q2Mode');       // choice -> fill
  const segState = await A.evaluate(() => JSON.parse(localStorage.getItem('wenyan_settings') || '{}'));
  check('难度 / 作答方式磁贴点整块循环切换并持久化',
    segState.difficulty === 'hard' && segState.q2Mode === 'fill',
    segState.difficulty + '/' + segState.q2Mode);
  const twoState = await A.evaluate(() => {
    const g = (k) => { const e = document.querySelector('.qsTile[data-setting="' + k + '"]'); return e ? e.querySelector('.qsState').innerText.trim() : ''; };
    return { difficulty: g('difficulty'), q2Mode: g('q2Mode') };
  });
  check('二档磁贴显示当前档位（困难 / 填空）',
    twoState.difficulty === '困难' && twoState.q2Mode === '填空', JSON.stringify(twoState));
  await clickSetting(A, 'difficulty');   // hard -> easy
  await clickSetting(A, 'q2Mode');       // fill -> choice
  const cyc = await A.evaluate(() => {
    const g = (k) => { const e = document.querySelector('.qsTile[data-setting="' + k + '"]'); return e ? e.querySelector('.qsState').innerText.trim() : ''; };
    return { difficulty: g('difficulty'), q2Mode: g('q2Mode') };
  });
  check('再点一次磁贴切回原档（简单 / 4 选 1）',
    cyc.difficulty === '简单' && cyc.q2Mode === '4 选 1', JSON.stringify(cyc));

  // 「答后展开词条全文」开关在「更多设置」里：点开折叠面板后点击，验证持久化
  const moreRow = await A.evaluate(() => {
    const t = document.querySelector('.configSummary');
    if (t) t.click();
    return new Promise((r) => setTimeout(() => {
      const row = document.querySelector('.configPanel [data-setting="answerDetail"]');
      r({
        exists: !!row,
        label: row ? row.innerText.replace(/\s+/g, ' ').trim() : '',
        inQuick: !!document.querySelector('.quickSettings [data-setting="answerDetail"]')
      });
    }, 200));
  });
  check('「答后展开词条全文」开关收在「更多设置」里、常显区没有',
    moreRow.exists && /答后展开词条全文/.test(moreRow.label) && !moreRow.inQuick, moreRow.label);
  await A.evaluate(() => {
    const b = document.querySelector('.configPanel [data-setting="answerDetail"] button');
    if (b) b.click();
  });
  await sleep(160);
  const detailToggled = await A.evaluate(() => JSON.parse(localStorage.getItem('wenyan_settings') || '{}'));
  check('在「更多设置」里切换答后展开开关并持久化',
    detailToggled.answerDetail === true, String(detailToggled.answerDetail));

  // WenyanVolume.setEnabled 同步：开音量键后至少有一次 true
  const volCalls = await A.evaluate(() => window.__WENYAN_VOL_CALLS__ || []);
  check('安卓桥接收到开关状态（含开 = true）',
    volCalls.indexOf(true) >= 0, JSON.stringify(volCalls));
  check('全局音量键回调已注册',
    await A.evaluate(() => typeof window.__wenyanVolumeKey === 'function'));
  await A.close();

  /* ---- B. 答后展开词条全文（开 / 关对比） ---- */
  async function answerToDone(page) {
    await page.evaluate(() => {
      const b = document.querySelector('.compOptions button');
      if (b) b.click();
    });
    await sleep(180);
    await page.evaluate(() => {
      const b = document.querySelector('.q2Block .grid2 button');
      if (b) b.click();
    });
    await sleep(240);
  }
  // 关：不出现词条全文
  const B = await browser.newPage();
  await seedPage(B, CLEAN);
  await openSingle(B);
  await answerToDone(B);
  const offState = await B.evaluate(() => ({
    done: !!document.querySelector('.answerBox'),
    full: !!document.querySelector('.wordFullBrief')
  }));
  check('默认（关）答完题不展开词条全文',
    offState.done && !offState.full, JSON.stringify(offState));
  await B.close();

  // 开：出现词条全文，含全部义项 / 例句 / 考点
  const C = await browser.newPage();
  await seedPage(C, Object.assign({}, CLEAN, { answerDetail: true }));
  await openSingle(C);
  // 先点开「更多设置」，确认答后展开开关显示为开
  const swOn = await C.evaluate(() => {
    const t = document.querySelector('.configSummary');
    if (t) t.click();
    return new Promise((r) => setTimeout(() => {
      const b = document.querySelector('.configPanel [data-setting="answerDetail"] button');
      r(b ? b.innerText.trim() : '');
    }, 200));
  });
  check('「更多设置」里「答后展开词条全文」开关显示为开', swOn === '开', swOn);
  await answerToDone(C);
  const onState = await C.evaluate(() => {
    const f = document.querySelector('.wordFullBrief');
    return {
      done: !!document.querySelector('.answerBox'),
      full: !!f,
      title: f ? (f.querySelector('.wfbTitle') ? f.querySelector('.wfbTitle').innerText.replace(/\s+/g, ' ') : '') : '',
      senses: f ? f.querySelectorAll('.senseItem').length : -1,
      egs: f ? f.querySelectorAll('.senseEg').length : -1,
      exam: f ? !!f.querySelector('.examPointBox') : false,
      summary: f ? !!f.querySelector('.wfbSummary') : false,
      noFold: f ? !f.querySelector('.moreEgBtn') : false,
      noNav: f ? !f.querySelector('button') : false
    };
  });
  check('开启后答完题展开该词全部内容',
    onState.done && onState.full && /词库里「/.test(onState.title)
    && onState.senses >= 1 && onState.egs >= 1 && onState.exam && onState.summary,
    JSON.stringify(onState));
  check('词条全文例句全列、无折叠按钮、无操作跳转按钮',
    onState.noFold && onState.noNav, JSON.stringify({ noFold: onState.noFold, noNav: onState.noNav }));
  await C.close();

  /* ---- D. 音量键翻题（回调 + 键盘等价键 + 未答完不翻） ---- */
  const D = await browser.newPage();
  await seedPage(D, Object.assign({}, CLEAN, { volumeKeyControl: true }));
  await openSingle(D);
  // 未答完（Q1 阶段）调用回调：不翻题
  const beforeAny = await D.evaluate(() => ({
    q1: !!document.querySelector('.compOptions button'),
    done: !!document.querySelector('.answerBox')
  }));
  const advancedEarly = await D.evaluate(() => window.__wenyanVolumeKey('down'));
  await sleep(150);
  const afterEarly = await D.evaluate(() => ({
    q1: !!document.querySelector('.compOptions button'),
    done: !!document.querySelector('.answerBox')
  }));
  check('未答完按音量键不翻题（仍停在答题）',
    beforeAny.q1 && !beforeAny.done && advancedEarly === false
    && afterEarly.q1 && !afterEarly.done,
    JSON.stringify({ beforeAny, advancedEarly, afterEarly }));
  await answerToDone(D);
  const dDone = await D.evaluate(() => ({
    done: !!document.querySelector('.answerBox'),
    q1: !!document.querySelector('.compOptions button')
  }));
  check('答题完成进入 DONE', dDone.done && !dDone.q1, JSON.stringify(dDone));
  // DONE 阶段调用回调：翻到下一题
  const advancedDone = await D.evaluate(() => window.__wenyanVolumeKey('up'));
  await sleep(260);
  const afterVol = await D.evaluate(() => ({
    q1: !!document.querySelector('.compOptions button'),
    done: !!document.querySelector('.answerBox')
  }));
  check('DONE 后按音量键翻到下一题',
    advancedDone === true && afterVol.q1 && !afterVol.done,
    JSON.stringify({ advancedDone, afterVol }));

  // 键盘等价键：再答完一题，用 PageDown 翻
  await answerToDone(D);
  const kbDone = await D.evaluate(() => !!document.querySelector('.answerBox'));
  await D.keyboard.press('PageDown');
  await sleep(260);
  const afterKb = await D.evaluate(() => ({
    q1: !!document.querySelector('.compOptions button'),
    done: !!document.querySelector('.answerBox')
  }));
  check('网页版 PageDown 等价键在 DONE 翻到下一题',
    kbDone && afterKb.q1 && !afterKb.done, JSON.stringify({ kbDone, afterKb }));
  await D.close();

  // 开关关闭时回调不翻题
  const E = await browser.newPage();
  await seedPage(E, CLEAN);
  await openSingle(E);
  await answerToDone(E);
  const eBefore = await E.evaluate(() => !!document.querySelector('.answerBox'));
  const eAdv = await E.evaluate(() => window.__wenyanVolumeKey('down'));
  await sleep(150);
  const eAfter = await E.evaluate(() => !!document.querySelector('.answerBox'));
  check('音量键开关关闭时回调不翻题',
    eBefore && eAdv === false && eAfter, JSON.stringify({ eBefore, eAdv, eAfter }));
  await E.close();

  /* ---- F. 闪卡模式不出现语境设置（延续既有约定） ---- */
  const F = await browser.newPage();
  await seedPage(F, CLEAN);
  await openSingle(F);
  await F.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.learnTop .segmented button, .learnPage > .segmented button'))
      .find((x) => /闪卡背词/.test(x.innerText));
    if (b) b.click();
  });
  await sleep(300);
  const flash = await F.evaluate(() => ({
    qs: !!document.querySelector('.quickSettings'),
    flashPanel: !!document.querySelector('.flashWrap'),
    mode: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').learnMode
  }));
  check('闪卡模式不出现常用开关区',
    flash.mode === 'flash' && !flash.qs, JSON.stringify(flash));
  await F.close();
} finally {
  await browser.close();
  server.close();
}

const pass = results.filter((r) => r.ok).length;
console.log('\n================ v1.14.0 回归 ================');
console.log('共 ' + results.length + ' 项，通过 ' + pass + ' 项，失败 ' + (results.length - pass) + ' 项');
const failed = results.filter((r) => !r.ok);
if (failed.length) {
  failed.forEach((r) => console.log('  [FAIL] ' + r.name + (r.extra ? '  [' + r.extra + ']' : '')));
  console.log('V113_PASS: NO');
  process.exit(1);
}
console.log('V113_PASS: YES');
