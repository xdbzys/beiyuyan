#!/usr/bin/env node
/**
 * 《背群英·文言版》v2 增量修复 —— 浏览器回归（QA / 严过关）
 *
 * 前置：chromium --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
 *         --remote-debugging-port=9222 --remote-allow-origins='*' \
 *         --user-data-dir=/tmp/qa-chrome-v2 --no-first-run --no-default-browser-check about:blank
 * 用法：node tests/regress-v2.mjs
 *
 * 重点 #5（本轮修复目标）：固定底栏遮挡滚动末行，给出三类可核对证据
 *   ① getBoundingClientRect() 与底栏 top 的数值对比（滚动到底）
 *   ② 「临时移除 .app padding-bottom」的对照实验 → 证明确由该修复生效
 *   ③ 滚动到底状态的截图 tests/shot-v2-bottom.png
 * 其余为 4 处改动的影响面复核：挂载 / 7 Tab / 答题流程 / 深浅色 /
 *   句式·出处·我的页 / 出处页 39 条含《扬州慢》 / 全程 0 JS 运行时错误。
 * 结论行：V2_BROWSER_PASS: YES | NO
 */
import fs from 'node:fs';

const CDP_HTTP = 'http://127.0.0.1:9222';
const FILE_URL = 'file:///workspace/\u80cc\u7fa4\u82f1\u6587\u8a00\u7248.html';
const SHOT = '/workspace/wenyan-recite/tests/shot-v2-bottom.png';

const failures = [];
function check(ok, label, detail) {
  console.log('  [' + (ok ? 'PASS' : 'FAIL') + '] ' + label + (detail ? '  ' + detail : ''));
  if (!ok) failures.push(label + ' → ' + detail);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 0;
    this.pending = new Map();
    this.events = [];
    this.ws.addEventListener('message', e => {
      let msg;
      try { msg = JSON.parse(e.data); } catch (err) { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error('CDP error: ' + JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  ready() {
    return new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
  }
  send(method, params) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      const timer = setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error('CDP 超时: ' + method)); }
      }, 15000);
      this.pending.get(id).resolve = v => { clearTimeout(timer); resolve(v); };
      this.pending.get(id).reject = e => { clearTimeout(timer); reject(e); };
      this.ws.send(JSON.stringify({ id: id, method, params: params || {} }));
    });
  }
  close() { try { this.ws.close(); } catch (e) { /* ignore */ } }
}

async function ev(cdp, expr) {
  const r = await cdp.send('Runtime.evaluate', {
    expression: expr, returnByValue: true, awaitPromise: true, userGesture: true
  });
  if (r.exceptionDetails) {
    throw new Error('EVAL 异常: ' + (r.exceptionDetails.text || '') + ' ' +
      JSON.stringify((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || ''));
  }
  return r.result && r.result.value;
}

async function waitFor(cdp, expr, timeout) {
  const limit = timeout || 8000;
  const t0 = Date.now();
  while (Date.now() - t0 < limit) {
    let v = false;
    try { v = await ev(cdp, '!!(' + expr + ')'); } catch (e) { /* 尚未就绪 */ }
    if (v) return true;
    await sleep(120);
  }
  return false;
}

function collectErrors(cdp) {
  const out = [];
  cdp.events.forEach(function (m) {
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails || {};
      out.push('未捕获异常: ' + (d.text || '') + ' ' + ((d.exception && d.exception.description) || ''));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      out.push('console.error: ' + (m.params.args || []).map(a =>
        a.value !== undefined ? String(a.value) : (a.description || a.type)).join(' '));
    } else if (m.method === 'Log.entryAdded' && m.params.entry && m.params.entry.level === 'error') {
      out.push('Log.error: ' + m.params.entry.text);
    }
  });
  return out;
}

