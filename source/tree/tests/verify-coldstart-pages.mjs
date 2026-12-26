#!/usr/bin/env node
/**
 * §13 A.2 / A.3 —— 四页分别「全新 user-data-dir 冷启动」CDP 精确计数（QA 严过关）。
 *
 * 只读线上验证，不修改任何产物：
 *   - 每个页面：独立 profile（启动前 rmSync）+ 独立 Chrome 进程 + 独立端口，
 *     保证是真·冷启动（无 __wb_rsc Cookie、无 HTTP 缓存、无 SW 残留）。
 *   - 收集 Network.responseReceived 的 4xx 与 Log.entryAdded 的 error，逐页给出计数。
 *   - 对任何 4xx：输出 URL / initiator / fromServiceWorker / 是否带凭据，
 *     用于判定是否为「浏览器自发探测」以及是否影响 /app/ 功能。
 *   - /app/ 额外核实 PWA 安装元数据（manifest link href + fetch 结果 name/icons）
 *     与 7 Tab、SW 注册状态。
 *
 * 用法：node tests/verify-coldstart-pages.mjs
 * 依赖：/usr/bin/chromium、Node 22 全局 WebSocket / fetch，零第三方包。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const CHROME = '/usr/bin/chromium';
const HOST = 'https://a2e936b326a1ae089.app.workbuddy.host';
const SC = 'sharecode=5VGJBNAHYV';
const PAGES = [
  { key: 'site',    label: '官网 /',               path: '/' },
  { key: 'privacy', label: '隐私页 /privacy.html', path: '/privacy.html' },
  { key: 'jump',    label: '跳转页 /site/',        path: '/site/' },
  { key: 'app',     label: '网页版 /app/',         path: '/app/' },
];
const WAIT_MS = 10000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('CDP 超时: ' + method));
        }
      }, 15000);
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

async function waitReady(cdpHttp) {
  for (let i = 0; i < 80; i += 1) {
    try {
      const r = await fetch(cdpHttp + '/json/version');
      if (r.ok) return;
    } catch (e) { /* 端口尚未监听 */ }
    await sleep(250);
  }
  throw new Error('Chrome CDP 端口未就绪');
}

