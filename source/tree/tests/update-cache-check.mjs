#!/usr/bin/env node
/**
 * v1.23.2 更新安装包缓存复用 —— 源码静态断言 + 独立无头 Chrome 端到端实测。
 *
 * 覆盖「退出系统安装界面后再次更新不重复下载」的完整链路：
 *  A) Java：同版本 SHA-256 缓存命中即安装、hasCachedApk 查询、
 *     Range 断点续传 + 整包哈希校验、onResume 返回 installing_back。
 *  B) JS / UI：apkCached 状态、installing_back 提示、「打开安装界面」按钮、
 *     缓存失效后回退到「下载并更新」。
 *  C) APK classes.dex 实际包含新增实现。
 *  D) 浏览器真实点击与 __wenyanApkProgress 状态流。
 *
 * 用法：node tests/update-cache-check.mjs（自带 HTTP mock 与独立 Chrome 进程组）
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';

const ROOT = '/workspace/wenyan-recite';
const FILE_URL = 'file:///workspace/\u80cc\u6587\u96c1.html';
const PORT = 9455;
const MANIFEST_PORT = 8898;
const PROFILE = '/tmp/qa-update-cache-profile';
const CHROME = fs.existsSync('/opt/google/chrome/chrome')
  ? '/opt/google/chrome/chrome' : '/usr/bin/chromium';
const CDP_HTTP = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const failures = [];
function assert(cond, name, detail = '') {
  if (!cond) failures.push(name + (detail ? ' → ' + detail : ''));
  console.log('  [' + (cond ? 'PASS' : 'FAIL') + '] ' + name + (detail ? '  ' + detail : ''));
}

const java = fs.readFileSync(ROOT + '/android/src/com/beiyuyan/wenyan/MainActivity.java', 'utf8');
const updateJs = fs.readFileSync(ROOT + '/src/update.js', 'utf8');
const extraJsx = fs.readFileSync(ROOT + '/src/pagesExtra.jsx', 'utf8');
const uiJsx = fs.readFileSync(ROOT + '/src/ui.jsx', 'utf8');

/* ---------- A) 原生层静态断言 ---------- */
assert(java.includes('public boolean hasCachedApk(String expectedSha, long expectedSize)'),
  'A1 原生层提供缓存查询接口 hasCachedApk');
assert(java.includes('if (cacheMatches(finalApk, sha, size))'),
  'A2 下载前先校验同版本已缓存 APK');
assert(/if \(cacheMatches\(finalApk, sha, size\)\) \{\s*install\(finalApk\);\s*return;\s*\}/.test(java),
  'A3 命中缓存直接调起安装器并 return（不联网）');
assert(java.includes('MessageDigest.getInstance("SHA-256")')
  && java.includes('sha.equals(hexOf(digest.digest()))'),
  'A4 缓存与下载校验均使用整包 SHA-256');
assert(java.includes('conn.setRequestProperty("Range", "bytes=" + resumeFrom + "-")')
  && java.includes('rangeStart(rangeHeader) != resumeFrom'),
  'A5 未完成 .part 支持 Range 断点续传且核对起点');
assert(java.includes('downloadOnce(target, part, sha, size, 0L)'),
  'A6 续传失败时全量重下一次兜底');
assert(java.includes("window.__wenyanApkProgress(100,'installing_back')"),
  'A7 从系统安装界面返回时回调 installing_back');
assert(java.includes('awaitingInstallResult = true') && java.includes('onResume()'),
  'A8 安装器调起与返回状态闭环');

/* ---------- B) JS / UI 静态断言 ---------- */
assert(updateJs.includes('export function cachedApkReady(info)')
  && updateJs.includes('apkCached: isFileProtocol() && cachedApkReady(apk)'),
  'B1 清单检查后同步查询缓存就绪状态');
assert(updateJs.includes("nextStatus === 'installing_back'"),
  'B2 前端处理 installing_back 状态');
assert(extraJsx.includes('打开安装界面') && extraJsx.includes('不会重新下载'),
  'B3 更新面板给出「打开安装界面」与不重复下载提示');
assert(uiJsx.includes('打开安装界面'),
  'B4 开屏新版本弹窗同步显示缓存就绪文案');

/* ---------- C) APK DEX 实测（classes.dex 以 STORED 追加，字符串直接可见） ---------- */
const apk = fs.readFileSync('/workspace/\u80cc\u6587\u96c1.apk');
assert(apk.length > 100000, 'C1 成品 APK 存在且非空', apk.length + ' 字节');
assert(apk.includes(Buffer.from('hasCachedApk'))
  && apk.includes(Buffer.from('installing_back'))
  && apk.includes(Buffer.from('Content-Range')),
  'C2 成品 APK DEX 含缓存查询、安装返回与断点续传实现');

/* ---------- D) 独立浏览器实测 ---------- */
const appSrc = updateJs;
const curVer = /APP_VERSION\s*=\s*'([^']+)'/.exec(appSrc)[1];
const curCode = Number(/APP_VERSION_CODE\s*=\s*(\d+)/.exec(appSrc)[1]);
const parts = curVer.split('.');
const mockVer = [parts[0], String(Number(parts[1]) + 1), '0'].join('.');
const manifestData = {
  product: '背语雁', packageName: 'com.beiyuyan.wenyan',
  version: mockVer, versionCode: curCode + 1,
  apkVersion: mockVer, apkVersionCode: curCode + 1,
  webVersion: '1.18.5', webVersionCode: 134,
  minVersionCode: 100, releaseDate: '2027-01-01',
  apkUrl: './背文雁.apk', apkUrlCdn: '',
  apkSize: apk.length,
  apkSha256: (await import('node:crypto')).createHash('sha256').update(apk).digest('hex'),
  changelog: 'v' + mockVer + ' 缓存复用验证清单'
};
const mockServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(manifestData));
});
await new Promise((r) => mockServer.listen(MANIFEST_PORT, '127.0.0.1', r));

