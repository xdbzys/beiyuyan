#!/usr/bin/env node
/**
 * v1.14.0 新增视觉核对：词库三块并列（含错词库）/ 错词库视图 /
 * 温习入口改为复习回答过的题目 / 点温习直接进入背诵页复习。
 */
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { buildIndex } from '../../src/core.js';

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

const idx = buildIndex();
const seen = new Set();
const picks = [];
for (const u of idx.allUnits) {
  if (seen.has(u.wordId)) continue;
  seen.add(u.wordId); picks.push(u);
  if (picks.length >= 3) break;
}
const stamp = Date.now();
const studyLog = picks.map((u, i) => ({
  ts: stamp - (3 - i) * 1000, date: new Date(stamp).toISOString().slice(0, 10),
  unitId: u.unitId, senseId: u.senseId, wordChar: u.word.char,
  exampleText: u.example.text, comp: u.comp, q1Ok: true, q2Ok: i !== 1, score: 1
}));
const wrongItems = picks.map((u) => ({
  key: u.unitId, wordId: u.wordId, senseId: u.senseId, exampleId: u.exampleId,
  wordChar: u.word.char, exampleText: u.example.text, wrongStep: 'Q2',
  ts: stamp, box: 1, due: stamp, wrongCount: 1
}));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium', headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

async function openWithData(viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport || { width: 390, height: 844, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(function (log, wrong) {
    if (sessionStorage.getItem('__v114_shot')) return;
    sessionStorage.setItem('__v114_shot', '1');
    localStorage.setItem('wenyan_settings', JSON.stringify({ autoNext: false, q2Mode: 'choice' }));
    localStorage.setItem('wenyan_study_log', JSON.stringify(log));
    localStorage.setItem('wenyan_wrong_items', JSON.stringify(wrong));
  }, studyLog, wrongItems);
  await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length >= 6, { timeout: 15000 });
  await sleep(260);
  return page;
}
async function clickTab(page, label) {
  await page.evaluate(function (name) {
    const t = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf(name) >= 0);
    if (t) t.click();
  }, label);
  await sleep(280);
}

try {
  /* 1. 词库三块并列 */
  const p1 = await openWithData();
  await clickTab(p1, '词库');
  await p1.screenshot({ path: '/workspace/词库-三库并列.png', fullPage: false });
  console.log('已生成 词库-三库并列.png');
  const boards = await p1.evaluate(() => Array.from(document.querySelectorAll('.libBoard')).map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
  console.log('三块诊断: ' + JSON.stringify(boards));
  await p1.close();

  /* 2. 错词库视图 */
  const p2 = await openWithData();
  await clickTab(p2, '词库');
  await p2.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.libBoard')).find((x) => /错词库/.test(x.innerText));
    if (b) b.click();
  });
  await sleep(320);
  await p2.screenshot({ path: '/workspace/错词库.png', fullPage: false });
  console.log('已生成 错词库.png');
  const wv = await p2.evaluate(() => ({
    sections: document.querySelectorAll('.wrongLibraryView .errorSection').length,
    hasDetail: /看词条/.test((document.querySelector('.wrongLibraryView') || {}).innerText || ''),
    hasAll: /全部错题专项复习/.test((document.querySelector('.wrongLibraryView') || {}).innerText || '')
  }));
  console.log('错词库诊断: ' + JSON.stringify(wv));
  await p2.close();

  /* 3. 温习入口 */
  const p3 = await openWithData();
  await clickTab(p3, '我的');
  const rg = await p3.$('.reviewGroup');
  if (rg) {
    await rg.screenshot({ path: '/workspace/温习-复习回答过的题目.png' });
    console.log('已生成 温习-复习回答过的题目.png');
  }
  const reviewText = await p3.evaluate(() => (document.querySelector('.reviewGroup') || {}).innerText.replace(/\s+/g, ' ').trim());
  console.log('温习诊断: ' + JSON.stringify(reviewText));
  await p3.close();

  /* 4. 点温习直接进入背诵页复习（不跳错词本） */
  const p4 = await openWithData();
  await clickTab(p4, '我的');
  await p4.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.reviewGroup button')).find((x) => /复习回答过的题目/.test(x.innerText));
    if (b) b.click();
  });
  await sleep(420);
  await p4.screenshot({ path: '/workspace/温习-进入背诵复习.png', fullPage: false });
  console.log('已生成 温习-进入背诵复习.png');
  const after = await p4.evaluate(() => ({
    wrongPage: !!document.querySelector('.wrongPage'),
    question: !!document.querySelector('.questionAreaWrap'),
    example: (document.querySelector('.exampleText') || {}).innerText || ''
  }));
  console.log('温习结果诊断: ' + JSON.stringify(after));
  await p4.close();
} finally {
  await browser.close();
  server.close();
}
