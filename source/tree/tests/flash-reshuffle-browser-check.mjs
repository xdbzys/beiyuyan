#!/usr/bin/env node
/**
 * 闪卡「每次点开都随机顺序」端到端浏览器实测（CDP）。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/flash-reshuffle-browser-check.mjs
 *
 * 验证：
 *  A) 加载无 JS 异常，默认进入只显示例句。
 *  B) 同一张卡：翻到下一张再翻回（go → reshuffle），例句顺序发生改变。
 *  C) 同一张卡：切到「义译+例句」再切回「只显示例句」（changeDisplay → reshuffle），顺序改变。
 *  D) 两种模式下功能完好：仍有逐句「看这句义译」按钮。
 * 结论行：FLASH_RESHUFFLE_BROWSER_PASS: YES | NO
 */
const CDP_HTTP = 'http://127.0.0.1:9444';
const FILE_URL = 'file:///workspace/\u80cc\u6587\u96c1.html';
const KEYS = ['wenyan_settings', 'wenyan_progress', 'wenyan_study_log', 'wenyan_wrong_items',
  'wenyan_mastered', 'wenyan_srs', 'wenyan_study_words_log', 'wenyan_practice_mode', 'wenyan_auto_snapshot'];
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
  exceptions() { return this.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error')); }
}
const clickText = (re) => `(function(){var b=[].slice.call(document.querySelectorAll('button')).find(function(x){return ${re}.test(x.textContent);});if(b){b.click();return true;}return false;})()`;
const orderExpr = `(function(){return [].slice.call(document.querySelectorAll('.egOnlyItem .flashEgText')).map(function(x){return (x.textContent||'').slice(0,14);}).join('|');})()`;
const charExpr = `(function(){var e=document.querySelector('.flashChar');return e?(e.textContent||''):'';})()`;

async function main() {
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  const page = tabs.find((t) => t.type === 'page');
  const cdp = new CDP(page.webSocketDebuggerUrl); await cdp.ready();
  await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');

  await cdp.send('Page.navigate', { url: FILE_URL }); await sleep(1200);
  await cdp.eval(`try{${JSON.stringify(KEYS)}.forEach(function(k){localStorage.removeItem(k);localStorage.removeItem(k+'__bak');});}catch(e){}`);
  await cdp.send('Page.reload'); await sleep(1400);
  assert(cdp.exceptions().length === 0, 'A 加载无 JS 异常', 'exceptions=' + cdp.exceptions().length);

  await cdp.eval(clickText('/闪卡/')); await sleep(400);
  assert(!!(await cdp.eval(`!!document.querySelector('.flashEgOnly')`)), 'A 默认进入只显示例句模式');

  // 找到一张例句数 >=3 的卡（<3 时打乱可能碰巧相同，无法区分）
  let picked = false;
  for (let i = 0; i < 12; i++) {
    const n = await cdp.eval(`document.querySelectorAll('.egOnlyItem').length`);
    if (n >= 3) { picked = true; break; }
    await cdp.eval(clickText('/下一个/')); await sleep(120);
  }
  assert(picked, 'B 找到 >=3 条例句的卡用于顺序对比');

  // B) 同一张卡：记下当前字与顺序 → 下一个 → 上一个 回到同卡 → 顺序应改变
  const char0 = await cdp.eval(charExpr);
  const order0 = await cdp.eval(orderExpr);
  await cdp.eval(clickText('/下一个/')); await sleep(150);
  await cdp.eval(clickText('/上一个/')); await sleep(150);
  const char1 = await cdp.eval(charExpr);
  const order1 = await cdp.eval(orderExpr);
  assert(char0 === char1, 'B 翻卡往返后仍是同一张卡（字相同）', char0 + ' / ' + char1);
  assert(order0 !== order1, 'B 同一张卡翻回后例句顺序重新随机', order0 + ' || ' + order1);

  // C) 同一张卡：切到「义译+例句」再切回「只显示例句」→ 顺序应改变
  const before = await cdp.eval(orderExpr);
  await cdp.eval(clickText('/义译 \\+ 例句/')); await sleep(150);
  const back = await cdp.eval(clickText('/只显示例句/')); await sleep(200);
  const after = await cdp.eval(orderExpr);
  assert(back === true, 'C 成功切回只显示例句模式');
  assert(before !== after, 'C 模式往返后例句顺序重新随机', before + ' || ' + after);

  // D) 功能完好：仍有逐句看义译按钮，且点击能展开
  const hasReveal = await cdp.eval(`document.querySelectorAll('.egOnlyReveal').length > 0`);
  assert(hasReveal, 'D 每条例句仍有「看这句义译」按钮');
  await cdp.eval(`(function(){var b=document.querySelector('.egOnlyReveal');if(b){b.click();return true;}return false;})()`);
  await sleep(120);
  assert(await cdp.eval(`!!document.querySelector('.egOnlyMean')`), 'D 点击后能展开句意');

  assert(cdp.exceptions().length === 0, '无运行时 JS 异常', 'exceptions=' + cdp.exceptions().length);

  console.log('\n--- 汇总 ---');
  if (failures.length) { console.log('FAILS:\n - ' + failures.join('\n - ')); console.log('FLASH_RESHUFFLE_BROWSER_PASS: NO'); process.exit(1); }
  console.log('FLASH_RESHUFFLE_BROWSER_PASS: YES');
  cdp.ws.close();
}
main().catch((e) => { console.error('ERROR', e); console.log('FLASH_RESHUFFLE_BROWSER_PASS: NO'); process.exit(1); });
