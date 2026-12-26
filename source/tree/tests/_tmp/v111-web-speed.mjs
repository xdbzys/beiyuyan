#!/usr/bin/env node
/**
 * v1.11 网页版提速量化：模拟 200 KB/s 的慢网络，
 * 对比首次打开（必须下载 ~900 KB 单文件）与 Service Worker 缓存生效后的再次打开。
 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const exe = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }
const DEPLOY = '/workspace/wenyan-recite/deploy';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip'
};
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (rel === '/app' || rel === '/app/') rel = '/app/index.html';
  const file = path.join(DEPLOY, rel);
  if (!file.startsWith(DEPLOY) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404); res.end('404'); return;
  }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/app/';

const browser = await puppeteer.launch({
  executablePath: exe, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});
try {
  const page = await browser.newPage();
  const client = await page.createCDPSession();
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', {
    offline: false, latency: 80,
    downloadThroughput: 200 * 1024, uploadThroughput: 100 * 1024
  });

  const t0 = Date.now();
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  const first = Date.now() - t0;
  console.log('慢网首次打开网页版（需下载单文件）: ' + first + ' ms');

  // 等 SW 安装、激活并接管页面（预缓存同样受限速影响，需给足时间）
  await page.evaluate(() => navigator.serviceWorker.ready).catch(() => {});
  await page.waitForFunction(() => !!navigator.serviceWorker.controller,
    { timeout: 30000 }).catch(() => {});
  const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
  console.log('Service Worker 已接管: ' + (controlled ? '是' : '否'));

  const t1 = Date.now();
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  const second = Date.now() - t1;
  const transfer = await page.evaluate(function () {
    var n = performance.getEntriesByType('navigation')[0];
    return n ? n.transferSize : -1;
  });
  console.log('慢网再次打开网页版（SW 缓存命中）: ' + second + ' ms'
    + '  |  本次导航传输字节 ' + transfer);
  console.log('再次打开提速: ' + (first - second) + ' ms');
  console.log('结论: ' + (controlled && second < first / 2
    ? 'PASS 缓存命中后不再等待下载' : 'CHECK 结果异常，需复核'));
  await page.close();
} finally {
  await browser.close();
  server.close();
}
