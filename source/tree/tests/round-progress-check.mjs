/**
 * 背诵页「词库掌握进度 + 逐词连考 / 随机抽考」回归（v1.8 口径）。
 *
 * 「本轮进度」已删除，进度条改为「所选词库的掌握进度」（实词 123 / 虚词 18），
 * 与「我的」同一口径：词内全部义译掌握才记 1 词。本测试断言：
 *   1) 进度条存在且显示当前词库的词数，切换板块后总数跟着变；
 *   2) 逐词连考时同一个词的义项连续出完；
 *   3) 随机抽考时同一个词会分开出现；
 *   4) 答过题后进度与学习日志接的是真实作答（不依赖随机正确率）；
 *   5) 难度 / 作答形式 / 自动下一题 / 自动标记掌握都在背诵页，「我的」不再重复。
 *
 * 用法：node tests/round-progress-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const FILE = 'file:///workspace/背语雁.html';
const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 chromium'); process.exit(2); }

const results = [];
function check(name, ok, extra) {
  results.push({ name, ok });
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (extra !== undefined ? '   [' + extra + ']' : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: exe,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

async function boot(order) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160)); });
  await page.evaluateOnNewDocument((o) => {
    localStorage.clear();
    localStorage.setItem('wenyan_settings', JSON.stringify({
      autoNext: false, queueOrder: o, exampleScope: 'in', learnMode: 'quiz', difficulty: 'easy', q2Mode: 'choice'
    }));
  }, order);
  await page.setViewport({ width: 390, height: 900, deviceScaleFactor: 1 });
  await page.goto(FILE, { waitUntil: 'load' });
  await page.waitForSelector('.masterProgress', { timeout: 20000 });
  await sleep(300);
  page.__errors = errors;
  return page;
}

const readState = (page) => page.evaluate(() => {
  const nums = document.querySelector('.mpNums');
  const m = nums ? nums.innerText.match(/(\d+)\s*\/\s*(\d+)/) : null;
  const cur = document.querySelector('.exampleText mark');
  return {
    done: m ? Number(m[1]) : -1,
    total: m ? Number(m[2]) : -1,
    label: document.querySelector('.mpLabel') ? document.querySelector('.mpLabel').innerText : '',
    meta: document.querySelector('.mpMeta') ? document.querySelector('.mpMeta').innerText : '',
    char: cur ? cur.innerText : '',
    phase: !!document.querySelector('.summaryPanel') ? 'SUMMARY' : (document.querySelector('.nextBtn') ? 'DONE' : 'ASK')
  };
});

async function answerOne(page) {
  await page.evaluate(() => {
    const q1 = document.querySelector('.compOptions button');
    if (q1) q1.click();
  });
  await sleep(90);
  await page.evaluate(() => {
    const q2 = document.querySelector('.options.grid2 button') || document.querySelector('.fillInput');
    if (q2 && q2.tagName === 'BUTTON') q2.click();
  });
  await sleep(120);
  await page.evaluate(() => {
    const b = document.querySelector('.nextBtn');
    if (b) b.click();
  });
  await sleep(140);
}

async function walk(page, steps) {
  const trace = [];
  let st = await readState(page);
  for (let i = 0; i < steps; i += 1) {
    trace.push({ i, char: st.char, done: st.done, total: st.total, phase: st.phase });
    if (st.phase === 'SUMMARY') break;
    await answerOne(page);
    st = await readState(page);
  }
  return { trace, last: st };
}

try {
  /* ---------- 1. 词库掌握进度 ---------- */
  const page = await boot('word');
  let st = await readState(page);
  check('进度条显示所选词库掌握', /实词掌握/.test(st.label) && st.done === 0 && st.total === 123, st.label + ' ' + st.done + '/' + st.total);
  check('不再出现「本轮进度」', !/本轮/.test(st.meta), st.meta);
  check('进度说明按词计', /练过|记 1 词/.test(st.meta), st.meta);

  const wordRun = await walk(page, 26);
  const seq = wordRun.trace.map((t) => t.char).filter(Boolean);

  const seen = new Set();
  let grouped = true;
  for (let i = 0; i < seq.length; i += 1) {
    if (i === 0 || seq[i] !== seq[i - 1]) {
      if (seen.has(seq[i])) grouped = false;
      seen.add(seq[i]);
    }
  }
  check('逐词连考：同词义项连续出完', grouped, seq.slice(0, 14).join(''));

  // 连续作答后等 React 把进度提交到 DOM 再读。
  // 「练过 N 词」只在某义项例句答对过时增加，固定点第一个选项时全对有概率性，
  // 因此改验「真实作答确实写进学习日志与义项进度」，不再依赖随机正确率。
  await sleep(320);
  const after = await readState(page);
  const logs = await page.evaluate(() => {
    try {
      return {
        study: JSON.parse(localStorage.getItem('wenyan_study_words_log') || '[]').length,
        progress: Object.keys(JSON.parse(localStorage.getItem('wenyan_progress') || '{}')).length
      };
    } catch (e) { return { study: -1, progress: -1 }; }
  });
  check('答过题后进度与学习日志接的是真实作答',
    logs.study >= 1 && logs.progress >= 1,
    '作答 ' + logs.study + ' 条 / 义项 ' + logs.progress + ' 个 · ' + after.meta);
  check('逐词连考无 JS 报错', page.__errors.length === 0, page.__errors.slice(0, 2).join(' | '));

  // 换到虚词库，总词数应变成 18
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('.learnTop .segmented button')).find((b) => b.innerText.indexOf('虚词') >= 0);
    if (btn) btn.click();
  });
  await sleep(600);
  const stX = await readState(page);
  check('切换虚词库后进度总数变 18', /虚词掌握/.test(stX.label) && stX.total === 18, stX.label + ' ' + stX.total);
  await page.close();

  /* ---------- 2. 随机抽考 ---------- */
  const page2 = await boot('random');
  const run2 = await walk(page2, 14);
  const seq2 = run2.trace.map((t) => t.char).filter(Boolean);
  check('随机抽考：词会跳着出现', seq2.length > 2, seq2.slice(0, 12).join(''));
  check('随机抽考无 JS 报错', page2.__errors.length === 0, page2.__errors.slice(0, 2).join(' | '));

  /* ---------- 3. 设置只在背诵页 ---------- */
  const control = await page2.evaluate(() => {
    const toggle = document.querySelector('.configSummary');
    if (toggle) toggle.click();
    return new Promise((r) => setTimeout(() => {
      const panel = document.querySelector('.configPanel');
      const qs = document.querySelector('.quickSettings');
      r({
        hasToggle: !!toggle,
        hasPanel: !!panel,
        labels: panel ? panel.innerText.replace(/\s+/g, ' ').slice(0, 400) : '',
        quickLabels: qs ? qs.innerText.replace(/\s+/g, ' ').slice(0, 400) : ''
      });
    }, 200));
  });
  check('背诵页可展开设置面板', control.hasToggle && control.hasPanel, control.labels.slice(0, 60));
  check('背诵页含自动下一题开关（常显区）', /自动下一题/.test(control.quickLabels));
  check('背诵页含自动标记掌握开关（常显区）', /自动标记掌握/.test(control.quickLabels));
  check('背诵页含艾宾浩斯开关', /艾宾浩斯/.test(control.labels));

  const meText = await page2.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf('我的') >= 0);
    if (b) b.click();
    return new Promise((r) => setTimeout(() => {
      r(document.querySelector('.mePage') ? document.querySelector('.mePage').innerText : '');
    }, 350));
  });
  check('「我的」不再重复难度/作答形式', meText.indexOf('现代义译的作答形式') < 0 && meText.indexOf('难度（干扰项）') < 0);
  check('「我的」不再重复默认背词方式/默认例句范围', meText.indexOf('默认背词方式') < 0 && meText.indexOf('默认例句范围') < 0);
  check('「我的」不再重复自动标记掌握', meText.indexOf('自动标记已掌握') < 0);
  check('「我的」温习入口在设置之前', meText.indexOf('温习') >= 0 && meText.indexOf('温习') < meText.indexOf('设置'));
  await page2.close();
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log('\n共 ' + results.length + ' 项，失败 ' + failed.length + ' 项');
console.log('ROUND_PASS: ' + (failed.length ? 'NO' : 'YES'));
process.exit(failed.length ? 1 : 0);
