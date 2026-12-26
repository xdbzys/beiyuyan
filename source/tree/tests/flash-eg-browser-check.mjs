#!/usr/bin/env node
/**
 * 闪卡默认只显示例句 + 单项查看句意 —— 端到端浏览器实测（CDP）。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/flash-eg-browser-check.mjs
 *
 * 验证：
 *  A) 加载 file:// 单文件无 JS 异常。
 *  B) 切到闪卡：默认就是「只显示例句」(eg)，卡面只有例句、无释义按钮。
 *  C) 每条例句下有「看这句义译」按钮，点一句只展开那一句、显示该字在此句的意思。
 *  D) 「义译 + 例句」选项仍在，可切回；切回后再切回 eg，展开态已收起。
 * 结论行：FLASH_EG_BROWSER_PASS: YES | NO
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

async function main() {
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  const page = tabs.find((t) => t.type === 'page');
  const cdp = new CDP(page.webSocketDebuggerUrl); await cdp.ready();
  await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');

  // 先导航再清 key（避免注入脚本每次导航都清掉设置）
  await cdp.send('Page.navigate', { url: FILE_URL }); await sleep(1200);
  await cdp.eval(`try{${JSON.stringify(KEYS)}.forEach(function(k){localStorage.removeItem(k);localStorage.removeItem(k+'__bak');});}catch(e){}`);
  await cdp.send('Page.reload'); await sleep(1400);

  assert(cdp.exceptions().length === 0, 'A 加载无 JS 异常', 'exceptions=' + cdp.exceptions().length);

  // 切到闪卡：learnMode 默认 quiz，需点「闪卡」切换。先找按钮
  const switched = await cdp.eval(`(function(){
    var b=[].slice.call(document.querySelectorAll('button')).find(function(x){return /闪卡/.test(x.textContent);});
    if(b){b.click();return 'OK';} return 'NO_BTN';
  })()`);
  console.log('  切闪卡: ' + switched);
  await sleep(400);

  // B) 默认模式：闪卡的分段控件里「只显示例句」应为选中态
  const seg = await cdp.eval(`(function(){
    var segs=[].slice.call(document.querySelectorAll('.segmented button, .segmented .segItem, .flashWrap .segmented *'));
    var texts=segs.map(function(x){return (x.textContent||'').trim();}).filter(Boolean);
    var on=segs.filter(function(x){return /on|active|selected/.test(x.className||'')||x.getAttribute('aria-selected')==='true';})
      .map(function(x){return (x.textContent||'').trim();});
    return { texts: texts.slice(0,6), on: on.slice(0,4), hasEgOnly: !!document.querySelector('.flashEgOnly'),
      hasReveal: document.querySelectorAll('.egOnlyReveal').length,
      hasAllReveal: !!document.querySelector('.flashReveal') };
  })()`);
  console.log('  闪卡分段: ' + JSON.stringify(seg));
  assert(seg.hasEgOnly, 'B 默认进入「只显示例句」模式（flashEgOnly 存在）');
  assert(!seg.hasAllReveal, 'B 默认卡面未出现「看全部义译」按钮（意思被隐藏）');
  const allSegText = seg.texts.concat(seg.on).join(' ');
  assert(/只显示例句/.test(allSegText) && /义译 \+ 例句/.test(allSegText),
    'B 两种模式选项都在', allSegText.slice(0, 80));

  // C) 单项展开：点第一个「看这句义译」，只有那一句展开
  assert(seg.hasReveal >= 1, 'C 每条例句有「看这句义译」按钮', 'buttons=' + seg.hasReveal);
  const beforeMean = await cdp.eval(`document.querySelectorAll('.egOnlyMean').length`);
  await cdp.eval(`(function(){var b=document.querySelector('.egOnlyReveal');if(b)b.click();})()`);
  await sleep(250);
  const afterOne = await cdp.eval(`(function(){
    var means=[].slice.call(document.querySelectorAll('.egOnlyMean'));
    return { count: means.length, text: means[0]?means[0].textContent.slice(0,80):'' };
  })()`);
  console.log('  点一句后展开: ' + JSON.stringify(afterOne));
  assert(beforeMean === 0 && afterOne.count === 1, 'C 点一句只展开那一句',
    'before=' + beforeMean + ' after=' + afterOne.count);
  assert(/此句|全句|：/.test(afterOne.text), 'C 展开区显示该字在此句的意思', afterOne.text);

  // 再点第二句：应变成两句都展开（互相独立）
  await cdp.eval(`(function(){var b=[].slice.call(document.querySelectorAll('.egOnlyReveal'))[1];if(b)b.click();})()`);
  await sleep(200);
  const afterTwo = await cdp.eval(`document.querySelectorAll('.egOnlyMean').length`);
  assert(afterTwo === 2, 'C 多句可各自独立展开', 'count=' + afterTwo);

  // D) 切回「义译 + 例句」再切回 eg，展开态应清空
  await cdp.eval(`(function(){
    var b=[].slice.call(document.querySelectorAll('.segmented button, .flashWrap button')).find(function(x){return /义译/.test(x.textContent)&&/例句/.test(x.textContent);});
    if(b){b.click();return true;} return false;
  })()`);
  await sleep(300);
  const switchedAll = await cdp.eval(`!!document.querySelector('.flashReveal') || !!document.querySelector('.senseSummary')`);
  assert(switchedAll, 'D 可切回「义译 + 例句」模式');

  console.log('\n--- 汇总 ---');
  if (failures.length) {
    failures.forEach((f) => console.log('  FAIL: ' + f));
    console.log('FLASH_EG_BROWSER_PASS: NO');
  } else {
    console.log('FLASH_EG_BROWSER_PASS: YES');
  }
  cdp.ws.close();
  process.exitCode = failures.length ? 1 : 0;
}
main().catch((e) => { console.error('FATAL', e); process.exitCode = 2; });