/* 页面内测量：滚动到底后，最后一个 Q1 选项 / 末行导航按钮 与 底栏 top 的几何关系 */
const MEASURE = `JSON.stringify((function(){
  var app=document.querySelector('.app');
  var bar=document.querySelector('.tabbar');
  var opts=Array.from(document.querySelectorAll('.questionAreaWrap .options button'));
  var last=opts[opts.length-1];
  var nav=document.querySelector('.navButtons');
  var sc=document.scrollingElement||document.documentElement;
  var bR=bar?bar.getBoundingClientRect():null;
  var lR=last?last.getBoundingClientRect():null;
  var nR=nav?nav.getBoundingClientRect():null;
  return {
    vw:window.innerWidth, vh:window.innerHeight,
    scrollTop:Math.round(sc.scrollTop),
    maxScrollTop:Math.round(sc.scrollHeight-sc.clientHeight),
    appPaddingBottom:app?getComputedStyle(app).paddingBottom:null,
    tabbarTop:bR?Math.round(bR.top):null,
    tabbarBottom:bR?Math.round(bR.bottom):null,
    tabbarH:bR?Math.round(bR.height):null,
    optionCount:opts.length,
    lastOptionTop:lR?Math.round(lR.top):null,
    lastOptionBottom:lR?Math.round(lR.bottom):null,
    lastOptionText:last?(last.innerText||'').trim().slice(0,36):null,
    lastOptionGap:lR&&bR?Math.round(bR.top-lR.bottom):null,
    navBottom:nR?Math.round(nR.bottom):null,
    navGap:nR&&bR?Math.round(bR.top-nR.bottom):null
  };
})())`;

const SCROLL_BOTTOM = `(function(){var sc=document.scrollingElement||document.documentElement;
  sc.scrollTop=sc.scrollHeight; window.scrollTo(0,sc.scrollHeight);
  return Math.round(sc.scrollTop);})()`;

const ADD_OVERRIDE = `(function(){
  var st=document.createElement('style'); st.id='qa-no-pad';
  st.textContent='.app{padding-bottom:0 !important;}';
  document.head.appendChild(st);
  return getComputedStyle(document.querySelector('.app')).paddingBottom;})()`;

const DEL_OVERRIDE = `(function(){
  var st=document.getElementById('qa-no-pad'); if(st) st.remove();
  return getComputedStyle(document.querySelector('.app')).paddingBottom;})()`;

function printMeasure(tag, m) {
  console.log('  ' + tag + ': ' + JSON.stringify(m));
}

