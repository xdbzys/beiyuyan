#!/usr/bin/env node
/**
 * 《背群英·文言版》静态扫描（QA / 严过关）
 * 用法：node tests/static-scan.mjs
 *
 * 对源码目录与最终成品做确定性字符级计数，输出可直接贴进报告的表格。
 * 说明：成品为单行内联 HTML，rg -c 只按「行」计数会失真，故用 JS 正则做全局精确计数。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FINAL = '/workspace/背群英文言版.html';
const SRC = path.join(ROOT, 'src');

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

function count(text, re) {
  const m = String(text).match(re);
  return m ? m.length : 0;
}
function countAll(pattern, flags) {
  const re = new RegExp(pattern, flags || 'g');
  let total = 0;
  const perFile = [];
  srcFiles.forEach(function (f) {
    const t = fs.readFileSync(f, 'utf8');
    const n = count(t, re);
    if (n) perFile.push(path.relative(ROOT, f) + ':' + n);
    total += n;
  });
  return { total, perFile };
}

const finalText = fs.readFileSync(FINAL, 'utf8');
const line = '='.repeat(78);
const dash = '-'.repeat(78);

console.log(line);
console.log('静态扫描  |  QA 严过关  |  数据源: ' + FINAL + ' + ' + ROOT);
console.log(line);
console.log('源码文件数: ' + srcFiles.length + ' → ' + srcFiles.map(function (f) { return path.basename(f); }).join(', '));
console.log('成品字节数: ' + Buffer.byteLength(finalText, 'utf8'));
console.log('');

/* ---- 1. 核心组件唯一定义（听读功能已删除，不再包含 SpeakEngine / Listen*） ---- */
const defs = [
  ['export const TABS 定义', /export\s+const\s+TABS\b/g],
  ['export function AnswerBox', /export\s+function\s+AnswerBox\b/g],
  ['export function ExampleCard', /export\s+function\s+ExampleCard\b/g],
  ['export function WordCard', /export\s+function\s+WordCard\b/g],
  ['export function ProgressBar', /export\s+function\s+ProgressBar\b/g],
  ['export function appTip', /export\s+function\s+appTip\b/g],
  ['export function TabBar', /export\s+function\s+TabBar\b/g]
];
console.log('[1] 源码「唯一定义」计数（期望各为 1）');
console.log(dash);
defs.forEach(function (d) {
  const r = countAll(d[1].source, 'g');
  const flag = (d[0].includes('定义') || d[0].includes('单例') || d[0].includes('实例化')) && r.total === 1 ? 'OK' : '';
  console.log('  ' + d[0].padEnd(42) + ' = ' + String(r.total).padStart(3) + '  ' + flag + '  ' + r.perFile.join(' '));
});

