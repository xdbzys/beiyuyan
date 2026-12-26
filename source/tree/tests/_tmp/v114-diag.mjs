/**
 * v1.14.0 功能诊断（单文件版走 http）：
 *  A 词库三块并列 + 错词库视图；B 温习复习回答过的题目；
 *  C 数据保护三层：影子备份自愈 / 全量快照自愈 / IndexedDB 镜像自愈。
 */
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { buildIndex } from '../../src/core.js';

const DEPLOY = '/workspace/wenyan-recite/deploy';
const MIME = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (rel === '/') rel = '/index.html';
  const f = path.join(DEPLOY, rel);
  if (!f.startsWith(DEPLOY) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream');
  res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
const pageUrl = base + '/背语雁.html';

const idx = buildIndex();
const picks = idx.allUnits.slice(0, 3);
const stamp = Date.now();
const studyLog = picks.map((u, i) => ({
  ts: stamp - (3 - i) * 1000, date: new Date(stamp).toISOString().slice(0, 10),
  unitId: u.unitId, senseId: u.senseId, wordChar: u.word.char,
  exampleText: u.example.text, comp: u.comp, q1Ok: true, q2Ok: i !== 1, score: 1
}));
const wrongItems = picks.slice(0, 2).map((u) => ({
  key: u.unitId, wordId: u.wordId, senseId: u.senseId, exampleId: u.exampleId,
  wordChar: u.word.char, exampleText: u.example.text, wrongStep: 'Q2',
  ts: stamp, box: 1, due: stamp, wrongCount: 1
}));
const seed = { wenyan_study_log: studyLog, wenyan_study_words_log: [], wenyan_wrong_items: wrongItems };

const b = await puppeteer.launch({ executablePath: '/usr/bin/chromium', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const ck = (n, ok, x) => { results.push(ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (x ? ' [' + x + ']' : '')); };

async function ready(p) {
  await p.waitForFunction(() => document.querySelectorAll('.tabbar button').length >= 6, { timeout: 20000 });
  await sleep(250);
}
async function gotoLibrary(p) {
  await p.evaluate(() => {
    const t = Array.from(document.querySelectorAll('.tabbar button')).find(x => /词库/.test(x.textContent));
    if (t) t.click();
  });
  await sleep(250);
}
async function gotoMe(p) {
  await p.evaluate(() => {
    const t = Array.from(document.querySelectorAll('.tabbar button')).find(x => /我的/.test(x.textContent));
    if (t) t.click();
  });
  await sleep(250);
}

try {
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((s) => {
    if (sessionStorage.getItem('__v114_seeded')) return;
    sessionStorage.setItem('__v114_seeded', '1');
    Object.keys(s).forEach(k => localStorage.setItem(k, JSON.stringify(s[k])));
  }, seed);
  await p.goto(pageUrl, { waitUntil: 'domcontentloaded' });
  await ready(p);

  /* ---- A 词库三块 + 错词库视图 ---- */
  await gotoLibrary(p);
  const boards = await p.evaluate(() => {
    const els = Array.from(document.querySelectorAll('.libBoards .libBoard'));
    return { n: els.length, text: els.map(e => e.innerText.replace(/\s+/g, ' ').trim()) };
  });
  ck('词库页 3 块并列（实词库 / 虚词库 / 错词库）', boards.n === 3 && /错词库/.test(boards.text.join(' ')), boards.text.join(' | '));
  ck('错词库显示已收录错题数', /2/.test(boards.text[2] || ''), boards.text[2]);

  await p.evaluate(() => {
    const t = Array.from(document.querySelectorAll('.libBoard')).find(x => /错词库/.test(x.innerText));
    if (t) t.click();
  });
  await sleep(250);
  const wrongView = await p.evaluate(() => {
    const v = document.querySelector('.wrongLibraryView');
    return {
      exists: !!v,
      actions: v ? v.querySelector('.errorActions') ? v.querySelector('.errorActions').innerText.replace(/\s+/g, ' ') : '' : '',
      sections: v ? v.querySelectorAll('.errorSection').length : -1,
      hasDetail: v ? /看词条/.test(v.innerText) : false,
      hasReviewWord: v ? /复习这个词/.test(v.innerText) : false,
      posHidden: !document.querySelector('.posFilterBar')
    };
  });
  ck('点击错词库进入错词库视图', wrongView.exists, 'sections=' + wrongView.sections);
  ck('错词库按词归拢并可看词条 / 复习这个词', wrongView.sections > 0 && wrongView.hasDetail && wrongView.hasReviewWord);
  ck('错词库提供全部专项复习与清空', /全部错题专项复习/.test(wrongView.actions) && /清空/.test(wrongView.actions));
  ck('错词库隐藏不适用的词性筛选', wrongView.posHidden);

  /* ---- B 温习改为复习回答过的题目 ---- */
  await gotoMe(p);
  const reviewBtn = await p.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.reviewGroup button')).find(x => /复习回答过的题目/.test(x.innerText));
    return b ? b.innerText.replace(/\s+/g, ' ').trim() : '';
  });
  ck('温习按钮改为「复习回答过的题目」且显示题数', /复习回答过的题目/.test(reviewBtn) && /3 题/.test(reviewBtn), reviewBtn);

  await p.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.reviewGroup button')).find(x => /复习回答过的题目/.test(x.innerText));
    if (b) b.click();
  });
  await sleep(350);
  const afterReview = await p.evaluate(() => {
    const ex = document.querySelector('.exampleText');
    return {
      wrongPage: !!document.querySelector('.wrongPage'),
      hiddenPane: !!document.querySelector('.pagePaneHidden'),
      hasQuestion: !!document.querySelector('.questionAreaWrap'),
      example: ex ? ex.innerText.replace(/\s+/g, '') : '',
      activeTab: (() => { const a = document.querySelector('.tabbar button.active, .tabbar button.on'); return a ? a.innerText.trim() : ''; })()
    };
  });
  const wanted = picks.map(u => u.example.text.replace(/\s+/g, ''));
  ck('点温习不再跳错词本，而是进入背诵页出题', !afterReview.wrongPage && !afterReview.hiddenPane && afterReview.hasQuestion,
    'wrongPage=' + afterReview.wrongPage + ' hidden=' + afterReview.hiddenPane + ' question=' + afterReview.hasQuestion);
  ck('复习题目来自回答过的题目（原句原义）', wanted.some(t => afterReview.example.indexOf(t.slice(0, 6)) >= 0), afterReview.example.slice(0, 30));

  /* ---- C 数据保护三层自愈 ---- */
  // 先等防抖快照落盘（localStorage 双写 + IndexedDB 镜像）
  await sleep(1800);
  const before = await p.evaluate(() => ({
    snap: !!localStorage.getItem('wenyan_auto_snapshot'),
    log: JSON.parse(localStorage.getItem('wenyan_study_log') || '[]').length,
    bak: !!localStorage.getItem('wenyan_study_log__bak')
  }));
  ck('自动快照与影子备份已生成', before.snap && before.bak && before.log >= 3, JSON.stringify(before));

  // C1 主 key 损坏 → 影子备份自愈
  await p.evaluate(() => { localStorage.setItem('wenyan_study_log', '{broken'); });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready(p);
  const c1 = await p.evaluate(() => {
    let n = -1; try { n = JSON.parse(localStorage.getItem('wenyan_study_log') || '[]').length; } catch (e) { }
    return n;
  });
  ck('L1 主 key 损坏自动从影子备份恢复并回写', c1 >= 3, '恢复条数=' + c1);

  // C2 业务 key 全删（保留快照）→ 快照自愈
  await p.evaluate(() => {
    const keys = Object.keys(localStorage).filter(k => k.indexOf('wenyan_') === 0 && k !== 'wenyan_auto_snapshot' && k !== 'wenyan_auto_snapshot__bak');
    keys.forEach(k => localStorage.removeItem(k));
  });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready(p);
  const c2 = await p.evaluate(() => {
    let n = -1; try { n = JSON.parse(localStorage.getItem('wenyan_study_log') || '[]').length; } catch (e) { }
    return n;
  });
  ck('L2 业务数据全空自动从全量快照恢复', c2 >= 3, '恢复条数=' + c2);

  // C3 连快照一起清 → IndexedDB 镜像自愈
  await p.evaluate(() => {
    Object.keys(localStorage).filter(k => k.indexOf('wenyan_') === 0).forEach(k => localStorage.removeItem(k));
  });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready(p);
  await sleep(300);
  const c3 = await p.evaluate(() => {
    let n = -1; try { n = JSON.parse(localStorage.getItem('wenyan_study_log') || '[]').length; } catch (e) { }
    return n;
  });
  ck('L3 localStorage 全清自动从 IndexedDB 镜像恢复', c3 >= 3, '恢复条数=' + c3);

  // 重置会连备份一起清，避免旧数据「复活」。
  // 注意：重置后 React 会用默认值重新持久化，所以主 key 会重新出现（内容为空），
  // 断言应看「数据内容为空」而不是「key 不存在」。
  await gotoMe(p);
  await p.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find(x => /清空全部本地数据/.test(x.innerText));
    if (b) b.click();
  });
  await sleep(220);
  await p.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find(x => /^确认$/.test(x.innerText.trim()));
    if (b) b.click();
  });
  await sleep(500);
  const resetState = await p.evaluate(() => {
    const len = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.length : -1; } catch (e) { return -1; } };
    return { log: len('wenyan_study_log'), wrong: len('wenyan_wrong_items') };
  });
  ck('重置后学习记录与错词本为空', resetState.log === 0 && resetState.wrong === 0, JSON.stringify(resetState));

  // 关键：等防抖快照重写后再 reload，确认外部备份（IndexedDB / 文件）已清，
  // 旧数据不会被自愈逻辑带回来。
  await sleep(1600);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready(p);
  const afterReload = await p.evaluate(() => {
    const len = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.length : -1; } catch (e) { return -1; } };
    return { log: len('wenyan_study_log'), wrong: len('wenyan_wrong_items') };
  });
  ck('重置后重新打开不会从备份复活旧数据', afterReload.log === 0 && afterReload.wrong === 0, JSON.stringify(afterReload));

  await p.close();
  const pass = results.filter(Boolean).length;
  console.log('\nv1.14.0 功能诊断: ' + pass + '/' + results.length + (pass === results.length ? ' ALL PASS' : ' 有失败'));
  if (pass !== results.length) process.exit(1);
} finally {
  await b.close();
  server.close();
}
