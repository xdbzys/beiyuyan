#!/usr/bin/env node
/**
 * 《背群英·文言版》浏览器实测（QA / 严过关）
 * 用法：
 *   1) 先启动：chromium --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
 *        --remote-debugging-port=9222 --remote-allow-origins='*' --user-data-dir=/tmp/qa-chrome-profile about:blank
 *   2) node tests/browser-check.mjs
 *
 * 用 CDP（Node 22 全局 WebSocket，无需 puppeteer）打开 file:// 成品：
 *   - 断言 React 挂载、#root 非空、7 个 Tab 渲染
 *   - 走通一次完整答题流程（Q1 选义项 → Q2 答现代意思 → AnswerBox 解析区）
 *   - 切换深浅色、逐页切换 7 个 Tab
 *   - 加载前注入 speechSynthesis=undefined 实测 TTS 降级不抛错
 *   - 全程收集 Runtime.exceptionThrown / console.error / Log.error
 * 结论行：BROWSER_PASS: YES | NO
 */
const CDP_HTTP = 'http://127.0.0.1:9222';
const FILE_URL = 'file:///workspace/\u80cc\u7fa4\u82f1\u6587\u8a00\u7248.html';

const failures = [];
const notes = [];
function assert(cond, name, detail) {
  if (!cond) failures.push(name + ' → ' + detail);
  console.log('  [' + (cond ? 'PASS' : 'FAIL') + '] ' + name + (detail ? '  ' + detail : ''));
}
const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 0;
    this.pending = new Map();
    this.events = [];
    this.ws.addEventListener('message', (e) => {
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
      this.pending.get(id).resolve = (v) => { clearTimeout(timer); resolve(v); };
      this.pending.get(id).reject = (e) => { clearTimeout(timer); reject(e); };
      this.ws.send(JSON.stringify({ id: id, method: method, params: params || {} }));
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
      JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description || ''));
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

function collectErrors(cdp, phase) {
  const out = [];
  cdp.events.forEach(function (m) {
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails || {};
      out.push('[' + phase + '] 未捕获异常: ' + (d.text || '') + ' ' +
        ((d.exception && d.exception.description) || ''));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      out.push('[' + phase + '] console.error: ' + (m.params.args || []).map(function (a) {
        return a.value !== undefined ? String(a.value) : (a.description || a.type);
      }).join(' '));
    } else if (m.method === 'Log.entryAdded' && m.params.entry && m.params.entry.level === 'error') {
      out.push('[' + phase + '] Log.error: ' + m.params.entry.text);
    }
  });
  return out;
}

