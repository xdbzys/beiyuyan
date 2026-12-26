#!/usr/bin/env node
/**
 * v1.8 回归：闪卡两种显示 / 闪卡不显示语境设置 / 艾宾浩斯开关 / 关联词无死链。
 *
 *  1) 闪卡切「只显示例句」后，页面上不出现任何释义（gloss / 译文 / 全部义译）；
 *  2) 闪卡模式下的设置面板只留「例句范围」，出题顺序 / 难度 / 作答形式 / 艾宾浩斯都不出现；
 *  3) 打开艾宾浩斯后摘要行出现「艾宾浩斯」，面板给出到期句数，仍能正常出题；
 *  4) 关联词芯片点击能直接进词条（词库里的字才展示，不会点出「还没收录」）。
 *
 * 用法：node tests/v18-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }

const FILE = '/workspace/背文雁.html';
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
  await sleep(400);

  /* ---- 1. 闪卡：只显示例句 ---- */
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.learnPage .segmented button')).find((x) => x.innerText.indexOf('闪卡') >= 0);
    if (b) b.click();
  });
  await sleep(500);
  const flashOn = await page.evaluate(() => !!document.querySelector('.flashWrap'));
  check('进入闪卡模式', flashOn);

  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.flashWrap > .segmented button')).find((x) => x.innerText.indexOf('只显示例句') >= 0);
    if (b) b.click();
  });
  await sleep(400);
  const egOnly = await page.evaluate(() => ({
    hasEgOnly: !!document.querySelector('.flashEgOnly'),
    items: document.querySelectorAll('.egOnlyItem').length,
    hasSenseSummary: !!document.querySelector('.senseSummary'),
    hasGloss: document.querySelectorAll('.flashGloss').length,
    hasTranslation: document.querySelectorAll('.flashEgTr').length,
    text: document.querySelector('.flashEgOnly') ? document.querySelector('.flashEgOnly').innerText.slice(0, 80) : ''
  }));
  check('「只显示例句」渲染例句', egOnly.hasEgOnly && egOnly.items >= 2, '例句=' + egOnly.items);
  check('只显示例句时不出现义项总览', !egOnly.hasSenseSummary);
  check('只显示例句时不出现 gloss', egOnly.hasGloss === 0);
  check('只显示例句时不出现译文', egOnly.hasTranslation === 0);

  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.flashWrap > .segmented button')).find((x) => x.innerText.indexOf('义译 + 例句') >= 0);
    if (b) b.click();
  });
  await sleep(400);
  const allMode = await page.evaluate(() => ({
    hasReveal: !!document.querySelector('.flashReveal'),
    hasEgOnly: !!document.querySelector('.flashEgOnly')
  }));
  check('切回「义译 + 例句」恢复看义译入口', allMode.hasReveal && !allMode.hasEgOnly);
  check('显示偏好已持久化', await page.evaluate(() => JSON.parse(localStorage.getItem('wenyan_settings') || '{}').flashDisplay === 'all'));

  /* ---- 2. 闪卡不出现语境设置 ---- */
  await page.evaluate(() => { const b = document.querySelector('.configSummary'); if (b) b.click(); });
  await sleep(350);
  const flashPanel = await page.evaluate(() => {
    const p = document.querySelector('.configPanel');
    return {
      text: p ? p.innerText.replace(/\s+/g, ' ') : '',
      rows: p ? p.querySelectorAll('.configRow').length : -1,
      switches: p ? p.querySelectorAll('.settingsSwitchRow').length : -1,
      segLabels: p ? Array.from(p.querySelectorAll('.segmented button')).map((b) => b.innerText.trim()) : []
    };
  });
  check('闪卡面板保留例句范围', /例句范围/.test(flashPanel.text), flashPanel.text.slice(0, 40));
  check('闪卡面板只剩一组选项（例句范围）', flashPanel.rows === 1, '行数=' + flashPanel.rows);
  check('闪卡面板没有开关行', flashPanel.switches === 0, '开关=' + flashPanel.switches);
  check('闪卡面板不出现难度/作答形式的选项', flashPanel.segLabels.indexOf('困难') < 0 && flashPanel.segLabels.indexOf('填空') < 0 && flashPanel.segLabels.indexOf('艾宾浩斯') < 0, flashPanel.segLabels.join('/'));

  /* ---- 3. 艾宾浩斯开关 ---- */
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.learnPage .segmented button')).find((x) => x.innerText.indexOf('语境判义项') >= 0);
    if (b) b.click();
  });
  await sleep(400);
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.configPanel .segmented button')).find((x) => x.innerText.indexOf('艾宾浩斯') >= 0);
    if (b) b.click();
  });
  await sleep(700);
  const srsState = await page.evaluate(() => ({
    summary: document.querySelector('.configSummary') ? document.querySelector('.configSummary').innerText.replace(/\s+/g, '') : '',
    hint: document.querySelector('.srsHint') ? document.querySelector('.srsHint').innerText.replace(/\s+/g, ' ') : '',
    setting: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').srsOn,
    hasQuestion: !!document.querySelector('.compOptions button'),
    mpMeta: document.querySelector('.mpMeta') ? document.querySelector('.mpMeta').innerText : ''
  }));
  check('开启后摘要显示「艾宾浩斯」', /艾宾浩斯/.test(srsState.summary), srsState.summary);
  check('开启后给出到期句数', /到期/.test(srsState.hint), srsState.hint.slice(0, 60));
  check('艾宾浩斯设置持久化', srsState.setting === true);
  check('开启后仍能出题', srsState.hasQuestion);
  check('掌握进度条显示到期/待学句数', /今日到期|待学/.test(srsState.mpMeta), srsState.mpMeta);

  // 答一题：写入记忆记录
  await page.evaluate(() => { const b = document.querySelector('.compOptions button'); if (b) b.click(); });
  await sleep(150);
  await page.evaluate(() => { const b = document.querySelector('.options.grid2 button'); if (b) b.click(); });
  await sleep(300);
  const srsCount = await page.evaluate(() => {
    const raw = localStorage.getItem('wenyan_srs');
    return raw ? Object.keys(JSON.parse(raw)).length : 0;
  });
  check('答题后写入记忆曲线记录', srsCount >= 1, '记录=' + srsCount);

  /* ---- 4. 关联词无死链 ---- */
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf('词库') >= 0);
    if (b) b.click();
  });
  await sleep(600);
  // 找一个有关联词的词条（乃 / 之 等）
  const opened = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.wordCardItem'));
    const target = cards.find((c) => /乃|之|而|以/.test(c.innerText.slice(0, 2))) || cards[0];
    if (target) target.click();
    return !!target;
  });
  await sleep(500);
  const relInfo = await page.evaluate(() => {
    const chips = Array.from(document.querySelectorAll('.detailRelated .relatedChip'));
    return {
      chips: chips.length,
      chars: chips.map((c) => c.innerText.split('\n')[0].trim())
    };
  });
  check('词条有关联词芯片', opened && relInfo.chips > 0, relInfo.chars.join('/'));
  if (relInfo.chips > 0) {
    await page.evaluate(() => { const c = document.querySelector('.detailRelated .relatedChip'); if (c) c.click(); });
    await sleep(500);
    const after = await page.evaluate(() => ({
      inDetail: !!document.querySelector('.detailPage'),
      char: document.querySelector('.wordDetailChar') ? document.querySelector('.wordDetailChar').innerText : '',
      tip: document.querySelector('.tipCard') ? document.querySelector('.tipCard').innerText : ''
    }));
    check('点关联词直接进词条', after.inDetail && after.char.length > 0, after.char);
    check('不会弹出「还没收录」', after.tip.indexOf('还没收录') < 0, after.tip.slice(0, 30));
  }

  check('全程无 JS 报错', errors.length === 0, errors.slice(0, 2).join(' || '));

  const failed = results.filter((r) => !r.ok);
  console.log('\n共 ' + results.length + ' 项，失败 ' + failed.length + ' 项');
  console.log('V18_PASS: ' + (failed.length ? 'NO' : 'YES'));
  if (failed.length) process.exitCode = 1;
} finally {
  await browser.close();
}
