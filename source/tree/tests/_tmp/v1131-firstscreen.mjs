#!/usr/bin/env node
/**
 * v1.13.1 视觉核对：手机首屏能否直接看到题目与选项。
 * 用真实手机视口（不隐藏底栏、不滚动）截整屏，并量出各区块的几何位置。
 */
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DEPLOY = '/workspace/wenyan-recite/deploy';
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

const SIZES = [
  { w: 360, h: 780, tag: '360x780' },
  { w: 390, h: 844, tag: '390x844' },
  { w: 412, h: 915, tag: '412x915' },
  { w: 430, h: 932, tag: '430x932' }
];
try {
  for (const sz of SIZES) {
    const page = await browser.newPage();
    await page.setViewport({ width: sz.w, height: sz.h, deviceScaleFactor: 2 });
    await page.evaluateOnNewDocument(function () {
      localStorage.setItem('wenyan_settings', JSON.stringify({ autoNext: false, q2Mode: 'choice' }));
    });
    await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0, { timeout: 15000 });
    await sleep(220);

    const d = await page.evaluate(function () {
      function rect(sel) {
        const e = document.querySelector(sel);
        if (!e) return null;
        const r = e.getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), width: Math.round(r.width) };
      }
      const opts = Array.from(document.querySelectorAll('.compOptions button'))
        .map(function (b) { const r = b.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; });
      const qs = document.querySelector('.quickSettings');
      const rows = qs ? Array.from(new Set(Array.from(qs.querySelectorAll('.qsItem'))
        .map(function (e) { return Math.round(e.getBoundingClientRect().top); }))).length : -1;
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight },
        scrollY: window.scrollY,
        quickSettings: rect('.quickSettings'),
        qsRows: rows,
        tabbar: rect('.tabbar'),
        qsItems: qs ? qs.querySelectorAll('.qsItem').length : -1,
        qsLabels: qs ? Array.from(qs.querySelectorAll('.qsLabel')).map(function (x) { return x.innerText.trim(); }) : [],
        configSummary: rect('.configSummary'),
        card: rect('.card'),
        question: rect('.questionAreaWrap'),
        firstOption: opts.length ? opts[0] : null,
        lastOption: opts.length ? opts[opts.length - 1] : null,
        optionCount: opts.length,
        answerDetailInQuick: !!document.querySelector('.quickSettings [data-setting="answerDetail"]'),
        volumeLabel: (function () {
          const e = document.querySelector('.qsItem[data-setting="volumeKeyControl"] .qsLabel');
          return e ? e.innerText.trim() : '';
        })()
      };
    });
    const bottomLimit = d.tabbar ? d.tabbar.top : d.viewport.h;
    const okQuestion = d.question && d.question.top < bottomLimit;
    const okOptions = d.lastOption && d.lastOption.bottom <= bottomLimit && d.optionCount >= 2;
    console.log('\n===== ' + sz.tag + ' =====');
    console.log(JSON.stringify(d, null, 2));
    console.log('开关区行数: ' + d.qsRows + ' | 可见底线(底栏顶): ' + bottomLimit);
    console.log('首屏可见：题目 ' + (okQuestion ? 'YES' : 'NO') + ' / 四个选项不被遮挡 ' + (okOptions ? 'YES' : 'NO'));

    const shot = '/workspace/背诵页首屏-' + sz.tag + '.png';
    await page.screenshot({ path: shot, fullPage: false });
    console.log('已生成 ' + shot);

    // 首屏截图拍完后再展开「更多设置」，验证答后展开词条全文开关收在折叠面板里
    const panelState = await page.evaluate(function () {
      const t = document.querySelector('.configSummary');
      if (t) t.click();
      return new Promise(function (r) {
        setTimeout(function () {
          const row = document.querySelector('.configPanel [data-setting="answerDetail"]');
          r({ inPanel: !!row, label: row ? row.innerText.replace(/\s+/g, ' ').trim() : '' });
        }, 220);
      });
    });
    console.log('答后展开收进更多设置: inPanel=' + panelState.inPanel
      + ' / 常显区不含=' + (!d.answerDetailInQuick) + ' / 音量键标签=' + d.volumeLabel
      + (panelState.inPanel ? ' / 面板行="' + panelState.label + '"' : ''));
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