async function main() {
  const list = await (await fetch(CDP_HTTP + '/json/list')).json();
  const target = list.find(function (t) { return t.type === 'page'; });
  if (!target) throw new Error('未找到可用的 page target');
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.ready();

  const line = '='.repeat(78);
  const dash = '-'.repeat(78);
  console.log(line);
  console.log('浏览器实测  |  QA 严过关  |  CDP ' + target.webSocketDebuggerUrl);
  console.log('目标: ' + FILE_URL);
  console.log(line);

  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Log.enable');

  /* ---- 1. 加载与 React 挂载 ---- */
  console.log('\n[1] 加载成品并确认 React 挂载');
  console.log(dash);
  await cdp.send('Page.navigate', { url: FILE_URL });
  const mounted = await waitFor(cdp, "document.getElementById('root') && document.getElementById('root').children.length > 0", 12000);
  const rootInfo = await ev(cdp, `JSON.stringify({
    url: location.protocol + '//' + location.pathname,
    rootChildren: document.getElementById('root').children.length,
    rootHtmlLen: document.getElementById('root').innerHTML.length,
    title: document.title,
    hasSpeechSynthesis: typeof window.speechSynthesis,
    hasUtterance: typeof window.SpeechSynthesisUtterance,
    theme: document.documentElement.getAttribute('data-theme'),
    tabCount: document.querySelectorAll('.tabbar button').length,
    tabLabels: Array.from(document.querySelectorAll('.tabbar .tabLabel')).map(x=>x.textContent.trim()),
    bodyTextLen: document.body.innerText.length
  })`);
  console.log('  ' + rootInfo);
  const info = JSON.parse(rootInfo);
  assert(mounted && info.rootChildren > 0 && info.rootHtmlLen > 1000, '#root 挂载成功',
    'children=' + info.rootChildren + ' htmlLen=' + info.rootHtmlLen);
  assert(info.url.indexOf('file:') === 0, 'file:// 直接打开', info.url);
  assert(info.title === '背群英·文言版', '页面标题', info.title);
  assert(info.tabCount === 6, 'TabBar 按钮数 = 6（听读已删除）', String(info.tabCount));
  assert(JSON.stringify(info.tabLabels) === JSON.stringify(['背诵', '词库', '错词本', '句式', '出处', '我的']),
    '6 个 Tab 文案一致', info.tabLabels.join('/'));

  /* ---- 2. 答题流程 ---- */
  console.log('\n[2] 完整答题流程（Q1 选义项 → Q2 现代意思 → AnswerBox 解析区）');
  console.log(dash);
  const q1Count = await ev(cdp, "document.querySelectorAll('.questionAreaWrap .options button').length");
  const stem = await ev(cdp, `(document.querySelector('.exampleCard')||{}).innerText || ''`);
  console.log('  题干例句卡首行: ' + String(stem).split('\n').slice(0, 3).join(' / ').slice(0, 160));
  console.log('  Q1 选项数 = ' + q1Count);
  assert(q1Count === 4, 'Q1 四选一', String(q1Count));
  await ev(cdp, "document.querySelectorAll('.questionAreaWrap .options button')[1].click(); true");
  const q2Ready = await waitFor(cdp, "document.querySelector('.q2Block')");
  console.log('  Q1 作答后 Q2 出现 = ' + q2Ready);
  assert(q2Ready, 'Q1 判定后滑入 Q2', 'q2Block=' + q2Ready);
  const q2Count = await ev(cdp, "document.querySelectorAll('.q2Block .options button').length");
  console.log('  Q2 选项数 = ' + q2Count);
  assert(q2Count === 4, 'Q2 四选一', String(q2Count));
  await ev(cdp, "document.querySelectorAll('.q2Block .options button')[2].click(); true");
  const answerReady = await waitFor(cdp, "document.querySelector('.answerBox')");
  console.log('  Q2 作答后 AnswerBox 出现 = ' + answerReady);
  assert(answerReady, '判定后展开解析区', 'answerBox=' + answerReady);
  const ans = await ev(cdp, `JSON.stringify({
    sections: Array.from(document.querySelectorAll('.answerBox .answerSection h4')).map(x=>x.textContent.trim()),
    exampleCards: document.querySelectorAll('.answerBox .exampleList > *').length,
    hasActions: !!document.querySelector('.answerBox .answerActions'),
    resultStrip: (document.querySelector('.resultStrip')||{}).textContent || '',
    gloss: (document.querySelector('.answerHead h3')||{}).textContent || ''
  })`);
  console.log('  解析区: ' + ans);
  const ansObj = JSON.parse(ans);
  assert(ansObj.sections.length === 5, 'AnswerBox 五个区块', '实际 ' + ansObj.sections.length + ' 个: ' + ansObj.sections.join(' | '));
  assert(ansObj.exampleCards >= 3, '解析区展开该义项 ≥3 条例句', '实际 ' + ansObj.exampleCards);
  assert(ansObj.hasActions, 'answerActions 按钮组存在', '');
  assert(/得分\s*\d\/2/.test(ansObj.resultStrip), '两问计分条显示', ansObj.resultStrip.trim());

  /* ---- 3. 深浅色切换 ---- */
  console.log('\n[3] 深浅色切换');
  console.log(dash);
  const before = await ev(cdp, "document.documentElement.getAttribute('data-theme')");
  await ev(cdp, "document.querySelector('.themeBtn').click(); true");
  await sleep(250);
  const after = await ev(cdp, "document.documentElement.getAttribute('data-theme')");
  console.log('  data-theme: ' + before + ' → ' + after);
  assert(before !== after, '深浅色切换生效', before + '→' + after);
  await ev(cdp, "document.querySelector('.themeBtn').click(); true");
  await sleep(200);
  console.log('  已切回 ' + (await ev(cdp, "document.documentElement.getAttribute('data-theme')")));

  /* ---- 4. 6 个 Tab 逐页渲染 ---- */
  console.log('\n[4] 6 个 Tab 逐页渲染（点击 → 校验根容器 → 检查异常）');
  console.log(dash);
  const tabs = [
    ['背诵', '.learnPage'], ['词库', '.libraryPage'],
    ['错词本', '.wrongPage'], ['句式', '.patternPage'], ['出处', '.sourcePage'], ['我的', '.mePage']
  ];
  for (let i = 0; i < tabs.length; i += 1) {
    const label = tabs[i][0], sel = tabs[i][1];
    const clicked = await ev(cdp, `(function(){
      var b=Array.from(document.querySelectorAll('.tabbar button')).find(function(x){return x.innerText.trim().indexOf('${label}')>=0;});
      if(!b) return false; b.click(); return true; })()`);
    const ok = await waitFor(cdp, "document.querySelector('" + sel + "')", 5000);
    const textLen = await ev(cdp, `(document.querySelector('${sel}')||{innerText:''}).innerText.length`);
    console.log('  ' + label.padEnd(5) + ' → ' + sel.padEnd(15) +
      ' 点击=' + clicked + ' 渲染=' + ok + ' 可见文本长度=' + textLen);
    assert(clicked && ok && textLen > 20, 'Tab[' + label + '] 渲染', 'sel=' + sel + ' ok=' + ok + ' len=' + textLen);
  }
  // 逐页点击后等待 React 重渲染，再抽查页内真实元素（不能在同一条 evaluate 里连点连查）
  const extraChecks = [
    ['词库', '.libraryPage', '.libraryPage .wordCardItem'],
    ['句式', '.patternPage', '.patternPage .patternSection'],
    ['出处', '.sourcePage', '.sourcePage .sourceGroup'],
    ['我的', '.mePage', '.mePage .meStatGrid > *']
  ];
  let extraOk = 0;
  for (let i = 0; i < extraChecks.length; i += 1) {
    const label = extraChecks[i][0], root = extraChecks[i][1], item = extraChecks[i][2];
    await ev(cdp, `(function(){var b=Array.from(document.querySelectorAll('.tabbar button')).find(function(x){return x.innerText.trim().indexOf('${label}')>=0;}); if(b)b.click(); return true;})()`);
    const ready = await waitFor(cdp, "document.querySelector('" + root + "')", 5000);
    const n = await ev(cdp, "document.querySelectorAll('" + item + "').length");
    console.log('  ' + label + ' → ' + item + ' = ' + n + ' 个（渲染=' + ready + '）');
    if (ready && n >= 1) extraOk += 1;
  }
  assert(extraOk === extraChecks.length, '词库/句式/出处/我的页均有实际内容',
    '通过 ' + extraOk + '/' + extraChecks.length + ' 页');

  /* ---- 5. 常规阶段 JS 运行时错误 ---- */
  console.log('\n[5] JS 运行时错误收集（常规流程）');
  console.log(dash);
  const normalErrors = collectErrors(cdp, '常规');
  console.log('  错误条数 = ' + normalErrors.length);
  normalErrors.forEach(function (e) { console.log('    ' + e); });
  assert(normalErrors.length === 0, '常规流程无 JS 运行时错误', '共 ' + normalErrors.length + ' 条');

  /* ---- 6. 听读已删除校验 ---- */
  console.log('\n[6] 听读功能删除校验（无 听读 Tab、无 Listen* 页面、6 个 Tab 正常挂载）');
  console.log(dash);
  const noListen = await ev(cdp, `(function(){
    var hasListenTab = Array.from(document.querySelectorAll('.tabbar button')).some(function(x){return x.innerText.trim().indexOf('听读')>=0;});
    var hasListenPage = !!document.querySelector('.listenPage');
    var tabCount = document.querySelectorAll('.tabbar button').length;
    return JSON.stringify({ hasListenTab: hasListenTab, hasListenPage: hasListenPage, tabCount: tabCount });
  })()`);
  const nl = JSON.parse(noListen);
  console.log('  ' + noListen);
  assert(!nl.hasListenTab, 'TabBar 不再含「听读」', 'hasListenTab=' + nl.hasListenTab);
  assert(!nl.hasListenPage, '不存在 .listenPage', 'hasListenPage=' + nl.hasListenPage);
  assert(nl.tabCount === 6, 'Tab 数 = 6', 'tabCount=' + nl.tabCount);
  const listenErrors = collectErrors(cdp, '听读删除');
  console.log('  听读删除阶段错误条数 = ' + listenErrors.length);
  listenErrors.forEach(function (e) { console.log('    ' + e); });
  assert(listenErrors.length === 0, '听读删除后无 JS 运行时错误', '共 ' + listenErrors.length + ' 条');

  /* ---- 结论 ---- */
  console.log('\n' + line);
  console.log('BROWSER_PASS: ' + (failures.length === 0 ? 'YES' : 'NO'));
  console.log('失败项（' + failures.length + '）');
  console.log(dash);
  if (!failures.length) console.log('  （无）');
  else failures.forEach(function (f, i) { console.log('  ' + (i + 1) + '. ' + f); });
  if (notes.length) { console.log('提示:'); notes.forEach(function (n) { console.log('  - ' + n); }); }
  console.log(line);
  cdp.close();
  if (failures.length) process.exitCode = 1;
}

main().catch(function (e) {
  console.error('BROWSER_CHECK_ABORT: ' + (e && e.stack ? e.stack : e));
  process.exitCode = 1;
});
