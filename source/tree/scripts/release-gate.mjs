#!/usr/bin/env node
/**
 * 背文雁 · 发布门禁（作者端，P0）。
 *  prohibits apkSize=0 / apkSha256 为空的清单发布；校验 keystore、五处版本号、
 *  APK 真实大小与 SHA-256、版本不降级。任一不通过即 exit(1)，阻止部署。
 * 用法：node scripts/release-gate.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateContent } from './validate-content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
let checks = 0;

function check(ok, label, detail) {
  checks += 1;
  if (!ok) errors.push(label + (detail ? ' :: ' + detail : ''));
}
function read(rel) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
}
function matchOne(text, re, label) {
  const m = re.exec(text || '');
  check(!!m, label, m ? '' : '未匹配');
  return m ? m[1] : '';
}

const pkg = JSON.parse(read('package.json') || '{}');
const manifest = JSON.parse(read('deploy/version.json') || '{}');
const updateSrc = read('src/update.js');
const indexHtml = read('index.html');
const androidXml = read('android/AndroidManifest.xml');
const genSrc = read('scripts/gen-manifests.mjs');
const baseConf = read('android/update-base.conf').split(/\r?\n/)
  .map(function (line) { return line.trim(); })
  .filter(function (line) { return line && !line.startsWith('#'); })[0] || '';

// 1) 签名密钥与 UPDATE_BASE（缺一则不得发布）
check(fs.existsSync(path.join(ROOT, 'android/beiyuyan.keystore')), 'keystore 存在');
check(!!baseConf && /^https?:\/\//.test(baseConf), 'UPDATE_BASE 为正式公网地址',
  baseConf ? '非 http(s) 地址' : '预发布态禁止部署');

// 2) 五处版本号一致性
const ver = pkg.version || '';
const code = matchOne(updateSrc, /APP_VERSION_CODE\s*=\s*(\d+)/, 'APP_VERSION_CODE 存在');
check(matchOne(updateSrc, /APP_VERSION\s*=\s*'([^']+)'/, 'APP_VERSION 存在') === ver, 'src/update.js 版本一致');
check(matchOne(indexHtml, /<meta name="app-version" content="([^"]+)"/, 'index.html 版本存在') === ver, 'index.html 版本一致');
check(matchOne(androidXml, /android:versionName="([^"]+)"/, 'versionName 存在') === ver, 'AndroidManifest versionName 一致');
check(matchOne(androidXml, /android:versionCode="(\d+)"/, 'versionCode 存在') === code, 'AndroidManifest versionCode 一致');
check(matchOne(genSrc, /const VERSION\s*=\s*'([^']+)'/, 'gen VERSION 存在') === ver, 'gen-manifests VERSION 一致');
check(matchOne(genSrc, /const VERSION_CODE\s*=\s*(\d+)/, 'gen VERSION_CODE 存在') === code, 'gen-manifests VERSION_CODE 一致');

// 3) 清单产品与版本字段
check(manifest.product === '背语雁' && manifest.packageName === 'com.beiyuyan.wenyan',
  '清单产品与包名校验', JSON.stringify([manifest.product, manifest.packageName]));
check(String(manifest.version) === ver && String(manifest.apkVersion) === ver
  && String(manifest.webVersion) === ver, '清单三段版本号一致');
check(Number(manifest.versionCode) === Number(code)
  && Number(manifest.apkVersionCode) === Number(code)
  && Number(manifest.webVersionCode) === Number(code), '清单三段版本码一致');

// 4) APK 实体、大小与 SHA-256：禁止空包 / 空哈希发布
const apkPath = path.join(ROOT, 'deploy/背文雁.apk');
const hasApk = fs.existsSync(apkPath);
check(hasApk, 'deploy/背文雁.apk 存在');
let actualSize = 0;
let actualSha = '';
if (hasApk) {
  const buf = fs.readFileSync(apkPath);
  actualSize = buf.length;
  actualSha = crypto.createHash('sha256').update(buf).digest('hex');
  check(actualSize > 0 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04,
    'APK 非空且为合法 ZIP/PK 头');
}
const declaredSize = Number(manifest.apkSize);
const declaredSha = String(manifest.apkSha256 || '').toLowerCase();
check(Number.isFinite(declaredSize) && declaredSize > 0, '清单 apkSize > 0', String(declaredSize));
check(/^[0-9a-f]{64}$/.test(declaredSha), '清单 apkSha256 为 64 位十六进制', declaredSha || '(空)');
check(actualSize === declaredSize, '清单 apkSize 与 APK 实际大小一致',
  declaredSize + ' vs ' + actualSize);
check(actualSha === declaredSha, '清单 apkSha256 与 APK 实际 SHA-256 一致',
  declaredSha.slice(0, 16) + ' vs ' + actualSha.slice(0, 16));
check(Number(manifest.minVersionCode) <= Number(code), 'minVersionCode 不高于当前版本码');
check(manifest.forceUpdate === false, '扩展字段 forceUpdate 恒为 false（禁止强制升级）');
check(Number(manifest.manifestVersion) >= 1, '扩展字段 manifestVersion >= 1');
check(Number(manifest.rollout) >= 0 && Number(manifest.rollout) <= 100, '扩展字段 rollout 在 0~100');
check(typeof manifest.channel === 'string' && manifest.channel.length > 0, '扩展字段 channel 非空');
check(/^\d{4}-\d{2}-\d{2}T/.test(String(manifest.publishedAt || '')), '扩展字段 publishedAt 为 ISO 时间');
check(typeof manifest.minSupportedVersion === 'string' && manifest.minSupportedVersion.length > 0,
  '扩展字段 minSupportedVersion 非空');
check(Object.keys(manifest).length === 24, 'version.json 键数完整（24）');

// 5) 内容质量门禁：字段完整性 / 义项重复 / 例句出处 / 标签冲突 / 干扰项不足
const content = validateContent({
  words: (await import('../src/data/wordBank.js')).words,
  syntaxPatterns: (await import('../src/data/wordBank.js')).syntaxPatterns,
  sources: (await import('../src/data/wordBank.js')).sources,
  examExamples: (await import('../src/data/examExamples.js')).examExamples,
  examplesExtra: (await import('../src/data/examplesExtra.js')).examplesExtra
});
check(content.pass, '词库内容质量校验（字段/重复/出处/干扰项）',
  content.failures.length ? content.failures.slice(0, 8).map(function (f) { return f.code + ' ' + f.loc; }).join('；') : '');
console.log('词库规模：' + JSON.stringify(content.stats));

if (errors.length) {
  console.error('=== 发布门禁未通过（' + errors.length + '/' + checks + '）===');
  errors.forEach(function (e) { console.error('  FAIL ' + e); });
  process.exit(1);
}
console.log('=== 发布门禁通过（' + checks + '/' + checks + '）===');
console.log('版本 v' + ver + ' / versionCode ' + code + ' · apkSize ' + actualSize + ' · sha256 ' + actualSha.slice(0, 16) + '…');
