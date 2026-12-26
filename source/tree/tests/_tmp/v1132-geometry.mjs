#!/usr/bin/env node
/** 量 360×780 首屏各区块几何 + 关键 margin/padding，找可压缩空间。 */
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const DEPLOY = '/workspace/wenyan-recite/deploy';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.join(DEPLOY, rel);
  if (!file.startsWith(DEPLOY) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(function () { localStorage.setItem('wenyan_settings', JSON.stringify({ autoNext: false, q2Mode: 'choice' })); });
  await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0, { timeout: 15000 });
  await sleep(220);
  const d = await page.evaluate(function () {
    function info(sel) {
      const e = document.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect(); const c = getComputedStyle(e);
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height),
        mt: c.marginTop, mb: c.marginBottom, pt: c.paddingTop, pb: c.paddingBottom, gap: c.rowGap };
    }
    const sels = ['.learnPage', '.learnTop', '.learnTop > .segmented', '.learnTop .filterPair', '.learnTop select',
      '.learnPage > .segmented', '.quickSettings', '.qsGrid', '.qsTile', '.configSummary', '.masterProgress',
      '.card', '.exampleCard', '.exampleText', '.questionAreaWrap', '.options.compOptions',
      '.options.compOptions button', '.tabbar'];
    const out = {};
    sels.forEach(function (s) { out[s] = info(s); });
    // 逐个列出 .learnPage 直接子元素的几何，找出所有占高块
    const lp = document.querySelector('.learnPage');
    out._children = lp ? Array.from(lp.children).map(function (e, i) {
      const r = e.getBoundingClientRect(); const c = getComputedStyle(e);
      return { i: i, cls: e.className, top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), mb: c.marginBottom };
    }) : [];
    return out;
  });
  console.log(JSON.stringify(d, null, 2));
  await page.close();
} finally { await browser.close(); server.close(); }
