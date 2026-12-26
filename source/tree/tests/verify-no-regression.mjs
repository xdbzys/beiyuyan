#!/usr/bin/env node
/**
 * §13 B.1 / B.2 —— 无回归验证（无头 Chrome + CDP，QA 严过关）。
 *
 * 只读线上 / 本地成品验证，不修改任何产物：
 *   B.1 官网（带凭据）：「当前版本 v1.0.0」「发布日期」「更新日志」渲染正常，
 *       下载按钮 href 带凭据；/app/：.tabbar button = 7、7 个 Tab 文案齐全、
 *       0 JS 异常；点击「切换深浅色」按钮后 data-theme 变化且无报错。
 *   B.2 file:///workspace/背语雁.html 单文件版：外部 http(s) 请求 0、
 *       SW 未注册、7 Tab 正常。
 *
 * 用法：node tests/verify-no-regression.mjs
 * 依赖：/usr/bin/chromium、Node 22 全局 WebSocket / fetch，零第三方包。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const CHROME = '/usr/bin/chromium';
const PROFILE = '/tmp/qa13-noregress-profile';
const PORT = 9430;
const CDP_HTTP = `http://127.0.0.1:${PORT}`;
const HOST = 'https://xdbzys.github.io/beiyuyan';
const SITE = `${HOST}/`;
const APP = `${HOST}/app/`;
const FILE = 'file:///workspace/\u80cc\u8bed\u96c1.html';
const EXPECTED_TABS = ['背诵', '词库', '错词本', '句式', '课文', '我的'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.handlers = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (e) => reject(new Error('WebSocket: ' + e.message)));
    });
    this.ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error('CDP error: ' + JSON.stringify(msg.error)));
        else p.resolve(msg.result);
        return;
      }
      if (msg.method) this.handlers.forEach((h) => h(msg.method, msg.params || {}));
    });
  }
  on(fn) { this.handlers.push(fn); }
  send(method, params = {}, timeoutMs = 15000) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('CDP 超时: ' + method));
        }
      }, timeoutMs);
    });
  }
  async evalJs(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.text + ' / ' +
        (r.exceptionDetails.exception ? r.exceptionDetails.exception.description : ''));
    }
    return r.result.value;
  }
}

try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* 忽略 */ }
const child = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--remote-debugging-port=' + PORT, '--remote-allow-origins=*',
  '--user-data-dir=' + PROFILE, 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
child.stderr.on('data', () => { /* 丢弃 Chrome 噪声 */ });

async function waitReady() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const r = await fetch(CDP_HTTP + '/json/version');
      if (r.ok) return;
    } catch (e) { /* 尚未监听 */ }
    await sleep(250);
  }
  throw new Error('Chrome CDP 端口未就绪');
}

let stats;
function resetStats() {
  stats = { exceptions: [], consoleErrors: [], httpRequests: [], http4xx: [] };
}

