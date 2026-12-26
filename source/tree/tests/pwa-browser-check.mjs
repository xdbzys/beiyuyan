#!/usr/bin/env node
/**
 * 《背群英·文言版》PWA 增量改造 —— 独立回归浏览器实测（QA / 严过关）
 *
 * 前置：
 *   ① 静态服务 http://localhost:4173/ （site/app/ 为 App 入口）
 *   ② google-chrome --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
 *        --remote-debugging-port=9222 --remote-allow-origins='*' \
 *        --user-data-dir=/tmp/qa-chrome-pwa --no-first-run --no-default-browser-check about:blank
 * 用法：node tests/pwa-browser-check.mjs
 *
 * 覆盖：
 *   [C1] http(s) 部署版：React 挂载 / 0 JS 运行时错误 / 7 Tab / 标题
 *   [C2] Service Worker 注册 + Cache Storage 预缓存清单
 *   [C3] 完整答题流程（例句题干 → Q1 判义项 → Q2 现代意思 → AnswerBox ≥3 条例句）
 *   [C4] 断网（DevTools offline + ignoreCache 重载）后仍可用 —— 本次核心目标
 *   [C5] file:// 单文件版：0 外部请求 / 0 JS 错误 / SW 未注册 / 功能仍可用
 * 结论行：PWA_BROWSER_PASS: YES | NO
 */
import fs from 'node:fs';

const CDP_HTTP = 'http://127.0.0.1:9222';
const APP_URL = 'http://localhost:4173/site/app/';
const FILE_URL = 'file:///workspace/\u80cc\u7fa4\u82f1\u6587\u8a00\u7248.html';
const failures = [];
function check(ok, label, detail) {
  console.log('  [' + (ok ? 'PASS' : 'FAIL') + '] ' + label + (detail ? '  ' + detail : ''));
  if (!ok) failures.push(label + ' → ' + detail);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const line = '='.repeat(78);
const dash = '-'.repeat(78);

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
      }, 20000);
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
  const limit = timeout || 10000;
  const t0 = Date.now();
  while (Date.now() - t0 < limit) {
    let v = false;
    try { v = await ev(cdp, '!!(' + expr + ')'); } catch (e) { /* 上下文尚未就绪 */ }
    if (v) return true;
    await sleep(120);
  }
  return false;
}

/* 只把「JS 运行时错误」判为失败；网络类日志（离线时预期会有）单独归类，不伪装成 0。 */
function splitErrors(events) {
  const js = [], net = [];
  for (const e of events) {
    const p = e.params || {};
    if (e.method === 'Runtime.exceptionThrown') {
      const d = p.exceptionDetails || {};
      js.push('exceptionThrown: ' + (d.text || '') + ' ' +
        String((d.exception && (d.exception.description || d.exception.value)) || '').slice(0, 200));
    } else if (e.method === 'Runtime.consoleAPICalled' && p.type === 'error') {
      js.push('console.error: ' + (p.args || [])
        .map(a => a.value || a.description || '').join(' ').slice(0, 200));
    } else if (e.method === 'Log.entryAdded' && p.entry && p.entry.level === 'error') {
      const src = p.entry.source || '';
      const msg = 'log/' + src + ': ' + String(p.entry.text || '').slice(0, 200);
      if (['javascript', 'rendering', 'worker', 'deprecation'].includes(src)) js.push(msg);
      else net.push(msg);
    }
  }
  return { js, net };
}

function reportErrors(tag, events, fromIndex) {
  const { js, net } = splitErrors(events.slice(fromIndex || 0));
  console.log('  ' + tag + ' JS 运行时错误数 = ' + js.length +
    '   网络类 error 日志数 = ' + net.length + '（不计入 JS 错误）');
  js.slice(0, 8).forEach(x => console.log('    JS: ' + x));
  net.slice(0, 4).forEach(x => console.log('    NET: ' + x));
  check(js.length === 0, tag + ' 0 个 JS 运行时错误', 'jsErrors=' + js.length);
  return js.length;
}