/* ---- 2. TABS 内容与 PRD 映射 ---- */
const uiText = fs.readFileSync(path.join(SRC, 'ui.jsx'), 'utf8');
const tabsBlock = (uiText.match(/export const TABS = \[[\s\S]*?\n\];/) || [''])[0];
const tabIds = Array.from(tabsBlock.matchAll(/\{\s*id:\s*'([^']+)'\s*,\s*label:\s*'([^']+)'/g))
  .map(function (m) { return m[1] + '→' + m[2]; });
console.log('');
console.log('[2] TABS 元素（期望 6 个：背诵/词库/错词本/句式/出处/我的；听读已删除）');
console.log(dash);
console.log('  个数 = ' + tabIds.length);
console.log('  明细 = ' + tabIds.join(' | '));
const expected = ['learn→背诵', 'library→词库', 'wrong→错词本', 'pattern→句式', 'source→出处', 'me→我的'];
console.log('  与映射逐项一致 = ' + (JSON.stringify(tabIds) === JSON.stringify(expected) ? 'YES' : 'NO'));
const mainCases = count(fs.readFileSync(path.join(ROOT, 'src/main.jsx'), 'utf8'), /case\s+'(?:learn|library|wrong|pattern|source|me)'/g);
console.log('  main.jsx renderPage 的 case 分支数 = ' + mainCases + '（听读 case 已移除，期望 6）');

/* ---- 3. 禁用项 ---- */
console.log('');
console.log('[3] 禁用项计数（源码 / 成品，期望全为 0）');
console.log(dash);
const forbids = [
  ['alert(', /alert\s*\(/g],
  ['fetch(', /\bfetch\s*\(/g],
  ['XMLHttpRequest', /XMLHttpRequest/g],
  ['ghp_ token', /ghp_[A-Za-z0-9]+/g],
  ['src="http(s)://" 外部资源', /(?:src|href)\s*=\s*["']https?:\/\/[^"']+["']/g],
  ['<script type="module"', /<script[^>]*type=["']module["']/g],
  ['<link rel="stylesheet"', /<link[^>]*rel=["']stylesheet["']/g]
];
forbids.forEach(function (f) {
  const srcN = countAll(f[1].source, 'g').total;
  const finN = count(finalText, new RegExp(f[1].source, 'g'));
  console.log('  ' + f[0].padEnd(36) + ' 源码=' + String(srcN).padStart(3) + '  成品=' + String(finN).padStart(3));
});
console.log('  成品 https?:// 字符串总数（sources 参考链接，纯数据非请求） = ' +
  count(finalText, /https?:\/\//g));
const urlKinds = {};
Array.from(finalText.matchAll(/https?:\/\/[^\s"'<>\\]+/g)).forEach(function (m) {
  let host = '';
  try { host = new URL(m[0]).host; } catch (e) { host = '(非标准 URL 字符串)'; }
  urlKinds[host] = (urlKinds[host] || 0) + 1;
});
console.log('  按域名归类: ' + JSON.stringify(urlKinds));
console.log('  成品 <script 标签数 = ' + count(finalText, /<script\b/g) +
  '  <style 标签数 = ' + count(finalText, /<style\b/g) +
  '  id="root" 数 = ' + count(finalText, /id=["']root["']/g));
console.log('  成品外部引用标签/语句计数（期望全 0）:');
[
  ['<script ... src=', /<script[^>]*\bsrc\s*=/g],
  ['<link ... href=', /<link[^>]*\bhref\s*=/g],
  ['<img ... src=', /<img[^>]*\bsrc\s*=/g],
  ['<iframe', /<iframe\b/g],
  ['CSS @import', /@import\b/g],
  ['CSS/JS url(http', /url\(\s*["']?https?:\/\//g],
  ['import(... 动态导入', /\bimport\s*\(/g]
].forEach(function (f) {
  console.log('    ' + f[0].padEnd(24) + ' = ' + count(finalText, f[1]));
});

/* ---- 4. 英语专属功能残留 ---- */
console.log('');
console.log('[4] 英语专属 / 已裁剪功能关键词（区分注释命中与代码命中）');
console.log(dash);
const legacy = [
  'IPA', 'phonetic', 'wordTransformations', 'stripPosPrefix', 'POS_TAG_RE', 'cleanMeaning',
  'playAlbumEn', 'playAlbumUrl', 'zhvoice', 'trimAlbumCacheIfNeeded', 'WHEEL_EN_REPEAT',
  'OCR', 'app-update', 'APP_VERSION', 'webHtmlUrl', 'isNativeApp', 'isFullWeb', 'capacitor',
  '音标', '词形变化', '词根词缀', '热更新', 'AI接口', '离线英文语音包', '拍照导入'
];
legacy.forEach(function (kw) {
  let code = 0, comment = 0;
  const files = [];
  srcFiles.forEach(function (f) {
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    let c = 0, m = 0;
    lines.forEach(function (ln) {
      if (ln.indexOf(kw) < 0) return;
      const t = ln.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('* ')) m += 1;
      else c += 1;
    });
    if (c || m) { code += c; comment += m; files.push(path.basename(f) + '(代码' + c + '/注释' + m + ')'); }
  });
  const fin = count(finalText, new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'));
  if (code || comment || fin) {
    console.log('  ' + kw.padEnd(26) + ' 源码代码行=' + code + ' 注释行=' + comment + ' 成品=' + fin + '  ' + files.join(' '));
  }
});
console.log('  （上表仅列出有命中的关键词；注释命中为「已删除 X」的说明文字，不构成功能残留）');

/* ---- 5. 听读功能已删除（源码文件与关键符号均不存在） ---- */
console.log('');
console.log('[5] 听读功能删除校验（listen.jsx 已移除，Listen* / SpeakEngine 全库 0 命中）');
console.log(dash);
const listenFileExists = fs.existsSync(path.join(SRC, 'listen.jsx'));
console.log('  src/listen.jsx 文件存在 = ' + (listenFileExists ? 'YES（异常）' : 'NO（已删除）'));
const listenSyms = ['ListenProvider', 'ListenPlayer', 'useListen', 'ListenContext', 'SpeakEngine', 'speechSynthesis', 'SpeechSynthesisUtterance'];
const symHits = {};
listenSyms.forEach(function (s) {
  symHits[s] = countAll(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g').source, 'g').total;
});
console.log('  残留符号计数（期望全 0）:');
listenSyms.forEach(function (s) {
  console.log('    ' + s.padEnd(22) + ' = ' + symHits[s]);
});
const mainJsx = fs.readFileSync(path.join(ROOT, 'src/main.jsx'), 'utf8');
console.log('  main.jsx 含 听读 case / ListenProvider 包裹 = ' +
  ((/case\s+'listen'/.test(mainJsx) || /ListenProvider/.test(mainJsx)) ? 'YES（异常）' : 'NO'));
const uiText2 = fs.readFileSync(path.join(SRC, 'ui.jsx'), 'utf8');
console.log('  ui.jsx 含 ListenPlayer / 听读 Tab = ' +
  (/(ListenPlayer|'listen')/.test(uiText2) ? 'YES（异常）' : 'NO'));
console.log(line);
