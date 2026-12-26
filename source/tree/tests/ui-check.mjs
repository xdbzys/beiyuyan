/**
 * 真实浏览器 UI 冒烟：词库两级筛选 / 句式倒装二级 / 课内文言文标注 / 背诵筛选。
 * 用法：node tests/ui-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const FILE = 'file:///workspace/背语雁.html';
const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];

const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 chromium'); process.exit(2); }

const results = [];
function check(name, ok, extra) {
  results.push({ name, ok, extra: extra === undefined ? '' : String(extra) });
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (extra !== undefined ? '   [' + extra + ']' : ''));
}

const browser = await puppeteer.launch({
  executablePath: exe,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160)); });

  await page.setViewport({ width: 420, height: 900, deviceScaleFactor: 2 });
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForSelector('.tabbar button', { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 600));

  /* ---- 1. 底部导航 ---- */
  const tabs = await page.$$eval('.tabbar button', (bs) => bs.map((b) => b.innerText.trim()));
  check('底部 6 个 Tab', tabs.length === 6, tabs.join('/'));
  check('无「出处」Tab', !tabs.includes('出处'), tabs.join('/'));
  check('含「课文」Tab', tabs.includes('课文'), tabs.join('/'));

  const clickTab = async (label) => {
    await page.evaluate((l) => {
      const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.trim().indexOf(l) >= 0);
      if (b) b.click();
    }, label);
    await new Promise((r) => setTimeout(r, 450));
  };

  /* ---- 2. 词库：库 + 词性两级 ---- */
  await clickTab('词库');
  await page.waitForSelector('.libraryPage', { timeout: 8000 });
  const libChips = await page.$$eval('.posFilterBar .typeFilterBtn', (cs) => cs.map((c) => c.innerText.trim()));
  check('词库页有词性筛选条', libChips.length >= 4, libChips.join('|'));

  const beforeCount = await page.$$eval('.libraryPage .listItem', (x) => x.length);
  const verbChip = await page.evaluateHandle(() => {
    const cs = Array.from(document.querySelectorAll('.posFilterBar .typeFilterBtn'));
    return cs.find((c) => c.innerText.trim().indexOf('动词') === 0) || null;
  });
  if (verbChip.asElement()) {
    await verbChip.asElement().click();
    await new Promise((r) => setTimeout(r, 400));
  }
  const afterCount = await page.$$eval('.libraryPage .listItem', (x) => x.length);
  check('选「动词」后列表收窄', afterCount > 0 && afterCount < beforeCount, beforeCount + ' → ' + afterCount);

  // 切到虚词库
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.libraryPage button')).find((x) => x.innerText.indexOf('虚词库') >= 0);
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 500));
  const xuChips = await page.$$eval('.posFilterBar .typeFilterBtn', (cs) => cs.map((c) => c.innerText.trim()));
  check('虚词库词性条与实词库不同', xuChips.some((c) => c.indexOf('介词') === 0), xuChips.join('|'));

  /* ---- 3. 句式：倒装二级 ---- */
  await clickTab('句式');
  await page.waitForSelector('.patternPage', { timeout: 8000 });
  const catLabels = await page.$$eval('.patternPage .typeFilterBtn', (cs) => cs.map((c) => c.innerText.trim()));
  check('句式一级分类含倒装句', catLabels.includes('倒装句'), catLabels.join('|'));

  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.patternPage .typeFilterBtn')).find((x) => x.innerText.trim() === '倒装句');
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 450));
  const hasSub = await page.$('.subFilter');
  const subChips = hasSub ? await page.$$eval('.subFilter .typeFilterBtn', (cs) => cs.map((c) => c.innerText.trim())) : [];
  check('选倒装句后出现二级选项', !!hasSub, subChips.join('|'));
  check('二级恰为四类倒装', subChips.length === 4, subChips.join('|'));

  const cardNames1 = await page.$$eval('.patternCard h3', (hs) => hs.map((h) => h.innerText.trim()));
  check('一次只显示一类倒装（不是四类平铺）', cardNames1.length === 1, cardNames1.join('|'));

  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.subFilter .typeFilterBtn')).find((x) => x.innerText.trim().indexOf('定语后置') >= 0);
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 450));
  const cardNames2 = await page.$$eval('.patternCard h3', (hs) => hs.map((h) => h.innerText.trim()));
  check('切换到定语后置生效', cardNames2.length === 1 && cardNames2[0].indexOf('定语后置') >= 0, cardNames2.join('|'));

  /* ---- 4. 课内文言文 ---- */
  await clickTab('课文');
  await page.waitForSelector('.textPage', { timeout: 8000 });
  const cards = await page.$$('.textCard');
  check('课文列表有篇目', cards.length >= 6, cards.length + ' 篇');

  await cards[2].click();
  await page.waitForSelector('.textBody', { timeout: 8000 });
  const marks = await page.$$('.txtMark');
  check('正文出现可点考点标注', marks.length > 10, marks.length + ' 处');
  const bodyLen = await page.$eval('.textBody', (el) => el.innerText.length);
  check('正文完整渲染', bodyLen > 300, bodyLen + ' 字');

  await marks[0].click();
  await new Promise((r) => setTimeout(r, 350));
  const pick = await page.$('.pickCard');
  check('点字弹出考点卡', !!pick, '');
  if (pick) {
    const pickText = await page.$eval('.pickCard', (el) => el.innerText.replace(/\s+/g, ' ').slice(0, 120));
    check('考点卡含义项与考点', pickText.indexOf('考点') >= 0, pickText);
  }

  const shiChips = await page.$$eval('.hitChip.shi', (x) => x.length);
  const xuChips2 = await page.$$eval('.hitChip.xu', (x) => x.length);
  check('本篇实/虚词考点清单分开', shiChips > 0 && xuChips2 > 0, '实词 ' + shiChips + ' / 虚词 ' + xuChips2);

  // 只标虚词
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.textToolbar .segBtn, .textToolbar button')).find((x) => x.innerText.indexOf('只标虚词') >= 0);
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 400));
  const shiMarks = await page.$$eval('.txtMark.isShi', (x) => x.length);
  const xuMarks = await page.$$eval('.txtMark.isXu', (x) => x.length);
  check('切换「只标虚词」后无实词标注', shiMarks === 0 && xuMarks > 0, '实 ' + shiMarks + ' / 虚 ' + xuMarks);

  /* ---- 5. 背诵页两级筛选 ---- */
  await clickTab('背诵');
  await page.waitForSelector('.learnPage', { timeout: 8000 });
  const boards = await page.$$eval('.learnTop .segmented button', (bs) => bs.map((b) => b.innerText.trim()));
  check('背诵页只有实词/虚词两大板块', boards.length === 2, JSON.stringify(boards));
  const posOptsBefore = await page.$$eval('.filterPair select option', (os) => os.map((o) => o.textContent.trim()));
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.learnTop .segmented button')).find((x) => x.innerText.indexOf('虚词') >= 0);
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  const posOptsAfter = await page.$$eval('.filterPair select option', (os) => os.map((o) => o.textContent.trim()));
  check('换板块后词性选项随之变化', JSON.stringify(posOptsBefore) !== JSON.stringify(posOptsAfter),
    posOptsBefore.length + ' → ' + posOptsAfter.length);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  check('无横向溢出', !overflow, '');

  check('无 JS 运行时错误', errors.length === 0, errors.slice(0, 3).join(' || '));

  const failed = results.filter((r) => !r.ok);
  console.log('\n结果：' + (results.length - failed.length) + '/' + results.length + ' 通过');
  if (failed.length) { failed.forEach((f) => console.log('  ✗ ' + f.name + '  ' + f.extra)); process.exitCode = 1; }
} finally {
  await browser.close();
}
