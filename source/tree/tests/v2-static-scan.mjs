#!/usr/bin/env node
/**
 * 《背群英·文言版》v2 增量修复 —— 静态扫描复核（QA / 严过关）
 * 用法：node tests/v2-static-scan.mjs
 *
 * 覆盖任务书 E 项：命名重命名、禁用项、听读四件套、TABS=7。
 * 成品是单行内联 HTML，一律用「全局正则命中数」计数，不用按行的 grep -c（会失真）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
// QA_FINAL 仅用于「证伪注入」：对外链假 HTML 跑同一套断言而不改动磁盘成品。
const FINAL = process.env.QA_FINAL || '/workspace/背语雁.html';

const srcFiles = [];
function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(js|jsx|css)$/.test(e.name)) srcFiles.push(p);
  });
}
walk(SRC);
['index.html', 'vite.config.js', 'package.json'].forEach(function (f) {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) srcFiles.push(p);
});

const readText = f => fs.readFileSync(f, 'utf8');
const finalText = readText(FINAL);
function count(text, re) { const m = String(text).match(re); return m ? m.length : 0; }
function srcTotal(re, exclude) {
  const skip = exclude || [];
  return srcFiles.filter(f => skip.indexOf(path.relative(ROOT, f)) < 0)
    .reduce((n, f) => n + count(readText(f), re), 0);
}
function srcWhere(re) {
  const hits = srcFiles.filter(f => count(readText(f), re) > 0)
    .map(f => path.relative(ROOT, f) + '×' + count(readText(f), re));
  return hits.length ? hits.join(', ') : '(无)';
}

const line = '='.repeat(78);
const dash = '-'.repeat(78);
const failures = [];
function check(ok, label, detail) {
  console.log('  [' + (ok ? 'PASS' : 'FAIL') + '] ' + label + '  ' + detail);
  if (!ok) failures.push(label + ' → ' + detail);
}

console.log(line);
console.log('v2 静态扫描复核  |  QA 严过关');
console.log('源码文件数=' + srcFiles.length + '   成品=' + FINAL +
  '   成品字节=' + Buffer.byteLength(finalText, 'utf8'));
console.log(line);

/* ---- E1 听读残留符号（已删除，期望全 0） ---- */
console.log('\n[E1] 听读相关符号残留（listenPhonetic / listenSubtitle 均为 0 命中）');
console.log(dash);
const phoSrc = srcTotal(/listenPhonetic/g);
const phoFin = count(finalText, /listenPhonetic/g);
const subSrc = srcTotal(/listenSubtitle/g);
const subFin = count(finalText, /listenSubtitle/g);
console.log('  listenPhonetic : 源码=' + phoSrc + '  成品=' + phoFin);
console.log('  listenSubtitle : 源码=' + subSrc + '  成品=' + subFin);
check(phoSrc === 0 && phoFin === 0, 'src/ 与成品 listenPhonetic 均 0 命中', 'src=' + phoSrc + ' fin=' + phoFin);
check(subSrc === 0 && subFin === 0, 'src/ 与成品 listenSubtitle 均 0 命中（听读已删除）', 'src=' + subSrc + ' fin=' + subFin);

/* ---- E2 禁用项 ----
   PWA 增量自修（ROUTE: QA）：原断言「成品 <link href> 数量 = 0」把
   data: 内联的 manifest / favicon / apple-touch-icon 误判为外部资源（假阳性）。
   现改为：只拦截真正指向外部 http(s):// 的 src/href；data: 内联与 ./ 相对路径放行。
   forbids 里的通用绝对 URL 拦截能力原样保留，不放宽对外部请求的检查。 */