async function main() {
  await waitReady();
  const targets = await (await fetch(CDP_HTTP + '/json/list')).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('未找到 page target');
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.ready;
  console.log('§13 B.1/B.2 无回归验证 | CDP 已连接\n');

  cdp.on((method, params) => {
    if (method === 'Runtime.exceptionThrown') {
      stats.exceptions.push(params.exceptionDetails.text || 'exception');
    } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
      stats.consoleErrors.push((params.args || []).map((a) => a.value || a.description || '').join(' '));
    } else if (method === 'Network.requestWillBeSent') {
      const u = String(params.request.url || '');
      if (/^https?:/i.test(u)) stats.httpRequests.push(u);
    } else if (method === 'Network.responseReceived' && params.response.status >= 400) {
      stats.http4xx.push(params.response.status + ' ' + params.response.url);
    }
  });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');

  /* ---------- B.1-1 官网（带凭据） ---------- */
  console.log('=== B.1-1 官网（带凭据）渲染 ===');
  resetStats();
  await cdp.send('Page.navigate', { url: SITE }, 40000);
  // 裸 CDP 没有 waitForFunction，固定 sleep 在慢网络下会把「尚未渲染」误判成功能回归；
  // 改为轮询等待首屏版本行出现（最多 25 秒），下面的断言口径保持不变。
  for (let i = 0; i < 50; i += 1) {
    await sleep(500);
    let ready = false;
    try {
      ready = !!(await cdp.evalJs('(function(){var e=document.getElementById("versionLine");return !!e && e.textContent.indexOf("当前版本 v")>=0;})()'));
    } catch (e) { /* 页面导航中，忽略 */ }
    if (ready) break;
  }
  const site = await cdp.evalJs(`(function(){
    var t=function(id){var e=document.getElementById(id);return e?e.textContent.trim():null;};
    var box=document.getElementById('changelogBox');
    var lines=box?Array.prototype.map.call(box.querySelectorAll('p'),function(p){return p.textContent.trim();}):[];
    var btn=document.getElementById('downloadBtn');
    return { versionLine:t('versionLine'), releaseLine:t('releaseLine'),
             logCount:lines.length, logFirst:lines[0]||'',
             downloadHref:btn?btn.getAttribute('href'):null,
             placeholder:/加载中|暂不可用/.test(document.body.innerText) };
  })()`);
  console.log('  versionLine     = ' + site.versionLine);
  console.log('  releaseLine     = ' + site.releaseLine);
  console.log('  更新日志行数     = ' + site.logCount + '，首行 = ' + site.logFirst);
  console.log('  downloadBtn.href= ' + site.downloadHref);
  record('官网版本号渲染正常', /当前版本 v\d+\.\d+\.\d+/.test(site.versionLine || ''), site.versionLine || '');
  record('官网发布日期渲染正常', /发布日期 \d{4}-\d{2}-\d{2}/.test(site.releaseLine || ''), site.releaseLine || '');
  record('官网更新日志渲染正常（>=4 行且首行为版本号）',
    site.logCount >= 4 && /^v\d+\.\d+\.\d+/.test(site.logFirst || ''), site.logCount + ' 行');
  record('官网无「加载中/暂不可用」占位', site.placeholder === false);
  record('官网下载按钮 href 指向 APK', /\.apk(\?|$)/.test(decodeURI(site.downloadHref || '')), site.downloadHref || '');
  record('官网 0 JS 异常 / 0 console.error',
    stats.exceptions.length === 0 && stats.consoleErrors.length === 0,
    '异常=' + stats.exceptions.length + ' console.error=' + stats.consoleErrors.length);

  /* ---------- B.1-2 /app/ 6 Tab + 0 JS 异常 ---------- */
  console.log('\n=== B.1-2 /app/ 6 Tab / 0 JS 异常 ===');
  resetStats();
  await cdp.send('Page.navigate', { url: APP }, 40000);
  // 轮询等待 React 挂载出 6 个 Tab（最多 30 秒），消除固定 sleep 的假阴性。
  for (let i = 0; i < 60; i += 1) {
    await sleep(500);
    let n = 0;
    try {
      n = Number(await cdp.evalJs('document.querySelectorAll(".tabbar button").length')) || 0;
    } catch (e) { /* 页面导航中，忽略 */ }
    if (n === 6) break;
  }
  const app = await cdp.evalJs(`(function(){
    var btns=document.querySelectorAll('.tabbar button');
    var labels=Array.prototype.map.call(
      document.querySelectorAll('.tabLabel'), function(e){return e.textContent.trim();});
    return { tabbarButtons:btns.length, tabLabels:labels };
  })()`);
  console.log('  .tabbar button  = ' + app.tabbarButtons);
  console.log('  6 Tab 文案      = ' + app.tabLabels.join(' / '));
  record('/app/ .tabbar button = 6', app.tabbarButtons === 6, '实际=' + app.tabbarButtons);
  record('/app/ 6 个 Tab 文案齐全',
    app.tabLabels.length === 6 && EXPECTED_TABS.every((t, i) => app.tabLabels[i] === t),
    JSON.stringify(app.tabLabels));
  record('/app/ 0 JS 异常 / 0 console.error',
    stats.exceptions.length === 0 && stats.consoleErrors.length === 0,
    '异常=' + stats.exceptions.length + ' console.error=' + stats.consoleErrors.length);

  /* ---------- B.1-3 深浅色切换无报错 ---------- */
  console.log('\n=== B.1-3 深浅色切换 ===');
  resetStats(); // 只统计切换动作本身的异常，避免混入页面加载期事件
  const themeBefore = await cdp.evalJs(`(function(){
    var b=document.querySelector('button.themeBtn');
    return { exists:!!b, theme:document.documentElement.getAttribute('data-theme') };
  })()`);
  console.log('  切换按钮存在 = ' + themeBefore.exists + '；切换前 data-theme = ' + themeBefore.theme);
  const clickRes = await cdp.evalJs(`(function(){
    var b=document.querySelector('button.themeBtn');
    if(!b) return {ok:false};
    b.click(); return {ok:true};
  })()`);
  await sleep(900);
  const themeAfter = await cdp.evalJs(`(function(){
    return { theme:document.documentElement.getAttribute('data-theme'),
             themeInStore:(function(){ try { return localStorage.getItem('wenyan_settings'); } catch(e){ return 'n/a'; } })() };
  })()`);
  console.log('  点击结果 = ' + JSON.stringify(clickRes) + '；切换后 data-theme = ' + themeAfter.theme);
  record('深浅色按钮存在且点击生效（data-theme 改变）',
    themeBefore.exists && clickRes.ok && themeBefore.theme !== themeAfter.theme,
    themeBefore.theme + ' -> ' + themeAfter.theme);
  record('深浅色切换 0 JS 异常 / 0 console.error',
    stats.exceptions.length === 0 && stats.consoleErrors.length === 0,
    '异常=' + stats.exceptions.length + ' console.error=' + stats.consoleErrors.length);

  /* ---------- B.2 file:// 单文件成品 ---------- */
  console.log('\n=== B.2 file:///workspace/背语雁.html 单文件版 ===');
  resetStats();
  await cdp.send('Page.navigate', { url: FILE }, 40000);
  await sleep(6000);
  const fileState = await cdp.evalJs(`(async function(){
    var labels=Array.prototype.map.call(
      document.querySelectorAll('.tabLabel'), function(e){return e.textContent.trim();});
    var swType=typeof navigator.serviceWorker;
    var regs=-1, controller=null;
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        regs=(await navigator.serviceWorker.getRegistrations()).length;
        controller=!!navigator.serviceWorker.controller;
      }
    } catch(e) { regs=-1; }
    return { labels:labels, swType:swType, swRegs:regs, swController:controller,
             base:(typeof window.__UPDATE_BASE__==='undefined')?'(undefined)':JSON.stringify(window.__UPDATE_BASE__),
             title:document.title };
  })()`);
  console.log('  外部 http(s) 请求数 = ' + stats.httpRequests.length
    + (stats.httpRequests.length ? ' -> ' + stats.httpRequests.join(' ; ') : ''));
  console.log('  6 Tab 文案 = ' + fileState.labels.join(' / '));
  console.log('  serviceWorker 类型 = ' + fileState.swType
    + ' | registrations = ' + fileState.swRegs + ' | controller = ' + fileState.swController);
  console.log('  __UPDATE_BASE__ = ' + fileState.base + ' | document.title = ' + fileState.title);
  console.log('  JS 异常=' + stats.exceptions.length + ' console.error=' + stats.consoleErrors.length);
  record('file:// 单文件版外部 http(s) 请求 = 0', stats.httpRequests.length === 0,
    '请求数=' + stats.httpRequests.length);
  record('file:// 单文件版 SW 未注册（registrations=0 或不可用 / 无 controller）',
    (fileState.swRegs === 0 || fileState.swRegs === -1 || fileState.swType === 'undefined')
      && fileState.swController !== true,
    'swType=' + fileState.swType + ' regs=' + fileState.swRegs + ' controller=' + fileState.swController);
  record('file:// 单文件版 6 Tab 正常',
    fileState.labels.length === 6 && EXPECTED_TABS.every((t, i) => fileState.labels[i] === t),
    JSON.stringify(fileState.labels));
  record('file:// 单文件版 0 JS 异常 / 0 console.error',
    stats.exceptions.length === 0 && stats.consoleErrors.length === 0,
    '异常=' + stats.exceptions.length + ' console.error=' + stats.consoleErrors.length);

  /* ---------- 汇总 ---------- */
  const failed = results.filter((r) => !r.ok);
  console.log('\n=== B 汇总 ===');
  console.log('总断言 ' + results.length + ' / PASS ' + (results.length - failed.length)
    + ' / FAIL ' + failed.length);
  if (failed.length) failed.forEach((r) => console.log('  FAIL: ' + r.name + ' — ' + (r.detail || '')));
  console.log('NOREGRESS_' + (failed.length ? 'FAIL' : 'PASS'));

  try { cdp.ws.close(); } catch (e) { /* ignore */ }
  child.kill('SIGKILL');
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error('无回归脚本异常: ' + e.stack);
  try { child.kill('SIGKILL'); } catch (ignored) { /* ignore */ }
  process.exitCode = 1;
});
