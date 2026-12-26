#!/usr/bin/env node
/**
 * v1.14.0 视觉核对：彩色磁贴首屏 / 三套主题 / 答后展开词条全文 / 更多设置里的开关 / 更新日志。
 */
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

async function open(seed, viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport || { width: 390, height: 844, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(function (s) {
    localStorage.setItem('wenyan_settings', JSON.stringify(s));
  }, seed || {});
  await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0, { timeout: 15000 });
  await sleep(200);
  return page;
}

try {
  /* 1. 首屏：2 列 × 3 行彩色磁贴 + 题目和选项打开软件就能看到 */
  const P1 = await open({ autoNext: false });
  const diag = await P1.evaluate(() => {
    const qs = document.querySelector('.quickSettings');
    const tiles = qs ? Array.from(qs.querySelectorAll('.qsItem')) : [];
    const rows = Array.from(new Set(tiles.map((e) => Math.round(e.getBoundingClientRect().top)))).length;
    const cols = Array.from(new Set(tiles.map((e) => Math.round(e.getBoundingClientRect().left)))).length;
    const tab = document.querySelector('.tabbar');
    const opts = Array.from(document.querySelectorAll('.compOptions button'))
      .map((b) => Math.round(b.getBoundingClientRect().bottom));
    return {
      items: tiles.length,
      rows: rows, cols: cols,
      qsHeight: qs ? Math.round(qs.getBoundingClientRect().height) : -1,
      summaryExpanded: document.querySelector('.configSummary').getAttribute('aria-expanded'),
      tabTop: Math.round(tab.getBoundingClientRect().top),
      lastOptBottom: opts.length ? opts[opts.length - 1] : -1,
      optionCount: opts.length,
      text: qs ? qs.innerText.replace(/\s+/g, ' ').slice(0, 120) : ''
    };
  });
  await P1.screenshot({ path: '/workspace/背诵页首屏.png', fullPage: false });
  console.log('已生成 背诵页首屏.png');
  console.log('首屏诊断: ' + JSON.stringify(diag));
  await P1.close();

  /* 1b. 彩色磁贴特写（浅色 / 深色 / 护眼三套主题各一张，交付用） */
  for (const th of ['light', 'dark', 'eye']) {
    const pt = await open({ autoNext: false, theme: th }, { width: 390, height: 720, deviceScaleFactor: 2 });
    const qsEl = await pt.$('.quickSettings');
    if (qsEl) {
      await qsEl.screenshot({ path: '/workspace/彩色磁贴-' + th + '.png' });
      console.log('已生成 彩色磁贴-' + th + '.png');
    }
    await pt.close();
  }

  /* 2. 更多设置：答后展开词条全文开关收在折叠面板里 */
  const P4 = await open({ autoNext: false }, { width: 390, height: 1000, deviceScaleFactor: 2 });
  await P4.evaluate(() => {
    const t = document.querySelector('.configSummary');
    if (t) t.click();
  });
  await sleep(300);
  const panel = await P4.$('.configPanel');
  if (panel) {
    await panel.screenshot({ path: '/workspace/更多设置-答后展开开关.png' });
    console.log('已生成 更多设置-答后展开开关.png');
    const rowInPanel = await P4.evaluate(() => {
      const r = document.querySelector('.configPanel [data-setting="answerDetail"]');
      return { exists: !!r, label: r ? r.innerText.replace(/\s+/g, ' ').trim() : '' };
    });
    console.log('更多设置诊断: ' + JSON.stringify(rowInPanel));
  }
  await P4.close();

  /* 3. 答后展开词条全文：答题到 DONE 后截图 wordFullBrief */
  const P2 = await open({ autoNext: false, answerDetail: true });
  await P2.evaluate(() => {
    const b = document.querySelector('.compOptions button');
    if (b) b.click();
  });
  await sleep(200);
  await P2.evaluate(() => {
    const b = document.querySelector('.q2Block .grid2 button');
    if (b) b.click();
  });
  await sleep(320);
  await P2.evaluate(() => {
    const t = document.querySelector('.tabbar');
    if (t) t.style.display = 'none';
  });
  await sleep(140);
  const full = await P2.$('.wordFullBrief');
  if (full) {
    await full.screenshot({ path: '/workspace/答后展开词条全文.png' });
    console.log('已生成 答后展开词条全文.png');
    const info = await P2.evaluate(() => {
      const f = document.querySelector('.wordFullBrief');
      return {
        title: f.querySelector('.wfbTitle').innerText.replace(/\s+/g, ' '),
        senses: f.querySelectorAll('.senseItem').length,
        egs: f.querySelectorAll('.senseEg').length,
        exam: !!f.querySelector('.examPointBox')
      };
    });
    console.log('词条全文诊断: ' + JSON.stringify(info));
  } else {
    console.log('!! 未找到 .wordFullBrief');
  }
  await P2.close();

  /* 4. 更新日志（「我的」页） */
  const P3 = await open({ autoNext: false });
  await P3.evaluate(() => {
    const me = Array.from(document.querySelectorAll('.tabbar button')).find((b) => /我的/.test(b.innerText));
    if (me) me.click();
  });
  await sleep(420);
  await P3.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => x.innerText.trim() === '更新日志');
    if (b) b.click();
  });
  await sleep(380);
  await P3.evaluate(() => {
    const t = document.querySelector('.tabbar');
    if (t) t.style.display = 'none';
  });
  await sleep(150);
  const notes = await P3.$('.releaseNotes');
  if (notes) {
    await notes.screenshot({ path: '/workspace/我的-更新日志-v114.png' });
    console.log('已生成 我的-更新日志-v114.png');
  }
  await P3.close();
} finally {
  await browser.close();
  server.close();
}
