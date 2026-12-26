/**
 * v1.14.0 「打开不出现旧版本」专项验证：
 *  A SW 导航网络优先：服务器 HTML 更新后 reload 立刻拿到新页面（旧策略会先出缓存旧页）；
 *  B 版本闸门：服务器回源到更旧版本时不污染缓存、不把旧页交给用户；
 *  C 离线回退：断网仍能打开（缓存兜底）；
 *  D 软件版 file:// 点「立即更新」不再 document.write 热替换，而是打开下载页。
 */
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const SRC = '/workspace/wenyan-recite/deploy/app';
const TMP = '/tmp/v114-swtest';
fs.rmSync(TMP, { recursive: true, force: true });
fs.cpSync(SRC, TMP, { recursive: true });
const indexFile = path.join(TMP, 'index.html');
const original = fs.readFileSync(indexFile, 'utf8');

const MIME = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (rel === '/') rel = '/index.html';
  const f = path.join(TMP, rel);
  if (!f.startsWith(TMP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream');
  res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/';

const b = await puppeteer.launch({ executablePath: '/usr/bin/chromium', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const ck = (n, ok, x) => { results.push(ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (x ? ' [' + x + ']' : '')); };
async function ready(p) {
  await p.waitForFunction(() => document.querySelectorAll('.tabbar button').length >= 6, { timeout: 20000 });
  await sleep(200);
}

try {
  /* ---------- A/B/C 网页版 SW ---------- */
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.goto(base, { waitUntil: 'domcontentloaded' });
  await ready(p);
  // 等 SW 安装、激活并接管当前页面
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 15000 });
  ck('SW 已注册并接管页面', true);

  // 先 reload 一次，让 network-first 把当前版本写进缓存
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready(p);

  // A：改服务器 HTML（只加注释标记，app-version 保持与 SW 一致）
  fs.writeFileSync(indexFile, original.replace('</head>', '<!-- V114_SW_FRESH -->\n</head>'), 'utf8');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready(p);
  const fresh = await p.evaluate(() => document.documentElement.outerHTML.indexOf('V114_SW_FRESH') >= 0);
  ck('A 服务器换新页面后打开即新版（不再先显示缓存旧页）', fresh, '含新标记=' + fresh);

  // B：服务器回源到更旧版本（app-version 降级 + 一个旧版标记）
  const older = original
    .replace(/(<meta name="app-version" content=")[^"]+(")/, '$11.0.0$2')
    .replace('</head>', '<!-- V114_SW_OLD_VERSION -->\n</head>');
  fs.writeFileSync(indexFile, older, 'utf8');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready(p);
  const gate = await p.evaluate(() => ({
    old: document.documentElement.outerHTML.indexOf('V114_SW_OLD_VERSION') >= 0,
    fresh: document.documentElement.outerHTML.indexOf('V114_SW_FRESH') >= 0,
    tabs: document.querySelectorAll('.tabbar button').length
  }));
  ck('B 版本闸门拦住 CDN 回源旧版，不把旧页面交给用户', !gate.old && gate.tabs >= 6, '旧标记=' + gate.old + ' tabs=' + gate.tabs);

  // C：断网仍能打开（缓存兜底）。直接关闭本地服务模拟真实离线，
  // 避免 setOfflineMode 在本 Chromium 组合上的 CDP 参数兼容问题。
  fs.writeFileSync(indexFile, original, 'utf8');
  await new Promise(r => { server.closeAllConnections(); server.close(r); });
  let offlineOk = false;
  try {
    await p.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
    await ready(p);
    offlineOk = true;
  } catch (e) { offlineOk = false; }
  ck('C 断网时回退缓存，页面照常可用', offlineOk);
  await p.close();

  /* ---------- D 软件版 file:// 不再整页热更新 ---------- */
  const f = await b.newPage();
  await f.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await f.evaluateOnNewDocument(() => {
    window.__opened = [];
    window.open = function (u) { window.__opened.push(String(u)); return {}; };
    const manifest = {
      product: '背语雁', packageName: 'com.beiyuyan.wenyan',
      version: '9.9.9', versionCode: 9999, apkVersion: '9.9.9', apkVersionCode: 9999,
      apkSize: 123456, apkSha256: 'a'.repeat(64), changelog: '测试新版本',
      webVersion: '9.9.9', webVersionCode: 9999,
      webHtmlUrl: '', webUrl: '', webGzUrl: '', releaseDate: '2026-11-09'
    };
    const body = new TextEncoder().encode(JSON.stringify(manifest));
    window.fetch = function () {
      return Promise.resolve({ ok: true, status: 200, type: 'basic', arrayBuffer: () => Promise.resolve(body.buffer.slice(0)) });
    };
    // 模拟 MainActivity 注入的站点根地址，让 file:// 下也能读到清单
    window.__UPDATE_BASE__ = 'https://xdbzys.github.io/beiyuyan/';
  });
  await f.goto('file:///workspace/背语雁.html', { waitUntil: 'domcontentloaded' });
  await ready(f);
  // 等启动静默检查（2 秒）出现「发现新版本」开屏
  await sleep(2600);
  const hasSplash = await f.evaluate(() => !!document.querySelector('.splashMask'));
  ck('D 软件版模拟检测到新版本并弹开屏提示', hasSplash);
  await f.evaluate(() => {
    const btn = document.querySelector('.splashBtns .primary');
    if (btn) btn.click();
  });
  await sleep(600);
  const after = await f.evaluate(() => ({
    opened: window.__opened || [],
    tabs: document.querySelectorAll('.tabbar button').length,
    title: document.title,
    hasApp: !!document.querySelector('.app')
  }));
  ck('D 点「立即更新」改为打开官网下载页，不再整页热替换',
    after.opened.some(u => u.indexOf('xdbzys.github.io') >= 0 && u.indexOf('#download') >= 0)
    && after.tabs >= 6 && after.hasApp,
    JSON.stringify(after.opened) + ' tabs=' + after.tabs);
  await f.close();

  const pass = results.filter(Boolean).length;
  console.log('\nv1.14.0 打开旧版本修复验证: ' + pass + '/' + results.length + (pass === results.length ? ' ALL PASS' : ' 有失败'));
  if (pass !== results.length) process.exit(1);
} finally {
  fs.writeFileSync(indexFile, original, 'utf8');
  await b.close();
  if (server.listening) await new Promise(r => { server.closeAllConnections(); server.close(r); });
}