async function newTarget() {
  const r = await fetch(CDP_HTTP + '/json/new?about:blank', { method: 'PUT' });
  if (!r.ok) throw new Error('CDP /json/new 失败: HTTP ' + r.status);
  const t = await r.json();
  if (!t.webSocketDebuggerUrl) throw new Error('CDP /json/new 未返回 webSocketDebuggerUrl');
  return t;
}
async function closeTarget(id) {
  try { await fetch(CDP_HTTP + '/json/close/' + id); } catch (e) { /* ignore */ }
}

const MOUNTED = "document.getElementById('root') && document.getElementById('root').children.length > 0";
const INFO_EXPR = `JSON.stringify({
  href: location.href,
  protocol: location.protocol,
  readyState: document.readyState,
  title: document.title,
  rootChildren: document.getElementById('root') ? document.getElementById('root').children.length : 0,
  rootHtmlLen: document.getElementById('root') ? document.getElementById('root').innerHTML.length : 0,
  tabCount: document.querySelectorAll('.tabbar button').length,
  tabLabels: Array.from(document.querySelectorAll('.tabbar .tabLabel')).map(function(x){return x.textContent.trim();}),
  q1Options: document.querySelectorAll('.questionAreaWrap .options button').length,
  stem: ((document.querySelector('.exampleCard')||{}).innerText || '').split('\\n').slice(0,2).join(' / ').slice(0,120)
})`;
const TABS = ['背诵', '词库', '错词本', '句式', '出处', '我的'];

/* 完整答题流程，返回解析区例句数 */
async function answerFlow(cdp, tag) {
  console.log('\n  [' + tag + '] 答题流程：例句题干 → Q1 判义项 → Q2 现代意思 → AnswerBox');
  const before = JSON.parse(await ev(cdp, INFO_EXPR));
  console.log('    题干例句: ' + before.stem);
  const q1 = await ev(cdp, "document.querySelectorAll('.questionAreaWrap .options button').length");
  check(q1 === 4, tag + ' Q1 判义项四选一', 'options=' + q1);
  await ev(cdp, "document.querySelectorAll('.questionAreaWrap .options button')[1].click(); true");
  const q2Ready = await waitFor(cdp, "document.querySelector('.q2Block')");
  check(q2Ready, tag + ' Q1 作答后 Q2 出现', 'q2Block=' + q2Ready);
  const q2 = await ev(cdp, "document.querySelectorAll('.q2Block .options button').length");
  check(q2 === 4, tag + ' Q2 现代意思四选一', 'options=' + q2);
  await ev(cdp, "document.querySelectorAll('.q2Block .options button')[2].click(); true");
  const ansReady = await waitFor(cdp, "document.querySelector('.answerBox')");
  check(ansReady, tag + ' Q2 作答后 AnswerBox 解析区出现', 'answerBox=' + ansReady);
  const ans = JSON.parse(await ev(cdp, `JSON.stringify({
    sections: Array.from(document.querySelectorAll('.answerBox .answerSection h4')).map(function(x){return x.textContent.trim();}),
    exampleCards: document.querySelectorAll('.answerBox .exampleList > *').length,
    hasActions: !!document.querySelector('.answerBox .answerActions')
  })`));
  console.log('    解析区小节: ' + ans.sections.join(' / '));
  console.log('    解析区例句卡片数 = ' + ans.exampleCards);
  check(ans.exampleCards >= 3, tag + ' AnswerBox 解析区含 ≥3 条例句',
    'exampleCards=' + ans.exampleCards);
  return ans.exampleCards;
}

