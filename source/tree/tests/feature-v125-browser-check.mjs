#!/usr/bin/env node
/**
 * v1.25.0 新功能 —— 端到端浏览器实测（CDP / 无头 Chrome）。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/feature-v125-browser-check.mjs
 *
 * 覆盖：
 *  A) 默写错字诊断：错答一题后走完一组，小结出现「高频错字」chips；
 *     点 chip 进入「只练含这个字的句子」重练队列。
 *  B) 易错字 Top 榜：预置作答日志（被×2、王×1），「我的」页出现易错字卡，
 *     显示「错 2 次」，点击 chip 打开词条详情。
 * 结论行：FEATURE_V125_BROWSER_PASS: YES | NO
 */
const CDP_HTTP = 'http://127.0.0.1:9444';
const FILE_URL = 'file:///workspace/\u80cc\u6587\u96c1.html';
const failures = [];
function assert(cond, name, detail) {
  if (!cond) failures.push(name + (detail ? ' -> ' + detail : ''));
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
const clickText = (sel, text) => `(function(){var b=[].slice.call(document.querySelectorAll(${JSON.stringify(sel)})).find(function(x){return x.textContent.replace(/\\s+/g,' ').trim()===${JSON.stringify(text)};}); if(b){b.click();return true;} return false;})()`;

async function main() {
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  const page = tabs.find((t) => t.type === 'page');
  const cdp = new CDP(page.webSocketDebuggerUrl); await cdp.ready();
  await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const ev = (expr) => cdp.eval(expr);

  await cdp.send('Page.navigate', { url: FILE_URL });
  for (let i = 0; i < 40; i += 1) { await sleep(200); if (await ev(`document.querySelectorAll('.tabbar button').length`) >= 6) break; }
  await ev(`(function(){
    try { localStorage.clear(); } catch (e) {}
    var now = Date.now();
    localStorage.setItem('wenyan_study_log', JSON.stringify([
      { ts: now, date: new Date(now).toISOString().slice(0,10), unitId: 'bei|bei-s1|bei-s1#e1', wordChar: '被', q1Ok: false, q2Ok: false, score: 0 },
      { ts: now + 1, date: new Date(now).toISOString().slice(0,10), unitId: 'bei|bei-s1|bei-s1#e1', wordChar: '被', q1Ok: true, q2Ok: false, score: 1 },
      { ts: now + 2, date: new Date(now).toISOString().slice(0,10), unitId: 'wang|wang-s1|wang-s1#e1', wordChar: '王', q1Ok: false, q2Ok: false, score: 0 }
    ]));
    return true;
  })()`);
  await cdp.send('Page.reload');
  await sleep(1700);
  await ev(`(function(){var b=document.querySelector('.onboardingCard .navBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(300);

  /* ---------------- A) 默写错字诊断 ---------------- */
  await ev(clickHas('.tabbar button', '课文'));
  await sleep(600);
  await ev(`(function(){var c=document.querySelector('.textCard'); if(c)c.click(); return !!c;})()`);
  await sleep(600);
  assert(await ev(`!!document.querySelector('.dictEntryBtn')`), 'A1 篇目详情有「默写本篇」入口');
  await ev(`(function(){var b=document.querySelector('.dictEntryBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(500);
  assert(await ev(`!!document.querySelector('.dictPage') && !!document.querySelector('.dictInput')`), 'A2 进入默写页可作答');

  // 第一句提交一个必然错的答案 → 产生错字记录
  const answer1 = await ev(`(function(){var d=document.querySelector('.dictSentence'); return d ? d.textContent : '';})()`);
  await ev(`(function(){
    var i=document.querySelector('.dictInput');
    var set=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    set.call(i,'错错错错错错'); i.dispatchEvent(new Event('input',{bubbles:true})); return true;
  })()`);
  await sleep(150);
  assert(await ev(clickText('.dictCard button', '提交')), 'A3 提交错答');
  await sleep(300);
  const fb = await ev(`(document.querySelector('.dictFeedback')||{}).textContent||''`);
  assert(/写错/.test(fb), 'A4 错答反馈出现', fb.slice(0, 20));

  // 其余句子「看答案 → 下一句」快速走完
  let guard = 0;
  while (guard < 14) {
    guard += 1;
    if (await ev(`!!document.querySelector('.dictSummary')`)) break;
    const st = await ev(`(document.querySelector('.dictFeedback')||{}).className||''`);
    if (st.indexOf('revealed') < 0 && st.indexOf('right') < 0) {
      await ev(clickText('.dictCard button', '看答案'));
      await sleep(130);
    }
    await ev(`(function(){var b=[].slice.call(document.querySelectorAll('.dictCard .primary')).find(function(x){return /下一句|完成本组/.test(x.textContent)}); if(b){b.click();return true;} return false;})()`);
    await sleep(200);
  }
  assert(await ev(`!!document.querySelector('.dictSummary')`), 'A5 走完一组进入小结');

  const diagText = await ev(`(document.querySelector('.dictCharDiag')||{}).textContent||''`);
  assert(/高频错字/.test(diagText), 'A6 小结出现「高频错字」诊断', diagText.replace(/\s+/g, ' ').slice(0, 40));
  const chipCount = await ev(`document.querySelectorAll('.dictCharChip').length`);
  assert(chipCount >= 1, 'A7 至少 1 个错字 chip', 'n=' + chipCount);
  const chipText = await ev(`(document.querySelector('.dictCharChip')||{}).textContent||''`);
  assert(/×\s*1/.test(chipText.replace(/\s+/g, ' ')), 'A8 chip 显示错字与次数', chipText.trim());
  assert(await ev(`(function(){var b=document.querySelector('.dictCharChip'); if(b)b.click(); return true;})()`), 'A9 点击错字 chip');
  await sleep(500);
  assert(await ev(`!!document.querySelector('.dictPage') && !!document.querySelector('.dictInput')`), 'A10 进入「只练含错字句子」重练');
  const metaTxt = await ev(`(document.querySelector('.dictTitle')||{}).textContent||''`);
  assert(/错句重练/.test(metaTxt), 'A11 标题显示错句重练', metaTxt);
  const sent1 = await ev(`(document.querySelector('.dictSentence')||{}).textContent||''`);
  assert(/[\u4e00-\u9fff]/.test(sent1), 'A12 重练队列有句子', sent1.slice(0, 20));
  await ev(`(function(){var b=document.querySelector('.dictHead .backBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(400);

  /* ---------------- B) 易错字 Top 榜 ---------------- */
  await ev(clickHas('.tabbar button', '我的'));
  await sleep(700);
  assert(await ev(`!!document.querySelector('.wrongCharChips')`), 'B1 「我的」页出现易错字卡');
  const chipsText = await ev(`document.querySelector('.wrongCharChips').textContent`);
  assert(chipsText.indexOf('被') >= 0 && /错\s*2\s*次/.test(chipsText.replace(/\s+/g, ' ')), 'B2 「被」显示错 2 次', chipsText.replace(/\s+/g, ' ').slice(0, 40));
  assert(chipsText.indexOf('王') >= 0, 'B3 「王」也在榜中');
  const orderOk = await ev(`(function(){
    var bs=[].slice.call(document.querySelectorAll('.wrongCharChip'));
    return bs.length >= 2 && bs[0].textContent.indexOf('被') >= 0;
  })()`);
  assert(orderOk, 'B4 排序：错得最多的字排第一');
  await ev(`(function(){var b=document.querySelector('.wrongCharChip'); if(b)b.click(); return true;})()`);
  await sleep(600);
  const detailOk = await ev(`!!document.querySelector('.detailActionBar') || /加入错词本/.test(document.body.textContent)`);
  assert(detailOk, 'B5 点击 chip 打开词条详情');
  // 关掉详情（若返回按钮存在）
  await ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).find(function(x){return x.textContent.replace(/\\s+/g,' ').trim()==='返回' || (x.className||'').indexOf('back')>=0;}); if(b){b.click(); return true;} return false;})()`);
  await sleep(300);

  const exceptions = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length;
  const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params.entry.level === 'error').length;
  assert(exceptions === 0, '全程无 JS 异常', 'exceptions=' + exceptions);
  assert(logErrors === 0, '全程无 console error', 'errors=' + logErrors);

  console.log('FEATURE_V125_BROWSER_PASS: ' + (failures.length === 0 ? 'YES' : 'NO'));
  failures.forEach((f) => console.log('  FAIL ' + f));
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error(e); console.log('FEATURE_V125_BROWSER_PASS: NO'); process.exit(1); });
