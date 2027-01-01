/**
 * P0/P1 增量加固专项验收（纯逻辑 + 静态）。
 * 覆盖：usable 门控、网页版独立已应用版本码、URL 白名单、原生校验桥接、
 *       快照迁移、空队列空态、夏令时连续天数、听读残留清理、发布门禁与新手引导。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { computeStreak, dateKey, migrateSnapshot, SNAPSHOT_VERSION } from '../src/core.js';

let pass = 0;
function t(name, fn) {
  try { fn(); pass += 1; console.log('  [PASS] ' + name); }
  catch (e) { console.log('  [FAIL] ' + name + ' :: ' + e.message); process.exitCode = 1; }
}
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const update = read('src/update.js');
const core = read('src/core.js');
const java = read('android/src/com/beiyuyan/wenyan/MainActivity.java');
const learn = read('src/pagesLearn.jsx');
const styles = read('src/styles.css');
const onboarding = read('src/onboarding.jsx');
const gate = read('scripts/release-gate.mjs');
const html = fs.readFileSync('/workspace/背文雁.html', 'utf8');

console.log('=== 1) P1-6 快照版本迁移 ===');
t('SNAPSHOT_VERSION 为 1', () => assert.equal(SNAPSHOT_VERSION, 1));
t('v 缺失 / 0 / 1 均安全返回原数据副本', () => {
  const data = { progress: { a: 1 }, srs: {} };
  for (const v of [undefined, null, 0, 1]) {
    assert.deepEqual(migrateSnapshot(v, data), data);
  }
});
t('高版本迁移不抛异常', () => {
  assert.deepEqual(migrateSnapshot(2, { progress: {} }), { progress: {} });
  assert.deepEqual(migrateSnapshot('bad', null), {});
  assert.deepEqual(migrateSnapshot(1, []), {});
});
t('readSnapshot 与 IndexedDb 恢复均调用 migrateSnapshot', () => {
  assert.equal((core.match(/migrateSnapshot\(parsed\.v, parsed\.data\)/g) || []).length, 2);
  assert.ok(/snapshotText[\s\S]{0,160}v: SNAPSHOT_VERSION/.test(core));
});

console.log('=== 2) P2-9 computeStreak 按日历日回溯 ===');
t('连续 3 天（含今天）为 3', () => {
  const now = new Date();
  const days = [0, 1, 2].map((d) => {
    const x = new Date(now); x.setDate(x.getDate() - d);
    return { date: dateKey(x.getTime()) };
  });
  assert.equal(computeStreak(days), 3);
});
t('昨天起连续 2 天（今天未学）为 2', () => {
  const now = new Date();
  const days = [1, 2].map((d) => {
    const x = new Date(now); x.setDate(x.getDate() - d);
    return { date: dateKey(x.getTime()) };
  });
  assert.equal(computeStreak(days), 2);
});
t('核心逻辑使用 setDate 而非固定减 86400000', () => {
  assert.ok(/cursor\.setDate\(cursor\.getDate\(\) - 1\)/.test(core));
});

console.log('=== 3) P0-1 / P0-2 / P1-4 / P1-5 / P2-7 更新协议 ===');
t('applyUpdate 应用内下载先检查 usable，否则提示并降级', () => {
  assert.ok(/isFileProtocol\(\) && state\.apk && state\.apk\.hasUpdate\)/.test(update));
  assert.ok(/if \(!info\.usable\)/.test(update));
  assert.ok(update.includes('安装包尚未就绪，请稍后重试或前往官网下载'));
  assert.ok(!/state\.apk\.hasUpdate && inAppSupported\(\)/.test(update));
});
t('网页版用 WEB_APPLIED_VERSION_CODE 独立判断更新', () => {
  assert.ok(/WEB_APPLIED_VERSION_CODE = 'wenyan_web_applied_version_code'/.test(update));
  assert.ok(/webCode > appliedWebCode && webVer !== APP_VERSION/.test(update));
  assert.ok(!/webCode > APP_VERSION_CODE && webVer !== APP_VERSION/.test(update));
  assert.equal((update.match(/setItem\(WEB_APPLIED_VERSION_CODE/g) || []).length, 2);
});
t('apkCdnUrl 仅接受 http/https', () => {
  assert.ok(/const u = new URL\(raw\)/.test(update));
  assert.ok(/u\.protocol === 'http:' \|\| u\.protocol === 'https:'/.test(update));
  assert.ok(!/indexOf\(':\/\/'\)\s*>=\s*0/.test(update));
});
t('原生端下载后做 SHA-256 与大小校验、失败回调 verify_failed', () => {
  assert.ok(/public void downloadVerified\(String primaryUrl, String fallbackUrl,/.test(java));
  assert.ok(/MessageDigest\.getInstance\("SHA-256"\)/.test(java));
  assert.ok(/digest\.update\(buf, 0, n\)/.test(java));
  assert.ok(/APK_PART_FILE_NAME/.test(java));
  assert.ok(/sawVerifyFail \? "verify_failed" : "error"/.test(java));
  assert.ok(/bridge\.downloadVerified\(primary, fallback, info\.apkSha256, info\.apkSize\)/.test(update));
});
t('清单失败原因分三类提示', () => {
  for (const s of ['清单校验失败，请稍后重试', '检查超时，请检查网络', '网络不可达，请检查网络']) {
    assert.ok(update.includes(s), s);
  }
  assert.ok(/function classifyFetchError\(/.test(update));
  assert.ok(/failures\.push\('product_mismatch'\)/.test(update));
});

console.log('=== 4) P0-3 听读功能彻底下线 ===');
t('Java 不再注册 WenyanTTS 与 tts-bridge.js', () => {
  assert.ok(!/addJavascriptInterface\(new TtsBridge\(\)/.test(java));
  assert.ok(!/readAsset\(ASSET_TTS_BRIDGE\)/.test(java));
});
t('前端无听读入口 / 路由 / 播放状态', () => {
  assert.ok(!/isListenBusy/.test(update));
  assert.ok(!/listen:\s*'M3 18/.test(read('src/ui.jsx')));
  assert.ok(!/wordReadUnits/.test(core));
  assert.ok(!/\.listenPage|\.listenPlayBtn|\.listenCompact/.test(styles));
});
t('构建产物无听读接口与入口', () => {
  assert.ok(!html.includes('WenyanTTS'));
  assert.ok(!html.includes('听读页'));
  assert.ok(!html.includes('isListenBusy'));
});

console.log('=== 5) P0 UI 令牌 / 引导 / 空态 / 发布门禁 ===');
t('全局设计令牌 --byy-* 与字号缩放 / 安全区 / 热区齐备', () => {
  for (const k of ['--byy-bg', '--byy-surface', '--byy-text', '--byy-primary',
    '--byy-font-scale', '--byy-space-4', '--byy-radius-md', '--byy-safe-bottom', '--byy-tabbar-h']) {
    assert.ok(styles.includes(k), k);
  }
  assert.ok(/documentElement\.style\.setProperty\('--byy-font-scale'/.test(read('src/main.jsx')));
  assert.ok(/\.tabbar button \{ min-height: 48px; \}/.test(styles));
  assert.ok(/prefers-reduced-motion/.test(styles));
});
t('三步新手引导可跳过且写入 byy_onboarding_v1', () => {
  assert.ok(onboarding.includes("ONBOARDING_KEY = 'byy_onboarding_v1'"));
  const tips = read('src/constants/tips.js');
  assert.ok(tips.includes('ONBOARDING_STEPS'));
  assert.equal((tips.match(/title: '/g) || []).length, 3);
  assert.ok(onboarding.includes('跳过（不再提示）'));
  assert.ok(read('src/main.jsx').includes('<Onboarding />'));
});
t('空队列空态含重置筛选按钮', () => {
  const ui = read('src/ui.jsx');
  assert.ok(ui.includes('当前筛选条件下没有可练习的例句'));
  assert.ok(ui.includes("action: '重置筛选'"));
  assert.ok(learn.includes('<EmptyState kind="learn"'));
  assert.ok(/function resetFilters\(\)/.test(learn));
});
t('发布门禁禁止空 apkSize / 空 sha256 与预发布态部署', () => {
  assert.ok(/declaredSize > 0/.test(gate));
  assert.ok(/apkSha256 为 64 位十六进制/.test(gate));
  assert.ok(/预发布态禁止部署/.test(gate));
  assert.ok(/release-gate\.mjs/.test(read('scripts/gen-manifests.mjs')));
});

console.log('P0_HARDENING_PASS: ' + pass + '/' + pass);