async function runPage(pg, idx) {
  const profile = `/tmp/qa13-cold-${pg.key}`;
  const port = 9420 + idx;
  const cdpHttp = `http://127.0.0.1:${port}`;
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 忽略 */ }

  const child = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + port, '--remote-allow-origins=*',
    '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  child.stderr.on('data', () => { /* 仅丢弃 Chrome 噪声，不影响取证 */ });

  await waitReady(cdpHttp);
  const targets = await (await fetch(cdpHttp + '/json/list')).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('未找到 page target');
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.ready;

  const stats = { http4xx: [], logErrors: [], exceptions: [], consoleErrors: [], requests: [] };
  const reqMap = new Map();
  cdp.on((method, params) => {
    if (method === 'Network.requestWillBeSent') {
      const url = String(params.request.url || '');
      const initiator = (params.initiator || {}).type || '(none)';
      reqMap.set(params.requestId, { initiator });
      stats.requests.push({ url, initiator, hasSC: url.includes('sharecode=') });
    } else if (method === 'Network.responseReceived' && params.response.status >= 400) {
      const info = reqMap.get(params.requestId) || {};
      stats.http4xx.push({
        status: params.response.status,
        url: params.response.url,
        initiator: info.initiator || '(none)',
        fromServiceWorker: !!params.response.fromServiceWorker,
        hasSC: String(params.response.url || '').includes('sharecode=')
      });
    } else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      stats.logErrors.push({
        source: params.entry.source || '',
        text: params.entry.text || '',
        url: params.entry.url || ''
      });
    } else if (method === 'Runtime.exceptionThrown') {
      stats.exceptions.push(params.exceptionDetails.text || 'exception');
    } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
      stats.consoleErrors.push((params.args || []).map((a) => a.value || a.description || '').join(' '));
    }
  });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');

  const url = `${HOST}${pg.path}?${SC}`;
  await cdp.send('Page.navigate', { url });
  await sleep(WAIT_MS);

  let extra = null;
  if (pg.key === 'app') {
    extra = await cdp.evalJs(`(async function(){
      var link = document.querySelector('link[rel="manifest"]');
      var href = link ? link.href : null;
      var mf = { status:0, name:'', shortName:'', icons:0, error:null };
      if (href) {
        try {
          var r = await fetch(href, { cache:'no-store' });
          mf.status = r.status;
          var j = await r.json();
          mf.name = j.name || ''; mf.shortName = j.short_name || '';
          mf.icons = Array.isArray(j.icons) ? j.icons.length : 0;
        } catch (e) { mf.error = String(e); }
      }
      var regs = -1;
      try { regs = (await navigator.serviceWorker.getRegistrations()).length; } catch (e) { regs = -1; }
      var btns = document.querySelectorAll('.tabbar button');
      var labels = Array.prototype.map.call(
        document.querySelectorAll('.tabLabel'), function(e){ return e.textContent.trim(); });
      return { href:href, mf:mf, swRegs:regs,
               swController: !!navigator.serviceWorker.controller,
               tabbarButtons:btns.length, tabLabels:labels };
    })()`);
  }

  console.log(`\n=== [${idx + 1}/4] ${pg.label} ===`);
  console.log('  URL      = ' + url);
  console.log('  profile  = ' + profile + '（运行前已 rmSync，全新 user-data-dir）');
  console.log('  Network 请求总数                 = ' + stats.requests.length);
  console.log('  Network.responseReceived 4xx     = ' + stats.http4xx.length);
  stats.http4xx.forEach((e) => console.log(
    `     -> ${e.status} ${e.url}\n        initiator=${e.initiator} fromServiceWorker=${e.fromServiceWorker} 带凭据=${e.hasSC}`));
  console.log('  Log.entryAdded error             = ' + stats.logErrors.length);
  stats.logErrors.forEach((e) => console.log(
    `     -> source=${e.source} text="${e.text}" url=${e.url}`));
  console.log('  JS 未捕获异常                    = ' + stats.exceptions.length
    + ' | console.error = ' + stats.consoleErrors.length);
  const noSC = stats.requests.filter((r) => /^https?:/i.test(r.url) && !r.hasSC);
  console.log('  不带 sharecode 的 http(s) 请求    = ' + noSC.length);
  noSC.slice(0, 12).forEach((r) => console.log(`     -> initiator=${r.initiator} ${r.url}`));
  if (extra) {
    console.log('  [PWA/7Tab] link[rel=manifest].href = ' + extra.href);
    console.log('  [PWA/7Tab] fetch(manifest): status=' + extra.mf.status
      + ' name="' + extra.mf.name + '" short_name="' + extra.mf.shortName
      + '" icons=' + extra.mf.icons + ' error=' + extra.mf.error);
    console.log('  [PWA/7Tab] .tabbar button=' + extra.tabbarButtons
      + ' | SW registrations=' + extra.swRegs + ' | controller=' + extra.swController);
    console.log('  [PWA/7Tab] 7 Tab 文案 = ' + extra.tabLabels.join(' / '));
  }

  try { cdp.ws.close(); } catch (e) { /* ignore */ }
  child.kill('SIGKILL');
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  return { pg, stats, extra };
}

async function main() {
  console.log('§13 A.2 四页独立冷启动 CDP 计数 | HOST=' + HOST + ' | 凭据 ?' + SC);
  const all = [];
  for (let i = 0; i < PAGES.length; i += 1) all.push(await runPage(PAGES[i], i));

  console.log('\n=== A.2 汇总表（每页均为全新 user-data-dir 冷启动）===');
  console.log('  页面                        4xx   Log.error   JS异常   console.error   不带凭据请求');
  for (const r of all) {
    const s = r.stats;
    const noSC = s.requests.filter((x) => /^https?:/i.test(x.url) && !x.hasSC).length;
    console.log('  ' + r.pg.label.padEnd(25) + String(s.http4xx.length).padStart(3)
      + String(s.logErrors.length).padStart(12) + String(s.exceptions.length).padStart(9)
      + String(s.consoleErrors.length).padStart(16) + String(noSC).padStart(15));
  }
  const app = all.find((r) => r.pg.key === 'app');
  const app403 = app.stats.http4xx.filter((e) => e.status === 403);
  console.log('\n  >>> 真实宿主下 /app/ 冷启动 403 是否消失：'
    + (app403.length ? '否（仍余 ' + app403.length + ' 个 403）' : '是（0 个 4xx / 0 个 403）'));
  console.log('  COLDSTART_DONE');
}

main().catch((e) => {
  console.error('冷启动脚本异常: ' + e.stack);
  process.exitCode = 1;
});
