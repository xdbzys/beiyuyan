#!/usr/bin/env node
/** v1.12 视觉核对：滚轮设置行 / 更换音效面板 / 「我的」更新日志。 */
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/workspace/wenyan-recite';
const DEPLOY = path.join(ROOT, 'deploy');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json'
};
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.join(DEPLOY, rel);
  if (!file.startsWith(DEPLOY) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('404'); return;
  }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium', headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 430, height: 2100, deviceScaleFactor: 1.5 });
  await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0, { timeout: 15000 });

  await page.evaluate(() => document.querySelector('.configSummary').click());
  await sleep(420);
  const wheelDiag = await page.evaluate(() => {
    const row = document.querySelector('.gapWheelRow');
    const lab = row ? row.querySelector('.wheelRowLabel') : null;
    if (!lab) return { found: false, rowText: row ? row.innerText : '' };
    const cs = getComputedStyle(lab);
    const r = lab.getBoundingClientRect();
    return {
      found: true, text: lab.innerText, display: cs.display, color: cs.color,
      width: Math.round(r.width), height: Math.round(r.height),
      rowText: row.innerText.replace(/\s+/g, ' ').slice(0, 70)
    };
  });
  console.log('滚轮行诊断: ' + JSON.stringify(wheelDiag));
  const panel = await page.$('.configPanel');
  await panel.screenshot({ path: '/workspace/间隔滚轮与音效开关.png' });
  console.log('已生成 间隔滚轮与音效开关.png');

  await page.evaluate(() => {
    const row = Array.from(document.querySelectorAll('.configPanel .settingsSwitchRow'))
      .find((r) => /答题音效/.test(r.innerText));
    const b = Array.from(row.querySelectorAll('button')).find((x) => x.innerText.trim() === '更换');
    if (b) b.click();
  });
  await sleep(380);
  // 仅截图时放宽弹层高度上限，让 5 套音效完整入镜（产品里仍是可滚动弹层）。
  await page.evaluate(() => {
    const p = document.querySelector('.soundPicker');
    if (p) { p.style.maxHeight = '1400px'; p.style.overflowY = 'visible'; }
  });
  await sleep(220);
  const picker = await page.$('.soundPicker');
  await picker.screenshot({ path: '/workspace/更换答题音效面板.png' });
  console.log('已生成 更换答题音效面板.png');

  await page.evaluate(() => {
    const close = document.querySelector('.soundPicker .sheetHead .navBtn');
    if (close) close.click();
    const me = Array.from(document.querySelectorAll('.tabbar button')).find((b) => /我的/.test(b.innerText));
    if (me) me.click();
  });
  await sleep(420);
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => x.innerText.trim() === '更新日志');
    if (b) b.click();
  });
  await sleep(380);
  await page.evaluate(() => {
    const t = document.querySelector('.tabbar');
    if (t) t.style.display = 'none';
  });
  await sleep(150);
  const notes = await page.$('.releaseNotes');
  await notes.screenshot({ path: '/workspace/我的-更新日志.png' });
  console.log('已生成 我的-更新日志.png');
  await page.close();
} finally {
  await browser.close();
  server.close();
}
