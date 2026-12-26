#!/usr/bin/env node
/** v1.11 视觉核对截图：官网（软件图标）、软件「我的」跳转入口、网页版。 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const exe = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }
const DEPLOY = '/workspace/wenyan-recite/deploy';
const OUT = '/workspace';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip'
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
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  // 1. 官网首页：确认 logo / 主视觉都是软件图标，主色红色
  const site = await browser.newPage();
  await site.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await site.goto(base + '/', { waitUntil: 'networkidle2' });
  await wait(400);
  await site.screenshot({ path: path.join(OUT, '官网-软件图标.png') });
  console.log('已生成 官网-软件图标.png');
  await site.close();

  // 2. 软件「我的」页：滚到新增的官网/网页版入口
  const me = await browser.newPage();
  await me.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await me.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await me.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0, { timeout: 15000 });
  await me.evaluate(function () {
    var t = Array.from(document.querySelectorAll('.tabbar button'))
      .find((b) => /我的/.test(b.textContent));
    if (t) t.click();
  });
  await wait(450);
  await me.evaluate(function () {
    var box = document.querySelector('.siteEntryGroup');
    if (box) box.scrollIntoView({ block: 'center' });
  });
  await wait(250);
  await me.screenshot({ path: path.join(OUT, '我的-官网与网页版入口.png') });
  console.log('已生成 我的-官网与网页版入口.png');
  await me.close();

  // 3. 网页版：载入完成后的主界面
  const app = await browser.newPage();
  await app.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await app.goto(base + '/app/', { waitUntil: 'domcontentloaded' });
  await app.waitForFunction(() => document.getElementById('bootSplash') === null
    && document.querySelectorAll('.tabbar button').length > 0, { timeout: 15000 });
  await wait(350);
  await app.screenshot({ path: path.join(OUT, '网页版-载入完成.png') });
  console.log('已生成 网页版-载入完成.png');
  await app.close();
} finally {
  await browser.close();
  server.close();
}
