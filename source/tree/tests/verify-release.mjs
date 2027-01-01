#!/usr/bin/env node
/**
 * 《背语雁》v1.0.0 发布回归 —— 更新逻辑静态核对 + node:vm 行为复现。
 *
 * 完全只读：不写任何交付物，不联网，不修改源码 / 成品 / 清单 / deploy。
 *   D1 静态核对 src/update.js：2 秒静默一次、双通道、版本判定、版本闸门、
 *      保留 localStorage、听读中不整页替换、四态文案、失败静默降级、无 alert(。
 *   D2 空 __UPDATE_BASE__：node:vm 复现 updateBases() → [] → 完全跳过检查。
 *   D3 查询串透传：带 ?sharecode=ABC 的 base 保留凭据；不带凭据的 base 不引入多余参数。
 *
 * 用法：node tests/verify-release.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = '/workspace/wenyan-recite/src/update.js';
const FILE_PAGE = 'file:///android_asset/index.html';
const results = [];
function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
}

const src = fs.readFileSync(SRC, 'utf8');

/* ------------------------------------------------------------------ *
 * D1 静态核对（按 PRD §4.4 / §4.5 / §4.6 / §4.8 逐条）
 * ------------------------------------------------------------------ */
console.log('=== D1 静态核对 src/update.js（PRD §4）===');
record('启动延迟 2 秒静默检查一次',
  /const CHECK_DELAY_MS = 2000;/.test(src)
  && /setTimeout\(function \(\) \{ check\(true\); \}, CHECK_DELAY_MS\)/.test(src)
  && /let autoCheckStarted = false;/.test(src)
  && /if \(autoCheckStarted\) return;/.test(src),
  'CHECK_DELAY_MS=2000 + autoCheckStarted 仅首次');
record('清单请求 5 秒超时、单次不重试',
  /const REQUEST_TIMEOUT_MS = 5000;/.test(src)
  && /fetch\(url, \{ cache: 'no-store', redirect: 'follow', credentials: 'omit' \}\)/.test(src)
  && !/for \(let retry|retry \+= 1/.test(src),
  'fetchResponse 单次 Promise + setTimeout 超时');
record('product / packageName 双重校验',
  /data\.product !== PRODUCT \|\| data\.packageName !== PACKAGE_NAME/.test(src)
  && /PRODUCT = '背语雁'/.test(src) && /PACKAGE_NAME = 'com\.beiyuyan\.wenyan'/.test(src));
record('双通道并行且应用只在手动触发',
  /Promise\.all\(\[\s*fetchManifest\('version\.json'\),\s*fetchManifest\('app-update\.json'\)\s*\]\)/.test(src)
  && /evaluateApk\(apkManifest\)/.test(src)
  && /runWebChannel\(state\.webManifest\)/.test(src)
  && /const applyUpdate = useCallback/.test(src));
record('通道 B：apkVersionCode > 本机 或 本机 < minVersionCode 判定更新',
  /remoteCode > APP_VERSION_CODE/.test(src)
  && /APP_VERSION_CODE < minCode/.test(src)
  && /minVersionCode/.test(src)
  && /APK_SHA256_RE\.test\(sha\)/.test(src),
  'usable 需 apkSize>0 且 apkSha256 为 64 位小写 hex');
record('P0-1 预发布态禁止应用内下载并降级到官网',
  /isFileProtocol\(\) && state\.apk && state\.apk\.hasUpdate\)/.test(src)
  && /if \(!info\.usable\)/.test(src)
  && /安装包尚未就绪，请稍后重试或前往官网下载/.test(src));
record('P1-4 apkCdnUrl 仅允许 http/https',
  /const u = new URL\(raw\)/.test(src)
  && /u\.protocol === 'http:' \|\| u\.protocol === 'https:'/.test(src));
record('P1-5 原生校验桥接 downloadVerified',
  /bridge\.downloadVerified\(primary, fallback, info\.apkSha256, info\.apkSize\)/.test(src));