async function measureViewport(cdp, w, h, label, withControl, doShot) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile: false
  });
  await sleep(350);
  await ev(cdp, SCROLL_BOTTOM);
  await sleep(350);
  const m1 = JSON.parse(await ev(cdp, MEASURE));
  printMeasure(label + ' / 修复态(滚动到底)', m1);
  console.log('    → 最后选项 bottom=' + m1.lastOptionBottom + '  底栏 top=' + m1.tabbarTop +
    '  富余=' + m1.lastOptionGap + 'px   navButtons.bottom=' + m1.navBottom +
    '  富余=' + m1.navGap + 'px   padding-bottom=' + m1.appPaddingBottom);

  check(m1.optionCount === 4, label + ' Q1 四选一', String(m1.optionCount));
  check(m1.maxScrollTop > 0, label + ' 页面确实发生滚动（测量有效）', 'maxScrollTop=' + m1.maxScrollTop);
  check(m1.appPaddingBottom === '122px', label + ' .app padding-bottom 计算值 = 122px',
    String(m1.appPaddingBottom));
  check(m1.lastOptionBottom !== null && m1.lastOptionBottom <= m1.tabbarTop,
    label + ' 最后一个 Q1 选项不被底栏遮挡',
    'bottom=' + m1.lastOptionBottom + ' <= tabbar.top=' + m1.tabbarTop + '（富余 ' + m1.lastOptionGap + 'px）');
  check(m1.navBottom !== null && m1.navBottom <= m1.tabbarTop,
    label + ' 页面末行 navButtons 不被底栏遮挡',
    'bottom=' + m1.navBottom + ' <= tabbar.top=' + m1.tabbarTop + '（富余 ' + m1.navGap + 'px）');

  if (withControl) {
    const afterAdd = await ev(cdp, ADD_OVERRIDE);
    await ev(cdp, SCROLL_BOTTOM);
    await sleep(300);
    const m2 = JSON.parse(await ev(cdp, MEASURE));
    printMeasure(label + ' / 对照(注入 padding-bottom:0)', m2);
    console.log('    → 注入后 padding-bottom=' + afterAdd +
      '；最后选项 bottom=' + m2.lastOptionBottom + ' 底栏 top=' + m2.tabbarTop +
      ' 富余=' + m2.lastOptionGap + 'px（修复态为 ' + m1.lastOptionGap + 'px）' +
      '；navButtons.bottom=' + m2.navBottom +
      ' 超出底栏 ' + (m2.navBottom - m2.tabbarTop) + 'px');
    check(m2.lastOptionBottom > m2.tabbarTop || m2.navBottom > m2.tabbarTop,
      label + ' 对照实验有效：去掉 padding 后确实出现遮挡',
      'lastOption.bottom=' + m2.lastOptionBottom + ' / nav.bottom=' + m2.navBottom +
      ' vs tabbar.top=' + m2.tabbarTop);

    const afterDel = await ev(cdp, DEL_OVERRIDE);
    await ev(cdp, SCROLL_BOTTOM);
    await sleep(300);
    const m3 = JSON.parse(await ev(cdp, MEASURE));
    printMeasure(label + ' / 移除对照后(恢复修复态)', m3);
    check(afterDel === '122px' && m3.lastOptionBottom <= m3.tabbarTop && m3.navBottom <= m3.tabbarTop,
      label + ' 移除对照后恢复不遮挡',
      'padding=' + afterDel + ' lastOption.bottom=' + m3.lastOptionBottom +
      ' nav.bottom=' + m3.navBottom + ' tabbar.top=' + m3.tabbarTop);
  }

  if (doShot) {
    await ev(cdp, `(function(){var b=Array.from(document.querySelectorAll('button'))
      .find(function(x){return /知道了/.test(x.innerText||'');}); if(b)b.click(); return true;})()`);
    await sleep(200);
    await ev(cdp, SCROLL_BOTTOM);
    await sleep(250);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(SHOT, Buffer.from(shot.data, 'base64'));
    console.log('  截图证据: ' + SHOT + ' (' + fs.statSync(SHOT).size + ' bytes)');
  }
  return m1;
}

