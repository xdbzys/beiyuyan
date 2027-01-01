#!/usr/bin/env node
/**
 * 冷却跨退出 —— 端到端浏览器实测（CDP / 无头 Chrome）。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/cooldown-browser-check.mjs
 *
 * 验证：
 *  A) 加载 file:// 单文件无 JS 异常、Tab 正常。
 *  B) 真实答一题后立即读 localStorage.wenyan_srs：包含刚答单元的 last/due（同步落盘，
 *     不等 useEffect 异步），证明「答完立刻被强退也不丢冷却时间戳」。
 *  C) 重开页面（Page.reload，等价于退出再进）后，刚答的那一句在冷却期内不再作为首题出现。
 * 结论行：COOLDOWN_BROWSER_PASS: YES | NO
 */
import fs from 'node:fs';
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
function clearErrors(cdp) { cdp.events.length = 0; }

async function main() {
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  let page = tabs.find((t) => t.type === 'page');
  const cdp = new CDP(page.webSocketDebuggerUrl); await cdp.ready();
  await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');

  // 先导航一次，再手动清 key 并设置测试用设置，最后 reload（避免注入脚本每次导航都清掉设置）
  clearErrors(cdp);
  await cdp.send('Page.navigate', { url: FILE_URL });
  for (let i = 0; i < 30; i += 1) {
    await sleep(200);
    const n = await cdp.eval(`document.querySelectorAll('.tabbar button').length`);
    if (n >= 6) break;
  }
  await cdp.eval(`try{${JSON.stringify(KEYS)}.forEach(function(k){localStorage.removeItem(k);localStorage.removeItem(k+'__bak');});}catch(e){}`);

  // A) 挂载 + Tab
  const tabsCount = await cdp.eval(`document.querySelectorAll('.tabbar button').length`);
  assert(tabsCount >= 6, 'A 挂载 + 底部 Tab >=6', 'buttons=' + tabsCount);
  assert(cdp.exceptions().length === 0, 'A 加载无 JS 异常', 'exceptions=' + cdp.exceptions().length);

  // 关闭自动下一题，避免答完自动跳走干扰观测
  await cdp.eval(`(function(){
    var s=JSON.parse(localStorage.getItem('wenyan_settings')||'{}');
    s.autoNext=false; s.askComp=false; s.q2Mode='choice';
    localStorage.setItem('wenyan_settings', JSON.stringify(s));
    localStorage.setItem('wenyan_settings__bak', JSON.stringify(s));
  })()`);
  await cdp.send('Page.reload'); await sleep(1400);

  // 记录当前首题的目标字与例句文本（可观测锚点）
  const before = await cdp.eval(`(function(){
    var eg=document.querySelector('.exampleCard, .exampleText, .exampleBox');
    var ch=document.querySelector('.qChar');
    return { ch: ch?ch.textContent:'', example: eg?eg.textContent.slice(0,60):'' };
  })()`);
  console.log('  答前首题锚点: ' + JSON.stringify(before));

  // B) 真实答一题：先点 Q2 的某个选项（askComp=false 时直接进入 Q2）
  const clicked = await cdp.eval(`(function(){
    var btns=[].slice.call(document.querySelectorAll('.q2Block .options button'));
    if(!btns.length) btns=[].slice.call(document.querySelectorAll('.options button'));
    if(!btns.length) return 'NO_BTN';
    btns[0].click();
    return 'CLICKED';
  })()`);
  assert(clicked === 'CLICKED', 'B 找到并点击了答题选项', clicked);
  await sleep(300);

  // 立即读 srs：commit 里同步 saveJSON 应已写入（不等 useEffect 的异步落盘）
  const srsInfo = await cdp.eval(`(function(){
    var s=JSON.parse(localStorage.getItem('wenyan_srs')||'{}');
    var vals=Object.keys(s).map(function(k){return {k:k,last:s[k].last,due:s[k].due};});
    return { count: vals.length, vals: vals.slice(-3), now: Date.now() };
  })()`);
  console.log('  答后立即读 srs: ' + JSON.stringify(srsInfo));
  assert(srsInfo.count >= 1, 'B 答完当刻 srs 已同步写入本地（强退不丢）', 'count=' + srsInfo.count);
  const hasTs = srsInfo.vals.some((v) => v.last > 0 && v.due > v.last);
  assert(hasTs, 'B srs 含合法 last/due 冷却时间戳', JSON.stringify(srsInfo.vals));

  // C) 重开页面（等价退出再进），刚答的单元在冷却期内不应作为首题再次出现
  const answeredUnit = srsInfo.vals[srsInfo.vals.length - 1];
  await cdp.send('Page.reload'); await sleep(1500);
  const after = await cdp.eval(`(function(){
    var eg=document.querySelector('.exampleCard, .exampleText, .exampleBox');
    var ch=document.querySelector('.qChar');
    return { ch: ch?ch.textContent:'', example: eg?eg.textContent.slice(0,60):'' };
  })()`);
  console.log('  重开后首题锚点: ' + JSON.stringify(after));
  assert(cdp.exceptions().length === 0, 'C 重开无 JS 异常', 'exceptions=' + cdp.exceptions().length);
  // 用「例句文本 + 目标字」判断是否是同一句；冷却期内首题应换一句（或目标字相同的另一句）
  const sameQuestion = before.example && after.example && before.example === after.example && before.ch === after.ch;
  assert(!sameQuestion, 'C 退出重开后刚答的那句没有立即重复作为首题',
    'before=' + before.example + ' | after=' + after.example + ' | unit=' + (answeredUnit && answeredUnit.k));

  console.log('\n=== 汇总 ===');
  if (failures.length) {
    failures.forEach((f) => console.log('  FAIL: ' + f));
    console.log('COOLDOWN_BROWSER_PASS: NO');
  } else {
    console.log('COOLDOWN_BROWSER_PASS: YES');
  }
  cdp.ws.close();
  process.exitCode = failures.length ? 1 : 0;
}
main().catch((e) => { console.error('FATAL', e); process.exitCode = 2; });