record('通道 A：版本闸门（网页版独立已应用版本码 + 正文含目标版本）',
  /remoteCode > appliedWebCode && want !== APP_VERSION/.test(src)
  && /WEB_APPLIED_VERSION_CODE/.test(src)
  && /function passesVersionGate\(text, want\)/.test(src)
  && /passesVersionGate\(text, want\)/.test(src)
  && /APP_VERSION\\s\*=\\s\*/.test(src),
  'runWebChannel 用已应用网页版本码比较，并调用 passesVersionGate 丢弃旧页');
record('通道 A：保留 localStorage（不 clear、仅删就绪标记）',
  !/localStorage\.clear\(/.test(src)
  && /removeItem\(WEB_READY_KEY\)/.test(src)
  && /document\.write\(newHtml\)/.test(src)
  && !/removeItem\(BOOTSTRAP_KEY\)/.test(src));
record('通道 A：听读已下线、应用后记录版本码并可就绪重载',
  !/isListenBusy/.test(src)
  && /function scheduleIdleReload\(appliedCode\)/.test(src)
  && /setItem\(WEB_APPLIED_VERSION_CODE/.test(src)
  && /window\.location\.reload\(\)/.test(src));
/* v1.14.0：软件版不再做整页热更新（assets 与 APK 绑定，热更新只会让下次
   冷启动又读回旧界面），因此不再需要 document.write 后重注入 bridge；
   点「立即更新」一律打开官网下载页。网页版替换前先盖载入遮罩，消除跳变。 */
record('软件版不整页热更新 + 网页版替换前盖载入遮罩',
  /if \(!isFileProtocol\(\) && state\.webManifest\)/.test(src)
  && /else if \(isFileProtocol\(\)\)/.test(src)
  && /SITE_URL \+ '#download'/.test(src)
  && /function coverWithLoading/.test(src)
  && /coverWithLoading\(\);/.test(src)
  && /wenyanUpdateCover/.test(src)
  && !/__WENYAN_BOOTSTRAP__/.test(src));
record('四态文案齐全（含失败原因区分）',
  ['检查中…', '发现新版本 v', '已是最新版本', '清单校验失败，请稍后重试',
    '检查超时，请检查网络', '网络不可达，请检查网络']
    .every((s) => src.includes(s)));
record('失败静默降级：自动静默检查失败不动 UI；无 alert(',
  /if \(isSilent && status === 'failed'\) return;/.test(src)
  && !/alert\(/.test(src)
  && !/confirm\(/.test(src)
  && /catch \(ignored\) \{ \/\* 静默降级 \*\/ \}/.test(src));
record('resolveFrom 是全模块唯一 new URL 派生工具（禁止字符串拼接）',
  /const target = new URL\(relative, base\);/.test(src)
  && /inheritQuery\(target, \[pageHref\(\), base\.href\]\)/.test(src));

/* ------------------------------------------------------------------ *
 * 加载 update.js 的纯逻辑段（仅剥离 ESM export 关键字，逻辑逐字保留）
 * ------------------------------------------------------------------ */
const start = src.indexOf('function pageHref()');
const end = src.indexOf('/** 官网下载页 URL');
const code = src.slice(start, end).replace(/^export\s+/gm, '');

function makeApi(pageHref, injected) {
  const win = {
    location: {
      href: pageHref,
      protocol: pageHref.startsWith('file:') ? 'file:' : 'https:'
    },
    __UPDATE_BASE__: injected
  };
  const ctx = vm.createContext({ window: win, URL, URLSearchParams, Date, console });
  return vm.runInNewContext(code + '\n;({ updateBases, manifestUrl, resolveFrom, normalizeBase });', ctx);
}

/* ------------------------------------------------------------------ *
 * D2 空 UPDATE_BASE 行为
 * ------------------------------------------------------------------ */
console.log('\n=== D2 空 __UPDATE_BASE__（node:vm 逻辑层 + CDP 零请求由 verify-release-browser.mjs 佐证）===');
const emptyApi = makeApi(FILE_PAGE, '');
const emptyBases = emptyApi.updateBases('version.json');
console.log('  pageHref=' + FILE_PAGE + ' / __UPDATE_BASE__="" → updateBases() = ' + JSON.stringify(emptyBases));
record('file:// + 空 base → updateBases() 返回 []（完全跳过检查、零网络请求）',
  Array.isArray(emptyBases) && emptyBases.length === 0);
record('空 base 时 manifestUrl() 不会被调用即已短路（useUpdateCheck 走 skipped 分支）',
  /if \(!updateBases\(\)\.length\) \{/.test(src) && /status: 'skipped'/.test(src));
const undefApi = makeApi(FILE_PAGE, undefined);
record('__UPDATE_BASE__ 缺失（undefined）同样返回 []',
  undefApi.updateBases('version.json').length === 0);
const validApi = makeApi(FILE_PAGE, 'https://a2e936b326a1ae089.app.workbuddy.host/?sharecode=5VGJBNAHYV');
record('非空 base 时 updateBases() 恰好 1 个候选（且保留 sharecode）',
  validApi.updateBases('version.json').length === 1
  && /sharecode=5VGJBNAHYV/.test(validApi.updateBases('version.json')[0]));

/* ------------------------------------------------------------------ *
 * D3 查询串透传
 * ------------------------------------------------------------------ */
console.log('\n=== D3 查询串透传（node:vm 复现 resolveFrom）===');
// 场景 1：网页版，页面与 base 均带 ?sharecode=ABC
const abcApi = makeApi('https://demo.example/app/?sharecode=ABC', 'https://demo.example/?sharecode=ABC');
const abcUrl = abcApi.resolveFrom('version.json', abcApi.updateBases('version.json')[0]);
console.log('  场景1 base 带 ?sharecode=ABC → ' + abcUrl);
record('派生 URL 保留 sharecode=ABC', new URL(abcUrl).searchParams.get('sharecode') === 'ABC');
record('中文 APK 文件名由 new URL 自动百分号编码',
  abcApi.resolveFrom('./背语雁.apk', 'https://demo.example/?sharecode=ABC')
    .includes('%E8%83%8C%E8%AF%AD%E9%9B%81.apk'));

// 场景 2：base 不带任何凭据，页面也不带 → 派生 URL 不引入多余参数
const plainApi = makeApi('https://demo.example/app/', 'https://demo.example/');
const plainUrl = plainApi.resolveFrom('version.json', plainApi.updateBases('version.json')[0]);
console.log('  场景2 无凭据 base → ' + plainUrl);
record('不带凭据的 base 不引入多余查询参数', new URL(plainUrl).search === '',
  'search=' + JSON.stringify(new URL(plainUrl).search));

// 场景 3：页面带凭据但 base 不带（官网同源场景）→ 从 pageHref 继承
const inheritApi = makeApi('https://demo.example/?sharecode=XYZ', '');
const inheritUrl = inheritApi.resolveFrom('./背语雁.apk', 'https://demo.example/version.json');
console.log('  场景3 页面 ?sharecode=XYZ + 无凭据 base → ' + inheritUrl);
record('resolveFrom 从 pageHref 继承查询串',
  new URL(inheritUrl).searchParams.get('sharecode') === 'XYZ');

// 场景 4：manifestUrl 的防缓存 v= 不覆盖 sharecode
const stampUrl = validApi.manifestUrl('version.json', validApi.updateBases('version.json')[0]);
const sp = new URL(stampUrl).searchParams;
console.log('  场景4 manifestUrl → ' + stampUrl);
record('manifestUrl 追加 v= 时间戳且保留 sharecode',
  sp.get('sharecode') === '5VGJBNAHYV' && /^\d+$/.test(sp.get('v') || ''));

/* ------------------------------------------------------------------ */
const failed = results.filter((r) => !r.ok);
console.log('\n=== 汇总 ===');
console.log('总断言 ' + results.length + ' / PASS ' + (results.length - failed.length) + ' / FAIL ' + failed.length);
failed.forEach((r) => console.log('  FAIL: ' + r.name));
console.log('RELEASE_LOGIC_' + (failed.length ? 'FAIL' : 'PASS'));
if (failed.length) process.exitCode = 1;