/* ============ C1–C4：http(s) 部署版 ============ */
async function runApp() {
  const t = await newTarget();
  const cdp = new CDP(t.webSocketDebuggerUrl);
  await cdp.ready();
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride',
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });

  console.log('\n[C1] 在线加载部署版 ' + APP_URL);
  console.log(dash);
  cdp.events.length = 0;
  await cdp.send('Page.navigate', { url: APP_URL });
  const mounted = await waitFor(cdp, MOUNTED, 20000);
  await waitFor(cdp, "document.readyState === 'complete'", 10000);
  await sleep(500);
  const info = JSON.parse(await ev(cdp, INFO_EXPR));
  console.log('  ' + JSON.stringify(info));
  check(mounted && info.rootChildren > 0 && info.rootHtmlLen > 1000,
    'C1 React 挂载成功', 'children=' + info.rootChildren + ' htmlLen=' + info.rootHtmlLen);
  check(info.title === '背群英·文言版', 'C1 页面标题', info.title);
  check(info.tabCount === 6, 'C1 6 个 Tab 渲染', 'tabCount=' + info.tabCount);
  check(JSON.stringify(info.tabLabels) === JSON.stringify(TABS),
    'C1 6 Tab 文案正确', info.tabLabels.join('/'));
  const errMark = cdp.events.length;

  console.log('\n[C2] Service Worker 注册与 Cache Storage 预缓存');
  console.log(dash);
  let sw = await ev(cdp, `(async function(){
    if (!('serviceWorker' in navigator)) return { supported:false, controller:null, reg:null };
    var reg = await navigator.serviceWorker.ready;
    var r2 = await navigator.serviceWorker.getRegistration();
    return {
      supported:true,
      scope: reg.scope,
      activeState: reg.active ? reg.active.state : null,
      controller: navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : null,
      reg: r2 ? { scope:r2.scope, active:r2.active?r2.active.state:null } : null
    };
  })()`);
  if (sw.supported && !sw.controller) {   // skipWaiting + clients.claim 后首次可能尚未接管，重载一次复测
    await cdp.send('Page.reload', { ignoreCache: false });
    await waitFor(cdp, MOUNTED, 20000);
    await waitFor(cdp, "document.readyState === 'complete'", 10000);
    sw = await ev(cdp, `(async function(){
      var reg = await navigator.serviceWorker.ready;
      return { supported:true, scope:reg.scope,
        activeState: reg.active?reg.active.state:null,
        controller: navigator.serviceWorker.controller?navigator.serviceWorker.controller.scriptURL:null,
        reg: reg?{scope:reg.scope}:null };
    })()`);
  }
  console.log('  SW 状态: ' + JSON.stringify(sw));
  check(sw.supported === true && !!sw.reg, 'C2 Service Worker 注册成功',
    'scope=' + sw.scope + ' active=' + sw.activeState);
  console.log('  navigator.serviceWorker.controller = ' + (sw.controller || 'null'));
  check(!!sw.controller || !!sw.reg, 'C2 controller 接管或注册成功（满足其一）',
    'controller=' + (sw.controller || 'null'));

  const cache = await ev(cdp, `(async function(){
    var keys = await caches.keys(); var detail = {};
    for (var i=0;i<keys.length;i++){ var c = await caches.open(keys[i]);
      detail[keys[i]] = (await c.keys()).map(function(r){return r.url;}); }
    return { keys:keys, detail:detail };
  })()`);
  console.log('  caches.keys() = ' + JSON.stringify(cache.keys));
  for (const k of cache.keys) {
    console.log('  [' + k + '] 共 ' + cache.detail[k].length + ' 项:');
    cache.detail[k].forEach(u => console.log('    ' + u));
  }
  const allUrls = Object.values(cache.detail).flat();
  const hasIndex = allUrls.some(u => /\/index\.html$/.test(u));
  check(hasIndex, 'C2 Cache Storage 含 index.html', '缓存 URL 总数=' + allUrls.length);

  console.log('\n[C3] 部署版完整答题流程');
  console.log(dash);
  await answerFlow(cdp, 'C3');

  reportErrors('C1–C3 在线阶段', cdp.events, 0);

  console.log('\n[C4] 断网重载（DevTools offline + ignoreCache:true，排除 HTTP 缓存假阳性）');
  console.log(dash);
  const offMark = cdp.events.length;
  await cdp.send('Network.emulateNetworkConditions',
    { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  const onLine = await ev(cdp, 'navigator.onLine');
  console.log('  navigator.onLine = ' + onLine + '（期望 false）');
  check(onLine === false, 'C4 浏览器确实处于离线状态', 'onLine=' + onLine);
  /* 第 1 轮 QA 自修说明：CDP Network.emulateNetworkConditions 的 offline 只作用于
     页面 loader，Service Worker 是独立上下文，仍可访问本机静态服务；第 1 轮用
     「未缓存资源不可达」做断网判据属断言前提错误（会得到 404），已移除该断言。
     改以三项确定性证据判定离线可用：
       ① navigator.onLine === false（页面确实离线）
       ② Page.reload({ignoreCache:true}) 强制跳过浏览器 HTTP 缓存
       ③ Network.responseReceived 中 Document 响应 fromServiceWorker === true
          （证明 HTML 由 SW 的 Cache Storage 返回，而非走网络兜底），排除假阳性。 */
  console.log('  离线重载方式: Page.reload({ignoreCache:true}) —— 强制跳过浏览器 HTTP 缓存');

  await cdp.send('Page.reload', { ignoreCache: true });
  const offMounted = await waitFor(cdp, MOUNTED, 20000);
  await waitFor(cdp, "document.readyState === 'complete'", 12000);
  const off = JSON.parse(await ev(cdp, INFO_EXPR));
  console.log('  离线重载后: ' + JSON.stringify(off));

  /* 硬证据：离线重载期间 Document 响应必须来自 Service Worker 缓存 */
  const offResp = cdp.events.slice(offMark)
    .filter(e => e.method === 'Network.responseReceived')
    .map(e => ({
      type: e.params.type,
      url: String(e.params.response.url || '').slice(0, 110),
      status: e.params.response.status,
      fromServiceWorker: e.params.response.fromServiceWorker === true,
      encodedDataLength: e.params.response.encodedDataLength
    }));
  const offFailed = cdp.events.slice(offMark)
    .filter(e => e.method === 'Network.loadingFailed')
    .map(e => e.params.errorText);
  console.log('  离线重载期间 Network.responseReceived = ' + offResp.length + ' 条:');
  offResp.forEach(r => console.log('    ' + JSON.stringify(r)));
  console.log('  Network.loadingFailed = ' + JSON.stringify(offFailed) +
    '（ERR_INTERNET_DISCONNECTED 佐证网络确已断，非硬断言）');
  const docResp = offResp.filter(r => r.type === 'Document');
  const docFromSW = docResp.length >= 1 && docResp.every(r => r.fromServiceWorker === true);
  check(docFromSW,
    'C4 离线重载的 Document 响应来自 Service Worker 缓存（fromServiceWorker=true）',
    'document 响应=' + docResp.length + ' 条, 全部来自 SW=' + docFromSW);

  check(offMounted && off.rootChildren > 0 && off.rootHtmlLen > 1000,
    'C4 断网重载后 React 仍挂载（页面从 SW 缓存加载）',
    'children=' + off.rootChildren + ' htmlLen=' + off.rootHtmlLen);
  check(off.tabCount === 6, 'C4 断网重载后 6 Tab 仍渲染', 'tabCount=' + off.tabCount);
  const offHasContent = await ev(cdp,
    `!!(document.querySelector('.exampleCard') || document.querySelector('.questionAreaWrap') || document.querySelector('.answerBox'))`);
  check(offHasContent === true, 'C4 断网重载后背诵题干/解析区仍可见', 'hasContent=' + offHasContent);
  check(off.title === '背群英·文言版', 'C4 断网重载后标题正确', off.title);
  reportErrors('C4 离线重载阶段', cdp.events, offMark);

  await cdp.send('Network.emulateNetworkConditions',
    { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  console.log('  已恢复在线（offline:false）');
  cdp.close();
  await closeTarget(t.id);
}

/* ============ C5：file:// 单文件版 ============ */
async function runFile() {
  const t = await newTarget();
  const cdp = new CDP(t.webSocketDebuggerUrl);
  await cdp.ready();
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride',
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });

  console.log('\n[C5] file:// 单文件版 ' + FILE_URL);
  console.log(dash);
  cdp.events.length = 0;
  await cdp.send('Page.navigate', { url: FILE_URL });
  const mounted = await waitFor(cdp, MOUNTED, 20000);
  await waitFor(cdp, "document.readyState === 'complete'", 10000);
  await sleep(800);   // 留出窗口，确认没有迟发的网络请求 / SW 注册
  const info = JSON.parse(await ev(cdp, INFO_EXPR));
  console.log('  ' + JSON.stringify(info));

  const reqs = cdp.events
    .filter(e => e.method === 'Network.requestWillBeSent')
    .map(e => (e.params.request && e.params.request.url) || '');
  const httpReqs = reqs.filter(u => /^https?:\/\//i.test(u));
  const fileReqs = reqs.filter(u => /^file:\/\//i.test(u));
  const otherReqs = reqs.filter(u => !/^(https?|file):\/\//i.test(u));
  console.log('  Network.requestWillBeSent 总数 = ' + reqs.length);
  reqs.slice(0, 12).forEach(u => console.log('    ' + u.slice(0, 160)));
  console.log('  其中 http(s) 外部请求 = ' + httpReqs.length +
    '   file:// 请求 = ' + fileReqs.length + '   其他(data:/blob:) = ' + otherReqs.length);
  check(httpReqs.length === 0, 'C5 file:// 版 0 个外部 http(s) 请求',
    'httpReqs=' + httpReqs.length + '（全部请求 ' + reqs.length + ' 个，均为 file:// 主文档）');

  const sw = await ev(cdp, `(async function(){
    if (!('serviceWorker' in navigator)) return { present:false, controller:null, reg:null };
    var reg = null, err = null;
    try { reg = await navigator.serviceWorker.getRegistration(); } catch(e){ err = String(e); }
    return {
      present:true,
      controller: navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : null,
      reg: reg ? { scope:reg.scope } : null,
      getRegError: err
    };
  })()`);
  console.log('  SW 状态: ' + JSON.stringify(sw));
  check(sw.controller === null, 'C5 navigator.serviceWorker.controller === null',
    'controller=' + (sw.controller || 'null'));
  check(sw.reg === null, 'C5 file:// 下无 SW 注册（协议条件注册已跳过）',
    'reg=' + JSON.stringify(sw.reg) + ' getRegError=' + sw.getRegError);

  check(mounted && info.rootChildren > 0 && info.rootHtmlLen > 1000,
    'C5 file:// 版 React 挂载成功', 'children=' + info.rootChildren + ' htmlLen=' + info.rootHtmlLen);
  check(info.protocol === 'file:', 'C5 协议为 file:', info.protocol);
  check(info.title === '背群英·文言版', 'C5 页面标题', info.title);
  check(info.tabCount === 6 && JSON.stringify(info.tabLabels) === JSON.stringify(TABS),
    'C5 6 个 Tab 渲染', 'tabCount=' + info.tabCount + ' ' + info.tabLabels.join('/'));
  await answerFlow(cdp, 'C5');
  reportErrors('C5 file:// 阶段', cdp.events, 0);

  cdp.close();
  await closeTarget(t.id);
}

async function main() {
  console.log(line);
  console.log('PWA 与可访问性回归 · 浏览器实测  |  QA 严过关  |  CDP ' + CDP_HTTP);
  console.log('APP_URL = ' + APP_URL);
  console.log('FILE_URL = ' + FILE_URL);
  console.log(line);
  await runApp();
  await runFile();
  console.log('\n' + line);
  console.log('PWA_BROWSER_PASS: ' + (failures.length === 0 ? 'YES' : 'NO') +
    '   失败项数=' + failures.length);
  console.log(line);
  if (failures.length) {
    failures.forEach((f, i) => console.log('  ' + (i + 1) + '. ' + f));
    process.exitCode = 1;
  }
}

main().catch(async e => {
  console.error('浏览器实测异常: ' + (e && e.stack ? e.stack : e));
  console.log('PWA_BROWSER_PASS: NO（脚本异常，见上方堆栈）');
  process.exitCode = 1;
});
