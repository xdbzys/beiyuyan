#!/usr/bin/env node
/**
 * 课文默写 —— 端到端浏览器实测（CDP / 无头 Chrome）。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/dictation-browser-check.mjs
 *
 * 验证：
 *  A) 课文页 → 篇目详情 →「默写本篇」进入默写，无 JS 异常。
 *  B) 挖空考点字：提交错答 → 空白标红并显示正确字、反馈文案、出现「重写这句 / 下一句」。
 *  C) 连续「看答案 → 下一句」走完一组 → 小结页出现正确率与错句清单 → 成绩写入 localStorage。
 *  D) 小结页「重练错句」进入错句重练队列。
 *  E) 切换难度「整句默写」后句子只保留首字提示（空格数明显增多）。
 * 结论行：DICTATION_BROWSER_PASS: YES | NO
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
const clickText = (sel, text) => `(function(){var b=[].slice.call(document.querySelectorAll(${JSON.stringify(sel)})).find(function(x){return x.textContent.replace(/\\s+/g,' ').trim()===${JSON.stringify(text)};}); if(b){b.click();return true;} return false;})()`;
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
  // 关掉首次引导（点引导卡内的「跳过（不再提示）」）
  await cdp.eval(`(function(){var b=document.querySelector('.onboardingCard .navBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(300);

  // A) 进入课文 → 篇目 → 默写
  await cdp.eval(clickHas('.tabbar button', '课文'));
  await sleep(600);
  const cards = await cdp.eval(`document.querySelectorAll('.textCard').length`);
  assert(cards > 10, 'A 课文列表有篇目', 'cards=' + cards);
  await cdp.eval(`(function(){var c=document.querySelectorAll('.textCard')[0]; if(c)c.click(); return !!c;})()`);
  await sleep(600);
  const hasEntry = await cdp.eval(`!!document.querySelector('.dictEntryBtn')`);
  assert(hasEntry, 'A 篇目详情有「默写本篇」入口');
  await cdp.eval(`(function(){var b=document.querySelector('.dictEntryBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(500);
  assert(await cdp.eval(`!!document.querySelector('.dictPage') && !!document.querySelector('.dictSentence')`), 'A 进入默写页并显示句子');

  // B) 提交错误答案
  const blanks = await cdp.eval(`document.querySelectorAll('.dictBlank').length`);
  assert(blanks >= 2, 'B 挖空考点字：当前句至少 2 个空', 'blanks=' + blanks);
  await cdp.eval(`(function(){
    var i=document.querySelector('.dictInput');
    var set=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    set.call(i,'错错错错错'); i.dispatchEvent(new Event('input',{bubbles:true})); return true;
  })()`);
  await sleep(150);
  assert(await cdp.eval(clickText('.dictCard button', '提交')), 'B 点击提交');
  await sleep(300);
  const fb = await cdp.eval(`(document.querySelector('.dictFeedback')||{}).textContent||''`);
  assert(/写错/.test(fb), 'B 错答给出错误反馈', fb.slice(0, 24));
  assert(await cdp.eval(`document.querySelectorAll('.dictBlank.bad').length`) >= 1, 'B 错误空位标红');
  assert(await cdp.eval(`!!document.querySelector('.dictBlank.bad')`) && /[\u4e00-\u9fff]/.test(await cdp.eval(`document.querySelector('.dictBlank.bad').textContent`)), 'B 错误空位显示正确字');
  assert(await cdp.eval(`!!document.querySelector('.dictCard .navBtn')`), 'B 出现「重写这句」');

  // C) 逐句「看答案 → 下一句」走完一组
  let guard = 0;
  while (guard < 12) {
    guard += 1;
    const isSummary = await cdp.eval(`!!document.querySelector('.dictSummary')`);
    if (isSummary) break;
    const status = await cdp.eval(`(document.querySelector('.dictFeedback')||{}).className||''`);
    if (status.indexOf('revealed') < 0 && status.indexOf('right') < 0) {
      await cdp.eval(clickText('.dictCard button', '看答案'));
      await sleep(120);
    }
    const nextBtn = await cdp.eval(`(function(){var b=[].slice.call(document.querySelectorAll('.dictCard .primary')).find(function(x){return /下一句|完成本组/.test(x.textContent)}); if(b){b.click();return true;} return false;})()`);
    if (!nextBtn) { await cdp.eval(clickText('.dictCard button', '看答案')); await sleep(120); }
    await sleep(180);
  }
  assert(await cdp.eval(`!!document.querySelector('.dictSummary')`), 'C 走完一组进入小结');
  const summaryText = await cdp.eval(`document.querySelector('.dictSummary').textContent`);
  assert(/正确率/.test(summaryText) && /需重练的句子/.test(summaryText), 'C 小结含正确率与错句清单', summaryText.slice(0, 40));
  const recRaw = await cdp.eval(`localStorage.getItem('byy_dictation_records')`);
  let rec = null; try { rec = JSON.parse(recRaw || '{}'); } catch (e) { rec = null; }
  const recKeys = rec ? Object.keys(rec) : [];
  assert(recKeys.length === 1 && rec[recKeys[0]].total >= 2, 'C 默写成绩写入 localStorage', JSON.stringify(rec).slice(0, 90));

  // D) 重练错句
  assert(await cdp.eval(clickHas('.dictSummary button', '重练错句')), 'D 点击「重练错句」');
  await sleep(400);
  const meta = await cdp.eval(`(document.querySelector('.dictMetaText')||{}).textContent||''`);
  assert(/重练/.test(meta), 'D 进入错句重练队列', meta);
  assert(await cdp.eval(`!!document.querySelector('.dictInput')`), 'D 重练首句可作答');

  // E) 切换难度为整句默写
  await cdp.eval(`(function(){var b=[].slice.call(document.querySelectorAll('.dictTools .segmented button')).find(function(x){return x.textContent.trim()==='整句默写'}); if(b)b.click(); return !!b;})()`);
  await sleep(400);
  const fullInfo = await cdp.eval(`(function(){
    var blanks=document.querySelectorAll('.dictBlank').length;
    var fixed=[].slice.call(document.querySelectorAll('.dictFixed')).map(function(x){return x.textContent}).join('');
    return JSON.stringify({blanks:blanks, fixed:fixed});
  })()`);
  const fi = JSON.parse(fullInfo);
  assert(fi.blanks >= 3, 'E 整句默写：整句只留首字其余留空', 'blanks=' + fi.blanks + ' fixed=' + fi.fixed);

  // 退出默写回到课文详情，且列表卡片显示默写记录
  await cdp.eval(`(function(){var b=document.querySelector('.dictHead .backBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(400);
  const backOk = await cdp.eval(`!!document.querySelector('.dictRecordLine')`);
  assert(backOk, 'F 退出默写回到课文详情，显示默写记录');

  const exceptions = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length;
  assert(exceptions === 0, 'G 全流程无 JS 异常', 'exceptions=' + exceptions);

  console.log('DICTATION_BROWSER_PASS: ' + (failures.length === 0 ? 'YES' : 'NO'));
  failures.forEach((f) => console.log('  FAIL ' + f));
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error(e); console.log('DICTATION_BROWSER_PASS: NO'); process.exit(1); });