try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* 忽略 */ }
const child = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--remote-debugging-port=' + PORT, '--remote-allow-origins=*',
  '--user-data-dir=' + PROFILE, 'about:blank'
], { detached: true, stdio: ['ignore', 'ignore', 'ignore'] });

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl); this.seq = 0; this.pending = new Map();
    this.ws.addEventListener('message', (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        if (m.error) p.reject(new Error('CDP: ' + JSON.stringify(m.error))); else p.resolve(m.result);
      }
    });
  }
  ready() { return new Promise((res, rej) => { this.ws.addEventListener('open', res, { once: true }); this.ws.addEventListener('error', rej, { once: true }); }); }
  send(method, params) { const id = ++this.seq; return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params: params || {} })); }); }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result && r.result.value;
  }
}
const clickHas = (text) => `(function(){var b=Array.from(document.querySelectorAll('button')).find(function(x){return x.textContent.indexOf(${JSON.stringify(text)})>=0;});if(b){b.click();return true;}return false;})()`;

try {
  let ready = false;
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(CDP_HTTP + '/json/version')).ok) { ready = true; break; } } catch (e) { /* 等待 */ }
    await sleep(250);
  }
  assert(ready, 'D0 独立 Chrome CDP 就绪');
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  const cdp = new CDP(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await cdp.ready();
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__UPDATE_BASE__='http://127.0.0.1:${MANIFEST_PORT}/';
window.__qaCalls=[];window.__mockHasCache=true;
window.WenyanUpdate={supported:function(){return true;},
  hasCachedApk:function(){return window.__mockHasCache;},
  downloadVerified:function(a,b,c,d){window.__qaCalls.push(['downloadVerified',a,b,c,d]);}};
window.WenyanExternal={open:function(){}};`
  });

  await cdp.send('Page.navigate', { url: FILE_URL });
  for (let i = 0; i < 40; i += 1) { await sleep(200); if (await cdp.eval(`document.querySelectorAll('.tabbar button').length`) >= 6) break; }
  await cdp.eval(`try{localStorage.setItem('byy_onboarding_v1','done');}catch(e){}; location.reload(); true`);
  await sleep(1500);
  // 关掉开屏新版本提示，进入「我的」页检查更新面板
  await cdp.eval(`(function(){var b=document.querySelector('.splashBtns .navBtn');if(b)b.click();return !!b;})()`);
  await cdp.eval(clickHas('我的'));
  await sleep(400);
  await cdp.eval(clickHas('检查更新'));
  await sleep(1300);
  let body = await cdp.eval('document.body.innerText');
  assert(body.includes('发现新版本 v' + mockVer), 'D1 检测到新版本', mockVer);
  assert(body.includes('安装包已就绪，点「打开安装界面」直接安装，无需重新下载'),
    'D2 清单检查后识别到已缓存安装包，提示无需重新下载');
  assert(body.includes('打开安装界面'), 'D3 主按钮文案切换为「打开安装界面」');

  await cdp.eval('window.__qaCalls=[]');
  assert(await cdp.eval(clickHas('打开安装界面')), 'D4 点击「打开安装界面」');
  await sleep(400);
  const calls = await cdp.eval('window.__qaCalls');
  const dv = calls.find((c) => c[0] === 'downloadVerified');
  assert(!!dv && dv[3] === manifestData.apkSha256 && dv[4] === apk.length,
    'D5 仍走 downloadVerified 并携带期望哈希与大小（由原生层命中缓存秒装）', JSON.stringify(calls));

  await cdp.eval(`window.__wenyanApkProgress(100,'installing')`);
  await sleep(250);
  body = await cdp.eval('document.body.innerText');
  assert(body.includes('若退出安装，返回后可直接重新打开，无需重新下载'),
    'D6 调起安装器时说明退出后可直接重开');

  await cdp.eval(`window.__wenyanApkProgress(100,'installing_back')`);
  await sleep(250);
  body = await cdp.eval('document.body.innerText');
  assert(body.includes('安装包已下载并校验完成，已保留在软件内')
    && body.includes('不会重新下载'),
    'D7 从安装界面返回后提示安装包已保留、不会重新下载');
  assert(body.includes('打开安装界面'), 'D8 返回后按钮仍为「打开安装界面」');

  await cdp.eval('window.__mockHasCache=false');
  await cdp.eval(clickHas('检查更新'));
  await sleep(1200);
  body = await cdp.eval('document.body.innerText');
  assert(body.includes('下载并更新') && !body.includes('安装包已就绪'),
    'D9 缓存失效时回退为「下载并更新」');
} finally {
  try { process.kill(-child.pid, 'SIGTERM'); } catch (e) { /* 已退出 */ }
  mockServer.close();
}

if (failures.length) {
  console.error('\n=== 更新缓存复用验证未通过（' + failures.length + '）===');
  failures.forEach((f) => console.error('  FAIL ' + f));
  process.exit(1);
}
console.log('\n=== 更新缓存复用验证全部通过 ===');
