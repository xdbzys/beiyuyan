/**
 * 成品 APK 启动安全性校验（防「升级后一打开就闪退」复发）。
 *
 * 背景：Android 在应用进程启动阶段就会实例化 Manifest 里声明的全部
 * ContentProvider 与 Activity。若 android:name 指向的类在 classes.dex 中不存在
 * （典型案例：把静态内部类 MainActivity$ApkProvider 误写成顶层类
 * com.beiyuyan.wenyan.ApkProvider），会抛 ClassNotFoundException 直接崩溃，
 * 页面 JS 完全没有机会执行，表现就是「装上新版本一打开就闪退」。
 *
 * 本脚本从「已签名成品 APK」反向验证，与构建脚本里的编译期校验形成双保险：
 *   ① 解析 APK 内 AndroidManifest.xml，取出所有本包组件类名；
 *   ② 读取 classes.dex，确认每个类都有对应的 class descriptor；
 *   ③ 核对 versionCode / versionName 与 package.json、deploy/version.json 一致；
 *   ④ 确认关键 JS 桥接类仍在 dex 中（返回键 / 应用内更新 / 数据备份）。
 *
 * 用法： node tests/verify-apk-components.mjs
 *       APK=/path/to.apk AAPT2=/path/to/aapt2 node tests/verify-apk-components.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APK = process.env.APK || '/workspace/背文雁.apk';
const AAPT2 = process.env.AAPT2
  || process.env.BT && path.join(process.env.BT, 'aapt2')
  || '/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d66-fa0257cce000/tools/bt/android-14/aapt2';

let failures = 0;
function check(ok, name, detail) {
  console.log('  [' + (ok ? 'PASS' : 'FAIL') + '] ' + name + (detail ? '  ' + detail : ''));
  if (!ok) failures += 1;
}

function run(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

console.log('APK: ' + APK);
check(fs.existsSync(APK), '成品 APK 存在');
if (!fs.existsSync(APK)) process.exit(1);

// ---- ① 从 APK 内二进制 Manifest 提取组件类名 -----------------------------
let componentNames = [];
let badging = '';
if (fs.existsSync(AAPT2)) {
  const xml = run(AAPT2, ['dump', 'xmltree', APK, '--file', 'AndroidManifest.xml']);
  for (const m of xml.matchAll(/android:name\(0x[0-9a-f]+\)="([^"]+)"/g)) {
    const name = m[1];
    if (name.startsWith('com.beiyuyan.wenyan')) componentNames.push(name);
  }
  badging = run(AAPT2, ['dump', 'badging', APK]);
} else {
  console.log('  [WARN] 未找到 aapt2（可设 AAPT2=/path），跳过 Manifest 解析');
}
componentNames = [...new Set(componentNames)].sort();
console.log('  Manifest 本包组件类: ' + JSON.stringify(componentNames));
check(componentNames.length > 0, '解析到本包组件类声明', '共 ' + componentNames.length + ' 个');

// ---- ② classes.dex 里逐个确认 class descriptor ---------------------------
let dex = null;
try {
  dex = execFileSync('unzip', ['-p', APK, 'classes.dex'], { maxBuffer: 64 * 1024 * 1024 });
} catch (e) {
  console.log('  [FAIL] 无法读取 classes.dex: ' + e.message);
  failures += 1;
}
if (dex) {
  const latin = dex.toString('latin1');
  for (const full of componentNames) {
    const descriptor = 'L' + full.replace(/\./g, '/') + ';';
    check(latin.includes(descriptor), 'dex 中存在组件类 ' + full, descriptor);
  }
  // 关键桥接：缺任何一个都说明原生层功能被意外裁掉。
  for (const cls of [
    'MainActivity$BackBridge', 'MainActivity$UpdateBridge',
    'MainActivity$BackupBridge', 'MainActivity$ApkProvider'
  ]) {
    const descriptor = 'Lcom/beiyuyan/wenyan/' + cls + ';';
    check(latin.includes(descriptor), 'dex 中保留桥接类 ' + cls);
  }
}

// ---- ③ 版本号一致性 ------------------------------------------------------
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const versionJsonPath = path.join(ROOT, 'deploy/version.json');
if (badging) {
  const vc = /versionCode='(\d+)'/.exec(badging);
  const vn = /versionName='([^']+)'/.exec(badging);
  check(!!vc && !!vn, 'APK 含 versionCode / versionName',
    vc ? 'code=' + vc[1] : '?', undefined);
  if (vn) check(vn[1] === pkg.version, 'APK versionName 与 package.json 一致', vn[1] + ' vs ' + pkg.version);
  if (vc && fs.existsSync(versionJsonPath)) {
    const v = JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'));
    const code = Number(v.apkVersionCode || v.versionCode);
    check(Number(vc[1]) === code, 'APK versionCode 与 version.json 一致', vc[1] + ' vs ' + code);
  }
}

// ---- ④ 结论 --------------------------------------------------------------
console.log('\nAPK_COMPONENTS_PASS: ' + (failures ? 'NO' : 'YES') + '  (失败 ' + failures + ')');
process.exit(failures ? 1 : 0);