async function main() {
  const list = await (await fetch(CDP_HTTP + '/json/list')).json();
  const target = list.find(t => t.type === 'page');
  if (!target) throw new Error('未找到可用的 page target（Chromium CDP 9222 未就绪）');
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.ready();

  const line = '='.repeat(78);
  const dash = '-'.repeat(78);
  console.log(line);
  console.log('v2 增量修复 浏览器回归  |  QA 严过关  |  CDP ' + target.webSocketDebuggerUrl);
  console.log('目标: ' + FILE_URL);
  console.log(line);

  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Log.enable');
  cdp.events.length = 0;

  /* ---- 1. 加载、React 挂载、7 Tab ---- */
  console.log('\n[1] 加载成品 / React 挂载 / 7 Tab 渲染');
  console.log(dash);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 640, deviceScaleFactor: 1, mobile: false
  });
  await cdp.send('Page.navigate', { url: FILE_URL });
  const mounted = await waitFor(cdp,
    "document.getElementById('root') && document.getElementById('root').children.length > 0", 12000);
  const info = JSON.parse(await ev(cdp, `JSON.stringify({
    url: location.protocol + '//' + location.pathname,
    rootChildren: document.getElementById('root').children.length,
    rootHtmlLen: document.getElementById('root').innerHTML.length,
    title: document.title,
    theme: document.documentElement.getAttribute('data-theme'),
    tabCount: document.querySelectorAll('.tabbar button').length,
    tabLabels: Array.from(document.querySelectorAll('.tabbar .tabLabel')).map(x=>x.textContent.trim())
  })`));
  console.log('  ' + JSON.stringify(info));
  check(mounted && info.rootChildren > 0 && info.rootHtmlLen > 1000, 'React 挂载成功',
    'children=' + info.rootChildren + ' htmlLen=' + info.rootHtmlLen);
  check(info.url.indexOf('file:') === 0, 'file:// 直接打开', info.url);
  check(info.title === '背群英·文言版', '页面标题', info.title);
  check(info.tabCount === 7, 'TabBar 按钮数 = 7', String(info.tabCount));
  check(JSON.stringify(info.tabLabels) === JSON.stringify(
    ['背诵', '听读', '词库', '错词本', '句式', '出处', '我的']),
  '7 个 Tab 文案与 PRD 一致', info.tabLabels.join('/'));

  /* ---- 2. #5 底栏遮挡实测（核心） ---- */
  console.log('\n[2] #5 固定底栏不遮挡滚动末行 —— 数值 + 对照实验 + 截图');
  console.log(dash);
  await measureViewport(cdp, 390, 640, '390×640', true, true);
  console.log('  --- 第二种视口复测 ---');
  await measureViewport(cdp, 390, 844, '390×844', false, false);

  /* ---- 3. 答题流程 ---- */
  console.log('\n[3] 完整答题流程（Q1 判义项 → Q2 现代意思 → AnswerBox 解析区）');
  console.log(dash);
  await ev(cdp, "window.scrollTo(0,0); true");
  const q1Count = await ev(cdp, "document.querySelectorAll('.questionAreaWrap .options button').length");
  const stem = await ev(cdp, "(document.querySelector('.exampleCard')||{}).innerText || ''");
  console.log('  题干例句卡首行: ' + String(stem).split('\n').slice(0, 3).join(' / ').slice(0, 150));
  check(q1Count === 4, 'Q1 四选一', String(q1Count));
  await ev(cdp, "document.querySelectorAll('.questionAreaWrap .options button')[1].click(); true");
  const q2Ready = await waitFor(cdp, "document.querySelector('.q2Block')");
  check(q2Ready, 'Q1 作答后 Q2 出现', 'q2Block=' + q2Ready);
  const q2Count = await ev(cdp, "document.querySelectorAll('.q2Block .options button').length");
  check(q2Count === 4, 'Q2 四选一', String(q2Count));
  await ev(cdp, "document.querySelectorAll('.q2Block .options button')[2].click(); true");
  const ansReady = await waitFor(cdp, "document.querySelector('.answerBox')");
  check(ansReady, 'Q2 作答后 AnswerBox 出现', 'answerBox=' + ansReady);
  const ans = JSON.parse(await ev(cdp, `JSON.stringify({
    sections: Array.from(document.querySelectorAll('.answerBox .answerSection h4')).map(x=>x.textContent.trim()),
    exampleCards: document.querySelectorAll('.answerBox .exampleList > *').length,
    hasActions: !!document.querySelector('.answerBox .answerActions'),
    resultStrip: (document.querySelector('.resultStrip')||{}).textContent || ''
  })`));
  console.log('  解析区: ' + JSON.stringify(ans));
  check(ans.sections.length === 5, 'AnswerBox 五个区块', String(ans.sections.length));
  check(ans.exampleCards >= 3, '解析区含 ≥3 条例句', String(ans.exampleCards));
  check(ans.hasActions, 'answerActions 按钮组存在', '');

  /* ---- 4. 深浅色切换 ---- */
  console.log('\n[4] 深浅色切换');
  console.log(dash);
  const before = await ev(cdp, "document.documentElement.getAttribute('data-theme')");
  await ev(cdp, "document.querySelector('.themeBtn').click(); true");
  await sleep(300);
  const after = await ev(cdp, "document.documentElement.getAttribute('data-theme')");
  console.log('  data-theme: ' + before + ' → ' + after);
  check(before !== after, '深浅色切换生效', before + '→' + after);
  await ev(cdp, "document.querySelector('.themeBtn').click(); true");
  await sleep(250);

  /* ---- 5. 7 Tab 逐页渲染 + 出处页 39 条含《扬州慢》 ---- */
  console.log('\n[5] 7 个 Tab 逐页渲染 / 句式·出处·我的页 / 出处页来源清单');
  console.log(dash);
  const tabs = [
    ['背诵', '.learnPage'], ['听读', '.listenPage'], ['词库', '.libraryPage'],
    ['错词本', '.wrongPage'], ['句式', '.patternPage'], ['出处', '.sourcePage'], ['我的', '.mePage']
  ];
  for (let i = 0; i < tabs.length; i += 1) {
    const label = tabs[i][0], sel = tabs[i][1];
    const clicked = await ev(cdp, `(function(){
      var b=Array.from(document.querySelectorAll('.tabbar button'))
        .find(function(x){return x.innerText.trim().indexOf('${label}')>=0;});
      if(!b) return false; b.click(); return true;})()`);
    const ok = await waitFor(cdp, "document.querySelector('" + sel + "')", 5000);
    const len = await ev(cdp, "(document.querySelector('" + sel + "')||{innerText:''}).innerText.length");
    console.log('  ' + label.padEnd(5) + ' → ' + sel.padEnd(15) + ' 点击=' + clicked +
      ' 渲染=' + ok + ' 文本长度=' + len);
    check(clicked && ok && len > 20, 'Tab[' + label + '] 渲染', 'len=' + len);
  }

  await ev(cdp, `(function(){var b=Array.from(document.querySelectorAll('.tabbar button'))
    .find(function(x){return x.innerText.trim().indexOf('出处')>=0;}); if(b)b.click(); return true;})()`);
  await waitFor(cdp, "document.querySelector('.sourcePage')", 5000);
  await sleep(250);
  const src = JSON.parse(await ev(cdp, `JSON.stringify((function(){
    var p=document.querySelector('.sourcePage');
    return {
      sourceItems: p.querySelectorAll('.sourceItem').length,
      sourceGroups: p.querySelectorAll('.sourceGroup').length,
      header: (p.querySelector('.muted')||{}).textContent || '',
      sectionTitles: Array.from(p.querySelectorAll('.sectionTitle')).map(x=>x.textContent.trim()),
      hasYangzhou: (p.innerText||'').indexOf('扬州慢')>=0,
      yangzhouSnippet: (function(){
        var t=p.innerText||''; var i=t.indexOf('扬州慢');
        return i<0?'':t.slice(Math.max(0,i-14), i+40).replace(/\\n/g,' ');
      })()
    };})())`));
  console.log('  出处页: ' + JSON.stringify(src));
  check(src.sourceItems === 39, '出处页列出 39 条来源', String(src.sourceItems));
  check(/39 条来源/.test(src.header), '出处页页头显示 39 条来源', src.header);
  check(src.hasYangzhou, '出处页包含《扬州慢》', src.yangzhouSnippet);

  /* ---- 6. 全阶段 JS 运行时错误 ---- */
  console.log('\n[6] JS 运行时错误（全程收集）');
  console.log(dash);
  const errors = collectErrors(cdp);
  console.log('  错误条数 = ' + errors.length);
  errors.forEach(e => console.log('    ' + e));
  check(errors.length === 0, '0 个 JS 运行时错误', '共 ' + errors.length + ' 条');

  console.log('\n' + line);
  console.log('V2_BROWSER_PASS: ' + (failures.length === 0 ? 'YES' : 'NO') +
    '   失败项数=' + failures.length);
  console.log(dash);
  if (!failures.length) console.log('  （无）');
  else failures.forEach((f, i) => console.log('  ' + (i + 1) + '. ' + f));
  console.log(line);
  cdp.close();
  if (failures.length) process.exitCode = 1;
}

main().catch(function (e) {
  console.error('V2_BROWSER_ABORT: ' + (e && e.stack ? e.stack : e));
  process.exitCode = 1;
});
