#!/usr/bin/env node
/**
 * v1.7 回归：切 Tab 不换题 / 手动标记掌握 / 同义多句 / 两大板块 / 关联词。
 *
 * 全部按行为断言，不依赖像素：
 *   1) 切到词库再切回背诵页，题面与进度完全不变（常驻挂载，不重新抽题）；
 *   2) 解析区有「标记已掌握」，点击后写入 mastered，再点可取消；
 *   3) 「同义多句」开启后一轮的词数变少、题数变多（同一义项多句连着出）；
 *   4) 词库页只有实词 / 虚词两个板块，不再按词性分组；
 *   5) 词条详情展示关联词（易混 / 近义 / 反义）。
 *
 * 用法：node tests/v17-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium，无法运行 UI 回归'); process.exit(2); }

const FILE = '/workspace/背语雁.html';
const results = [];
function check(name, ok, extra) {
  results.push({ name, ok: !!ok, extra: extra == null ? '' : String(extra) });
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  [' + extra + ']' : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: exe,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  await page.evaluateOnNewDocument(() => {
    localStorage.clear();
    localStorage.setItem('wenyan_settings', JSON.stringify({ autoNext: false, queueOrder: 'word', exampleScope: 'in', theme: 'light' }));
  });
  await page.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
  await page.goto('file://' + FILE, { waitUntil: 'load' });
  await page.waitForSelector('.learnPage .exampleText', { timeout: 20000 });
  await sleep(500);

  /* ---- 1. 切 Tab 不换题 ---- */
  const before = await page.evaluate(() => ({
    text: document.querySelector('.exampleText') ? document.querySelector('.exampleText').innerText : '',
    nums: document.querySelector('.mpNums') ? document.querySelector('.mpNums').innerText : '',
    char: document.querySelector('.qChar') ? document.querySelector('.qChar').innerText : ''
  }));
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf('词库') >= 0);
    if (b) b.click();
  });
  await sleep(700);
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf('背诵') >= 0);
    if (b) b.click();
  });
  await sleep(700);
  const after = await page.evaluate(() => ({
    text: document.querySelector('.exampleText') ? document.querySelector('.exampleText').innerText : '',
    nums: document.querySelector('.mpNums') ? document.querySelector('.mpNums').innerText : '',
    char: document.querySelector('.qChar') ? document.querySelector('.qChar').innerText : ''
  }));
  check('切 Tab 回来题面不变', before.text === after.text && before.text.length > 0, before.text.slice(0, 18) + ' → ' + after.text.slice(0, 18));
  check('切 Tab 回来进度不变', before.nums === after.nums, before.nums + ' → ' + after.nums);

  /* ---- 2. 手动标记掌握 ---- */
  await page.evaluate(() => { const b = document.querySelector('.compOptions button'); if (b) b.click(); });
  await sleep(150);
  await page.evaluate(() => { const b = document.querySelector('.options.grid2 button'); if (b) b.click(); });
  await sleep(400);
  const hasMasterBtn = await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.answerActions button')).find((x) => x.innerText.indexOf('标记已掌握') >= 0);
    return !!b;
  });
  check('解析区有「标记已掌握」', hasMasterBtn);
  if (hasMasterBtn) {
    await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll('.answerActions button')).find((x) => x.innerText.indexOf('标记已掌握') >= 0);
      if (b) b.click();
    });
    await sleep(400);
    const mastered = await page.evaluate(() => {
      const raw = localStorage.getItem('wenyan_mastered');
      return raw ? Object.keys(JSON.parse(raw)).length : 0;
    });
    const label = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll('.answerActions button')).find((x) => x.innerText.indexOf('已掌握') >= 0);
      return b ? b.innerText : '';
    });
    check('点击后写入掌握并切换文案', mastered > 0 && /已掌握/.test(label), 'mastered=' + mastered + ' 文案=' + label);
    await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll('.answerActions button')).find((x) => x.innerText.indexOf('已掌握') >= 0);
      if (b) b.click();
    });
    await sleep(300);
    const cancelled = await page.evaluate(() => {
      const raw = localStorage.getItem('wenyan_mastered');
      return raw ? Object.keys(JSON.parse(raw)).length : 0;
    });
    check('再点一次可取消掌握', cancelled === 0, 'mastered=' + cancelled);
  }

  /* ---- 3. 同义多句（开关 + 持久化；间距在 core-logic 里按纯函数验证） ---- */
  await page.evaluate(() => { const b = document.querySelector('.configSummary'); if (b) b.click(); });
  await sleep(300);
  const hasMulti = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.configPanel .segmented button')).some((b) => b.innerText.indexOf('同义多句') >= 0);
  });
  check('背诵页有「同义多句」开关', hasMulti);
  if (hasMulti) {
    await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll('.configPanel .segmented button')).find((x) => x.innerText.indexOf('同义多句') >= 0);
      if (b) b.click();
    });
    await sleep(800);
    const multiState = await page.evaluate(() => ({
      setting: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').sameSenseMultiExample,
      hasQuestion: !!document.querySelector('.compOptions button'),
      summary: document.querySelector('.configSummary') ? document.querySelector('.configSummary').innerText : ''
    }));
    check('同义多句设置已持久化', multiState.setting === true, JSON.stringify(multiState.setting));
    check('开启后仍能正常出题', multiState.hasQuestion === true);
    check('摘要行显示「同义多句」', /同义多句/.test(multiState.summary), multiState.summary.replace(/\s+/g, ' '));
  }

  /* ---- 4. 词库两大板块 ---- */
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf('词库') >= 0);
    if (b) b.click();
  });
  await sleep(700);
  const lib = await page.evaluate(() => ({
    boards: Array.from(document.querySelectorAll('.libBoards .libBoard')).map((b) => b.innerText.replace(/\s+/g, ' ').trim()),
    groupTitles: Array.from(document.querySelectorAll('.posGroup .sectionTitle')).length,
    cards: document.querySelectorAll('.wordCardItem').length
  }));
  check('词库页恰有实词 / 虚词 / 错词三个板块', lib.boards.length === 3 && /错词(本|库)/.test(lib.boards.join(' ')), lib.boards.join(' | '));
  check('不再按词性分组显示', lib.groupTitles === 0, '分组标题=' + lib.groupTitles);
  check('实词板块列出词条', lib.cards > 100, '词条卡=' + lib.cards);

  /* ---- 5. 词条详情关联词 ---- */
  await page.evaluate(() => { const c = document.querySelector('.wordCardItem'); if (c) c.click(); });
  await sleep(600);
  const detail = await page.evaluate(() => ({
    hasRelated: !!document.querySelector('.detailRelated'),
    relatedText: document.querySelector('.detailRelated') ? document.querySelector('.detailRelated').innerText.slice(0, 60) : '',
    egCount: document.querySelectorAll('.senseEg').length,
    hasExamPoint: !!document.querySelector('.examPointBox'),
    masterBtns: document.querySelectorAll('.senseItem .masterBtn').length
  }));
  check('词条详情有关联词', detail.hasRelated, detail.relatedText);
  check('词条详情有考点说明', detail.hasExamPoint);
  check('每个意思都有手动掌握按钮', detail.masterBtns >= 2, '按钮=' + detail.masterBtns);
  check('词条详情列出多条例句', detail.egCount >= 2, '例句卡=' + detail.egCount);

  /* ---- 6. 我的页不再按义项统计 ---- */
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf('我的') >= 0);
    if (b) b.click();
  });
  await sleep(700);
  const meText = await page.evaluate(() => (document.querySelector('.mePage') ? document.querySelector('.mePage').innerText : ''));
  check('我的页按实词/虚词统计', /实词掌握/.test(meText) && /虚词掌握/.test(meText), '');
  check('我的页不再出现「义项掌握度」', !/义项掌握度/.test(meText), '');

  check('全程无 JS 报错', errors.length === 0, errors.slice(0, 2).join(' || '));

  const failed = results.filter((r) => !r.ok);
  console.log('\n共 ' + results.length + ' 项，失败 ' + failed.length + ' 项');
  console.log('V17_PASS: ' + (failed.length ? 'NO' : 'YES'));
  if (failed.length) process.exitCode = 1;
} finally {
  await browser.close();
}
