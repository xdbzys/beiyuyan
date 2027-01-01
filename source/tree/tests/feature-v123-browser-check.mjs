#!/usr/bin/env node
/**
 * v1.23 功能优化 —— 端到端浏览器实测（CDP / 无头 Chrome）。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/feature-v123-browser-check.mjs
 *
 * 验证：
 *  A) 背诵页出现「专项训练」chips，五个专项都带题量；点「通假字」进入独立温习界面并可退出。
 *  B) 句式页切「句式自测」→ 出题 → 点一个选项 → 出反馈与解析 → 下一题可继续。
 *  C) 自测小结路径：连答到末尾出小结（循环点第一个选项），小结给出正确率并「再来一轮」。
 * 全程收集 Runtime.exceptionThrown / Log.error。
 * 结论行：FEATURE_V123_BROWSER_PASS: YES | NO
 */
import fs from 'node:fs';

const CDP_HTTP = 'http://127.0.0.1:9444';
const FILE_URL = 'file:///workspace/\u80cc\u6587\u96c1.html';
const failures = [];
function assert(cond, name, detail) {
  if (!cond) failures.push(name + (detail ? ' → ' + detail : ''));
  console.log('  [' + (cond ? 'PASS' : 'FAIL') + '] ' + name + (detail ? '  ' + detail : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl); this.seq = 0; this.pending = new Map(); this.events = [];
    this.ws.addEventListener('message', (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        if (m.error) p.reject(new Error('CDP: ' + JSON.stringify(m.error))); else p.resolve(m.result);
      } else if (m.method) this.events.push(m);
    });
  }
  ready() { return new Promise((res, rej) => { this.ws.addEventListener('open', res, { once: true }); this.ws.addEventListener('error', rej, { once: true }); }); }
  send(method, params) { const id = ++this.seq; return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params: params || {} })); }); }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error('eval exception: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
    return r.result && r.result.value;
  }
}
const clickHas = (sel, text) => `(function(){var b=[].slice.call(document.querySelectorAll(${JSON.stringify(sel)})).find(function(x){return x.textContent.indexOf(${JSON.stringify(text)})>=0;}); if(b){b.click();return true;} return false;})()`;

async function main() {
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  const page = tabs.find((t) => t.type === 'page');
  const cdp = new CDP(page.webSocketDebuggerUrl); await cdp.ready();
  await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  await cdp.send('Page.navigate', { url: FILE_URL });
  for (let i = 0; i < 40; i += 1) { await sleep(200); if (await cdp.eval(`document.querySelectorAll('.tabbar button').length`) >= 6) break; }
  await cdp.eval(`try{localStorage.clear();}catch(e){}; location.reload(); true`);
  await sleep(1500);
  await cdp.eval(`(function(){var b=document.querySelector('.onboardingCard .navBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(300);

  /* ---------- A) 专项训练入口 ---------- */
  await cdp.eval(clickHas('.tabbar button', '背诵'));
  await sleep(600);
  const chips = await cdp.eval(`[].slice.call(document.querySelectorAll('.specialChip')).map(function(b){return b.textContent.replace(/\\s+/g,'').trim();})`);
  assert(chips.length === 5, 'A 背诵页出现 5 个专项训练 chips', JSON.stringify(chips));
  assert(chips.some((c) => c.indexOf('通假字') === 0), 'A chips 含「通假字 N」', JSON.stringify(chips));
  await cdp.eval(clickHas('.specialChip', '通假字'));
  await sleep(600);
  const inReview = await cdp.eval(`!!document.querySelector('.learnPageReview') || !!document.querySelector('.reviewExit')`);
  assert(inReview, 'A 点通假字专项进入独立温习界面');
  await cdp.eval(clickHas('button', '退出'));
  await sleep(500);
  assert(await cdp.eval(`!document.querySelector('.learnPageReview')`), 'A 退出温习回到背诵页');

  /* ---------- B) 句式自测 ---------- */
  await cdp.eval(clickHas('.tabbar button', '句式'));
  await sleep(600);
  assert(await cdp.eval(`!!document.querySelector('.patternPage')`), 'B 进入句式页');
  assert(await cdp.eval(clickHas('button', '句式自测')), 'B 可切到「句式自测」');
  await sleep(600);
  const q1 = await cdp.eval(`(document.querySelector('.pqCard .dictSentence')||{}).textContent`);
  assert(!!q1, 'B 自测出题（显示例句）', q1 || 'none');
  const optCount = await cdp.eval(`document.querySelectorAll('.pqOpt').length`);
  assert(optCount === 4, 'B 每题 4 个选项', 'opts=' + optCount);
  await cdp.eval(`(function(){var b=document.querySelectorAll('.pqOpt')[0]; b.click(); return !!b;})()`);
  await sleep(400);
  const fb = await cdp.eval(`(document.querySelector('.dictFeedback')||{}).textContent||''`);
  assert(/辨对了|正确答案/.test(fb), 'B 答后出现反馈', fb);
  const explain = await cdp.eval(`!!document.querySelector('.pqExplain')`);
  assert(explain, 'B 答后出现翻译/解析');
  assert(await cdp.eval(clickHas('.pqCard .primary', '下一题')), 'B 可进下一题');
  await sleep(400);
  const q2 = await cdp.eval(`(document.querySelector('.pqCard .dictSentence')||{}).textContent`);
  assert(q2 && q2 !== q1, 'B 第二题换了例句');

  /* ---------- C) 连答到小结 ---------- */
  let guard = 0;
  while (guard < 12) {
    guard += 1;
    if (await cdp.eval(`!!document.querySelector('.pqPanel .dictSummaryActions') || (document.querySelector('.pqPanel .dictScore') ? true : false)`)) break;
    const answered = await cdp.eval(`!!document.querySelector('.dictFeedback')`);
    if (!answered) {
      await cdp.eval(`(function(){var b=document.querySelectorAll('.pqOpt')[0]; b.click(); return !!b;})()`);
      await sleep(250);
    }
    await cdp.eval(`(function(){var b=[].slice.call(document.querySelectorAll('.pqCard .primary')).find(function(x){return /下一题|完成本轮/.test(x.textContent);}); if(b){b.click();return true;} return false;})()`);
    await sleep(250);
  }
  const score = await cdp.eval(`(document.querySelector('.pqPanel .dictScore')||{}).textContent||''`);
  assert(/题辨对/.test(score), 'C 自测小结出现正确率', score || 'none');
  const again = await cdp.eval(clickHas('.dictSummaryActions .primary', '再来一轮'));
  assert(again, 'C 小结可「再来一轮」');
  await sleep(500);
  const againQ = await cdp.eval(`(document.querySelector('.pqCard .dictSentence')||{}).textContent`);
  assert(!!againQ, 'C 新一轮继续出题');

  /* ---------- 异常收集 ---------- */
  const exceptions = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length;
  const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params.entry.level === 'error').length;
  assert(exceptions === 0, '全程无 JS 异常', 'exceptions=' + exceptions);
  assert(logErrors === 0, '全程无 console/Log error', 'errors=' + logErrors);

  console.log('=============================================================');
  console.log('失败明细（' + failures.length + ' 条）');
  failures.forEach((f) => console.log('  FAIL ' + f));
  console.log('FEATURE_V123_BROWSER_PASS: ' + (failures.length === 0 ? 'YES' : 'NO'));
  process.exit(failures.length ? 1 : 0);
}

main().then(() => {}, (e) => { console.error('FATAL', e); process.exit(1); });