console.log('\n[E2] 禁用项（源码 / 成品，期望全 0；仅拦截外部 http(s):// 的 src/href，data: 内联 / 相对路径放行）');
console.log(dash);
const forbids = [
  ['ghp_ token', /ghp_[A-Za-z0-9]+/g],
  ['fetch(', /\bfetch\s*\(/g],
  ['XMLHttpRequest', /XMLHttpRequest/g],
  ['alert(', /alert\s*\(/g],
  ['外部 src|href="http…"', /(?:src|href)\s*=\s*["']https?:\/\/[^"']+["']/g]
];
/* fetch 只允许出现在更新通道 src/update.js（版本清单旁路检查，失败静默降级），
   其余源码仍要求 0 命中，避免核心背诵流程引入网络依赖。 */
const SRC_ALLOW = { 'fetch(': ['src/update.js'] };
/* 成品把 src 全量内联，update.js 里那 1 处 fetch 也会进成品，因此按源码放行数折算期望值；
   其余禁用项仍旧要求成品 0 命中。 */
const FIN_ALLOW = { 'fetch(': 1 };
forbids.forEach(function (f) {
  const a = srcTotal(f[1], SRC_ALLOW[f[0]]);
  const b = count(finalText, f[1]);
  const allow = FIN_ALLOW[f[0]] || 0;
  console.log('  ' + f[0].padEnd(30) + ' 源码=' + String(a).padStart(3) + '  成品=' + String(b).padStart(3) +
    (allow ? '（更新通道放行 ' + allow + '）' : ''));
  check(a === 0 && b === allow, '禁用项[' + f[0] + '] 上限 ' + allow, 'src=' + a + ' fin=' + b);
});
// 只统计「属性值以 http(s):// 开头」的资源标签；href="data:…" / href="./…" 不计入。
const extTags = [
  ['<script src="http…">', /<script[^>]*\bsrc\s*=\s*["']https?:\/\//g],
  ['<link href="http…">', /<link[^>]*\bhref\s*=\s*["']https?:\/\//g],
  ['<img src="http…">', /<img[^>]*\bsrc\s*=\s*["']https?:\/\//g],
  ['<iframe', /<iframe\b/g],
  ['CSS @import', /@import\b/g],
  ['url(http', /url\(\s*["']?https?:\/\//g],
  ['import(', /\bimport\s*\(/g]
];
let extBad = 0;
extTags.forEach(function (t) {
  const n = count(finalText, t[1]);
  extBad += n;
  console.log('  成品 ' + t[0].padEnd(26) + ' = ' + n);
});
check(extBad === 0, '成品无外部 http(s):// 资源引用（data:/相对路径放行）', '合计=' + extBad);
/* 反向自证：防止「为消除假阳性而把 E2 检查整段删掉」造成假阴性。
   正品必须存在 data: 内联的 PWA 资源链接（说明放行业已生效），
   且外部 http(s) 的 src|href 仍必须严格为 0。 */
const dataLinks = count(finalText, /(?:src|href)\s*=\s*["']data:[^"']*["']/g);
const extLinks = count(finalText, /(?:src|href)\s*=\s*["']https?:\/\/[^"']*["']/g);
console.log('  成品 data: 内联 src|href = ' + dataLinks + '   外部 http(s) src|href = ' + extLinks);
check(dataLinks >= 1 && extLinks === 0,
  '放行生效且外部检查未放宽：data: 内联资源存在、外部 src|href 为 0',
  'data=' + dataLinks + ' ext=' + extLinks);
console.log('  成品 https?:// 字符串总数（sources 参考链接，纯数据非请求） = ' +
  count(finalText, /https?:\/\//g));

/* ---- E3 听读四件套已删除 ---- */
console.log('\n[E3] 听读四件套已删除校验（SpeakEngine / Listen* 全库 0 命中）');
console.log(dash);
const four = [
  ['class SpeakEngine', /class\s+SpeakEngine\b/g],
  ['export function ListenProvider', /export\s+function\s+ListenProvider\b/g],
  ['export function ListenPlayer', /export\s+function\s+ListenPlayer\b/g],
  ['export function useListen', /export\s+function\s+useListen\b/g]
];
let fourBad = 0;
four.forEach(function (f) {
  const n = srcTotal(f[1]);
  console.log('  ' + f[0].padEnd(34) + ' = ' + n + '  ' + srcWhere(f[1]));
  if (n !== 0) fourBad += 1;
  check(n === 0, '四件套[' + f[0] + '] 已删除（0 命中）', '实际 ' + n);
});
const ssRe = /window\.speechSynthesis\b/g;
const ssFiles = srcFiles.filter(f => count(readText(f), ssRe) > 0).map(f => path.basename(f));
console.log('  window.speechSynthesis 命中文件: ' + (ssFiles.join(', ') || '(无)'));
check(ssFiles.length === 0, 'window.speechSynthesis 全库 0 命中（听读已删除）', ssFiles.join(',') || '(无)');

/* ---- E4 TABS ---- */
console.log('\n[E4] TABS 为 6（听读已删除）');
console.log(dash);
const uiText = readText(path.join(SRC, 'ui.jsx'));
const block = (uiText.match(/export const TABS = \[[\s\S]*?\n\];/) || [''])[0];
const tabIds = Array.from(block.matchAll(/\{\s*id:\s*'([^']+)'\s*,\s*label:\s*'([^']+)'/g))
  .map(m => m[1] + '→' + m[2]);
const tabsDef = srcTotal(/export\s+const\s+TABS\b/g);
console.log('  TABS 定义数 = ' + tabsDef);
console.log('  TABS 元素数 = ' + tabIds.length + '   明细: ' + tabIds.join(' | '));
const expected = ['learn→背诵', 'library→词库', 'wrong→错词本',
  'pattern→句式', 'source→课文', 'me→我的'];
check(tabsDef === 1 && tabIds.length === 6 && JSON.stringify(tabIds) === JSON.stringify(expected),
  'TABS 定义 1 处、元素 6 个且映射一致', '定义=' + tabsDef + ' 元素=' + tabIds.length);

console.log('\n' + line);
console.log('V2_STATIC_PASS: ' + (failures.length === 0 ? 'YES' : 'NO') + '   失败项数=' + failures.length);
console.log(line);
if (failures.length) {
  failures.forEach((f, i) => console.log('  ' + (i + 1) + '. ' + f));
  process.exitCode = 1;
}
