#!/usr/bin/env node
/**
 * v1.13.2 诊断：外置开关改为背群英式彩色磁贴网格后的
 *  1) 四种手机视口首屏几何（题目与四个选项是否仍可见）
 *  2) 磁贴网格为 2 列 × 3 行、整块按钮、彩色计算样式
 *  3) 浅色 / 深色 / 护眼三套主题下磁贴文字与底色是否可读
 *  4) 视觉截图（交付用）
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

function diag() {
  function rect(sel) {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), width: Math.round(r.width) };
  }
  const qs = document.querySelector('.quickSettings');
  const tiles = qs ? Array.from(qs.querySelectorAll('.qsItem')) : [];
  const tops = Array.from(new Set(tiles.map(function (e) { return Math.round(e.getBoundingClientRect().top); })));
  const lefts = Array.from(new Set(tiles.map(function (e) { return Math.round(e.getBoundingClientRect().left); })));
  const opts = Array.from(document.querySelectorAll('.compOptions button'))
    .map(function (b) { const r = b.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; });
  const one = tiles[0];
  const onTile = qs ? qs.querySelector('.qsTile.on') : null;
  const offTile = qs ? qs.querySelector('.qsTile.off') : null;
  function style(el) {
    if (!el) return null;
    const c = getComputedStyle(el);
    return { color: c.color, bg: c.backgroundColor, border: c.borderColor, radius: c.borderRadius };
  }
  return {
    viewport: { w: window.innerWidth, h: window.innerHeight },
    theme: document.documentElement.getAttribute('data-theme') || 'light',
    quickSettings: rect('.quickSettings'),
    qsCount: tiles.length,
    qsRows: tops.length,
    qsCols: lefts.length,
    qsTileTag: one ? one.tagName : '',
    qsIsButton: one ? one.tagName === 'BUTTON' : false,
    labels: tiles.map(function (e) { const l = e.querySelector('.qsLabel'); return l ? l.innerText.trim() : ''; }),
    states: tiles.map(function (e) { const s = e.querySelector('.qsState'); return s ? s.innerText.trim() : ''; }),
    tones: tiles.map(function (e) { return e.getAttribute('data-tone'); }),
    onClass: onTile ? onTile.getAttribute('data-setting') : '',
    onStyle: style(onTile),
    offClass: offTile ? offTile.getAttribute('data-setting') : '',
    offStyle: style(offTile),
    tabbar: rect('.tabbar'),
    question: rect('.questionAreaWrap'),
    lastOption: opts.length ? opts[opts.length - 1] : null,
    optionCount: opts.length,
    answerDetailInQuick: !!document.querySelector('.quickSettings [data-setting="answerDetail"]'),
    volumeLabel: (function () {
      const e = document.querySelector('.qsItem[data-setting="volumeKeyControl"] .qsLabel');
      return e ? e.innerText.trim() : '';
    })()
  };
}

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
    const d = await page.evaluate(diag);
    const bottomLimit = d.tabbar ? d.tabbar.top : d.viewport.h;
    const okQuestion = d.question && d.question.top < bottomLimit;
    const okOptions = d.lastOption && d.lastOption.bottom <= bottomLimit && d.optionCount >= 2;
    console.log('\n===== ' + sz.tag + ' =====');
    console.log('磁贴: ' + d.qsCount + ' 块 / ' + d.qsRows + ' 行 × ' + d.qsCols + ' 列 / 整块按钮=' + d.qsIsButton + ' / 主题=' + d.theme);
    console.log('标签: ' + d.labels.join(' | '));
    console.log('状态: ' + d.states.join(' | '));
    console.log('配色: ' + d.tones.join(','));
    console.log('开态样式(' + d.onClass + '): ' + JSON.stringify(d.onStyle));
    console.log('关态样式(' + d.offClass + '): ' + JSON.stringify(d.offStyle));
    console.log('开关区: ' + JSON.stringify(d.quickSettings));
    console.log('可见底线(底栏顶): ' + bottomLimit + ' | 题目top=' + (d.question ? d.question.top : 'NA')
      + ' 末选项bottom=' + (d.lastOption ? d.lastOption.bottom : 'NA') + ' 选项数=' + d.optionCount);
    console.log('首屏可见：题目 ' + (okQuestion ? 'YES' : 'NO') + ' / 四个选项不被遮挡 ' + (okOptions ? 'YES' : 'NO'));
    console.log('答后展开不在常显区=' + (!d.answerDetailInQuick) + ' / 音量键标签=' + d.volumeLabel);
    const shot = '/workspace/背诵页首屏-' + sz.tag + '.png';
    await page.screenshot({ path: shot, fullPage: false });
    await page.close();
  }

  /* 三套主题各截一张，核对彩色磁贴在深色 / 护眼下不刺眼、文字可读 */
  console.log('\n===== 三套主题截图 & 可读性 =====');
  for (const th of ['light', 'dark', 'eye']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    await page.evaluateOnNewDocument(function (t) {
      localStorage.setItem('wenyan_settings', JSON.stringify({ autoNext: false, q2Mode: 'choice', theme: t }));
    }, th);
    await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0, { timeout: 15000 });
    await sleep(260);
    const d = await page.evaluate(diag);
    console.log('[' + th + '] data-theme=' + d.theme + ' 开态=' + JSON.stringify(d.onStyle) + ' 关态=' + JSON.stringify(d.offStyle));
    await page.screenshot({ path: '/workspace/磁贴主题-' + th + '.png', fullPage: false });
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
