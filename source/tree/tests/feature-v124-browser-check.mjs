#!/usr/bin/env node
/**
 * v1.24.0 本轮优化 —— 端到端浏览器实测（CDP / 无头 Chrome）。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/feature-v124-browser-check.mjs
 *
 * 覆盖：
 *  A) 错词本搜索：按字 / 例句 / 义译过滤，空态「没有匹配的错题」+「清空搜索」恢复。
 *  B) 课文列表：搜索篇名、筛出计数、「已默写」筛选按钮、清空筛选恢复全部。
 *  C) 课文点字：「本篇考点例句」区块、目标字 <mark> 高亮、义项与译文、「温习本篇这句」进入温习。
 *  D) 词条详情：「课内篇目 · 出现「X」的课文」区块，点篇名跳课文详情。
 *  E) 一轮作答后小结出现「重练本轮错题（N）」，点击进入本轮错题温习队列。
 * 结论行：FEATURE_V124_BROWSER_PASS: YES | NO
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
  const setVal = (sel, val) => ev(`(function(){var i=document.querySelector(${JSON.stringify(sel)}); if(!i) return false; var s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(i, ${JSON.stringify(val)}); i.dispatchEvent(new Event('input',{bubbles:true})); return true;})()`);
  const countOf = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
  const bodyText = () => ev(`document.body.textContent`);

  await cdp.send('Page.navigate', { url: FILE_URL });
  for (let i = 0; i < 40; i += 1) { await sleep(200); if (await countOf('.tabbar button') >= 6) break; }

  // 预置 2 条真实错题（unitId = wordId|senseId|senseId#eN），其余数据保持空白
  await ev(`(function(){
    try { localStorage.clear(); } catch (e) {}
    var now = Date.now();
    var items = [
      { key: 'bei|bei-s1|bei-s1#e1', wordId: 'bei', senseId: 'bei-s1', exampleId: 'bei-s1#e1', wordChar: '被', exampleText: '信而见疑，忠而被谤，能无怨乎？', wrongStep: 'Q2', ts: now, box: 1, due: now, wrongCount: 2 },
      { key: 'wang|wang-s1|wang-s1#e1', wordId: 'wang', senseId: 'wang-s1', exampleId: 'wang-s1#e1', wordChar: '王', exampleText: '王好战，请以战喻。', wrongStep: 'Q1', ts: now, box: 1, due: now, wrongCount: 1 }
    ];
    localStorage.setItem('wenyan_wrong_items', JSON.stringify(items));
    return true;
  })()`);
  await cdp.send('Page.reload');
  await sleep(1700);
  await ev(`(function(){var b=document.querySelector('.onboardingCard .navBtn'); if(b)b.click(); return !!b;})()`);
  await sleep(300);

  /* ---------------- A) 错词本搜索 ---------------- */
  await ev(clickHas('.tabbar button', '错词本'));
  await sleep(500);
  assert(await ev(`!!document.querySelector('.wrongPage')`), 'A1 进入错词本页');
  const nA0 = await countOf('.wrongPage .wrongItem');
  assert(nA0 === 2, 'A2 预置 2 条错题全部展示', 'n=' + nA0);
  await setVal('.wrongPage .searchInput', '谤');
  await sleep(300);
  const nA1 = await countOf('.wrongPage .wrongItem');
  assert(nA1 === 1, 'A3 搜「谤」只剩含该字的 1 条', 'n=' + nA1);
  const hitText = await ev(`(document.querySelector('.wrongPage .wrongItem')||{}).textContent||''`);
  assert(hitText.indexOf('谤') >= 0, 'A4 命中项确为含「谤」的例句');
  await setVal('.wrongPage .searchInput', 'zzzz');
  await sleep(300);
  assert((await countOf('.wrongPage .wrongItem')) === 0, 'A5 无匹配时不渲染错题');
  const emptyTitle = await ev(`(document.querySelector('.wrongPage .emptyState h3')||{}).textContent||''`);
  assert(emptyTitle === '没有匹配的错题', 'A6 空态标题为「没有匹配的错题」', emptyTitle);
  assert(await ev(clickText('.wrongPage .emptyState button', '清空搜索')), 'A7 空态提供「清空搜索」');
  await sleep(300);
  assert((await countOf('.wrongPage .wrongItem')) === 2, 'A8 清空搜索后恢复全部 2 条');
  assert((await ev(`document.querySelector('.wrongPage .searchInput').value`)) === '', 'A9 搜索框同步清空');

  /* ---------------- B) 课文列表搜索与筛选 ---------------- */
  await ev(clickHas('.tabbar button', '课文'));
  await sleep(600);
  assert(await ev(`!!document.querySelector('.textSearchBar .searchInput')`), 'B1 课文列表有搜索框');
  const allCards = await countOf('.textPage .textCard');
  assert(allCards >= 10, 'B2 高中篇目正常渲染', 'cards=' + allCards);
  assert(await ev(`!!document.querySelector('.textSearchBar .smallBtn')`), 'B3 有「已默写 N」筛选按钮');
  await setVal('.textSearchBar .searchInput', '劝学');
  await sleep(300);
  const nB1 = await countOf('.textPage .textCard');
  assert(nB1 === 1, 'B4 搜「劝学」只剩 1 篇', 'n=' + nB1);
  const b1Text = await ev(`(document.querySelector('.textPage .textCard')||{}).textContent||''`);
  assert(b1Text.indexOf('劝学') >= 0, 'B5 命中项是《劝学》');
  const metaText = await ev(`(document.querySelector('.textFilterMeta')||{}).textContent||''`);
  assert(/筛出\s*1\s*\/\s*\d+\s*篇/.test(metaText), 'B6 筛选元信息显示筛出数量', metaText.replace(/\s+/g, ' ').slice(0, 30));
  assert(await ev(clickHas('.textFilterMeta button', '清空筛选')), 'B7 点「清空筛选」');
  await sleep(300);
  const nB2 = await countOf('.textPage .textCard');
  assert(nB2 >= allCards && nB2 >= 30, 'B8 清空后恢复全部篇目（含初中）', 'n=' + nB2);
  assert((await ev(`document.querySelector('.textSearchBar .searchInput').value`)) === '', 'B9 清空后搜索框为空');

  /* ---------------- C) 课文点字 → 本篇考点例句 ---------------- */
  await setVal('.textSearchBar .searchInput', '劝学');
  await sleep(300);
  await ev(`(function(){var c=document.querySelector('.textPage .textCard'); if(c)c.click(); return !!c;})()`);
  await sleep(600);
  assert(await ev(`!!document.querySelector('.textPage .textPara')`), 'C1 进入《劝学》篇目详情');
  const totalMarks = await countOf('.textPage .txtMark');
  assert(totalMarks >= 3, 'C2 正文有可点的考点字', 'marks=' + totalMarks);
  let hitCtx = false, tried = 0;
  for (let i = 0; i < Math.min(totalMarks, 18); i += 1) {
    await ev(`(function(){var bs=document.querySelectorAll('.textPage .txtMark'); if(bs[${i}]){bs[${i}].click(); return true;} return false;})()`);
    await sleep(150);
    tried += 1;
    if (await ev(`!!document.querySelector('.pickContext')`)) { hitCtx = true; break; }
  }
  assert(hitCtx, 'C3 点字后出现「本篇考点例句」区块', 'tried=' + tried);
  assert(await ev(`!!document.querySelector('.pickContext .pickMark')`), 'C4 例句中目标字用 <mark> 高亮');
  const ctxText = await ev(`(document.querySelector('.pickContext')||{}).textContent||''`);
  assert(/本篇考点例句/.test(ctxText) && /义项/.test(ctxText) && /译：/.test(ctxText), 'C5 区块含标题 / 义项 / 译文', ctxText.replace(/\s+/g, ' ').slice(0, 46));
  assert(await ev(clickHas('.pickContextActions button', '温习本篇这句')), 'C6 点「温习本篇这句」');
  await sleep(700);
  assert(await ev(`!!document.querySelector('.reviewScreenHead') || !!document.querySelector('.questionBlock')`), 'C7 进入单句温习界面');
  await ev(clickHas('button', '退出'));
  await sleep(600);

  /* ---------------- E) 一轮做错 → 小结「重练本轮错题」 ---------------- */
  await ev(clickHas('.tabbar button', '背诵'));
  await sleep(800);
  // 切到「错词本」词库：队列即全部错题（预置 2 条），可以很快走完一轮到达小结
  const switched = await ev(`(function(){var bs=[].slice.call(document.querySelectorAll('.segmented button')).find(function(x){return x.textContent.indexOf('错词本')>=0}); if(bs){bs.click(); return true;} return false;})()`);
  assert(switched, 'E0 切到「错词本」词库');
  await sleep(800);
  let reachedSummary = false;
  let ensuredWrong = false;
  for (let k = 0; k < 16; k += 1) {
    if (await ev(`!!document.querySelector('.summaryPanel')`)) { reachedSummary = true; break; }
    if (await ev(`!!document.querySelector('.questionBlock .options button')`)) {
      await ev(`document.querySelectorAll('.questionBlock .options button')[0].click()`);
      await sleep(160);
    }
    if (await ev(`!!document.querySelector('.q2Block .options button')`)) {
      await ev(`document.querySelectorAll('.q2Block .options button')[0].click()`);
      await sleep(280);
    }
    if (!ensuredWrong && await ev(`!!document.querySelector('.answerFeedback')`)) {
      const fb = await ev(`document.querySelector('.answerFeedback').textContent`);
      if (/回答正确|判对/.test(fb)) {
        const clicked = await ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).find(function(x){return x.textContent.trim()==='手滑改判'}); if(b){b.click();return true;} return false;})()`);
        if (clicked) { ensuredWrong = true; await sleep(200); }
      } else if (/回答有误/.test(fb)) {
        ensuredWrong = true;
      }
    }
    await ev(`(function(){
      var b=document.querySelector('.nextBtn');
      if(b){b.click(); return true;}
      var c=[].slice.call(document.querySelectorAll('button')).find(function(x){return /下一题|完成本轮/.test(x.textContent)});
      if(c){c.click(); return true;}
      return false;
    })()`);
    await sleep(300);
  }
  if (!reachedSummary) reachedSummary = await ev(`!!document.querySelector('.summaryPanel')`);
  assert(reachedSummary, 'E1 连续作答后进入本轮小结');
  const sumText = await ev(`(document.querySelector('.summaryPanel')||{}).textContent||''`);
  assert(/本轮完成/.test(sumText), 'E2 小结显示本轮完成', sumText.replace(/\s+/g, ' ').slice(0, 36));
  const wrongBtnTxt = await ev(`(function(){var b=[].slice.call(document.querySelectorAll('.summaryActions button')).find(function(x){return x.textContent.indexOf('重练本轮错题')>=0}); return b ? b.textContent.replace(/\\s+/g,' ').trim() : '';})()`);
  assert(/重练本轮错题（\d+）/.test(wrongBtnTxt), 'E3 小结出现「重练本轮错题（N）」', wrongBtnTxt || 'none');
  if (wrongBtnTxt) {
    await ev(`(function(){var b=[].slice.call(document.querySelectorAll('.summaryActions button')).find(function(x){return x.textContent.indexOf('重练本轮错题')>=0}); if(b)b.click(); return !!b;})()`);
    await sleep(700);
    assert(await ev(`!!document.querySelector('.reviewScreenHead')`), 'E4 进入本轮错题温习界面');
    assert(await ev(`!!document.querySelector('.questionBlock')`), 'E5 温习界面立即出题');
    await ev(clickHas('button', '退出'));
    await sleep(600);
  }

  /* ---------------- D) 词条详情「课内篇目」 ---------------- */
  await ev(clickHas('.tabbar button', '词库'));
  await sleep(700);
  await setVal('.libraryPage .searchInput', '被');
  await sleep(550);
  const opened = await ev(`(function(){
    var cs=[].slice.call(document.querySelectorAll('.libraryPage .wordCardItem'));
    var c=cs.find(function(x){var b=x.querySelector('.wordCharBox'); return b && b.textContent.trim()==='被';});
    if(c){c.click(); return true;} return false;
  })()`);
  assert(opened, 'D1 词库搜到并打开「被」词条');
  await sleep(600);
  assert(await ev(`!!document.querySelector('.inTextsBox')`), 'D2 词条详情出现「课内篇目」区块');
  const boxT = await ev(`(document.querySelector('.inTextsBox')||{}).textContent||''`);
  assert(/课内篇目/.test(boxT) && /出现「被」/.test(boxT), 'D3 区块标明出现「被」的课文', boxT.replace(/\s+/g, ' ').slice(0, 44));
  const textLinks = await countOf('.inTextsBox .patternTag');
  assert(textLinks >= 1, 'D4 列出含该字的课文篇名', 'n=' + textLinks);
  assert(await ev(`(function(){var b=document.querySelector('.inTextsBox .patternTag'); if(b){b.click(); return true;} return false;})()`), 'D5 点篇名可跳转');
  await sleep(800);
  assert(await ev(`!!document.querySelector('.textPage .textPara')`), 'D6 跳转到该篇课文详情');
  assert((await bodyText()).indexOf('被') >= 0, 'D7 跳转后正文可见');

  const exceptions = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length;
  const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params.entry.level === 'error').length;
  assert(exceptions === 0, '全程无 JS 异常', 'exceptions=' + exceptions);
  assert(logErrors === 0, '全程无 console error', 'errors=' + logErrors);

  console.log('FEATURE_V124_BROWSER_PASS: ' + (failures.length === 0 ? 'YES' : 'NO'));
  failures.forEach((f) => console.log('  FAIL ' + f));
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error(e); console.log('FEATURE_V124_BROWSER_PASS: NO'); process.exit(1); });
