#!/usr/bin/env node
/**
 * 390×844 竖屏深浅色截图（QA / 严过关）
 * 前置：同 browser-check.mjs 的 CDP Chromium；用法 node tests/screenshot.mjs
 * 输出：/workspace/wenyan-recite/tests/shot-light.png、shot-dark.png
 */
import fs from 'node:fs';
const FILE_URL = 'file:///workspace/\u80cc\u7fa4\u82f1\u6587\u8a00\u7248.html';
const OUT = '/workspace/wenyan-recite/tests';
const sleep = (ms) => new Promise(function (r) { setTimeout(r, ms); });

class CDP {
  constructor(u) {
    this.ws = new WebSocket(u); this.seq = 0; this.pending = new Map(); this.events = [];
    this.ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        if (m.error) p.reject(new Error(JSON.stringify(m.error))); else p.resolve(m.result);
      } else if (m.method) this.events.push(m);
    });
  }
  ready() { return new Promise((res, rej) => { this.ws.addEventListener('open', res, { once: true }); this.ws.addEventListener('error', rej, { once: true }); }); }
  send(method, params) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }
  close() { try { this.ws.close(); } catch (e) { /* ignore */ } }
}

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = list.find(function (t) { return t.type === 'page'; });
const cdp = new CDP(target.webSocketDebuggerUrl);
await cdp.ready();
await cdp.send('Runtime.enable');
await cdp.send('Page.enable');
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 390, height: 844, deviceScaleFactor: 1, mobile: true
});
await cdp.send('Page.navigate', { url: FILE_URL });
await sleep(1200);
// 清掉上一轮遗留的主题设置，保证每次运行都从默认浅色开始（避免 localStorage 状态污染）
await cdp.send('Runtime.evaluate', {
  expression: "try{localStorage.removeItem('wenyan_settings');}catch(e){}; true"
});
await cdp.send('Page.reload', { ignoreCache: true });
await sleep(1500);
async function shot(name) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(OUT + '/' + name, Buffer.from(r.data, 'base64'));
  const info = await cdp.send('Runtime.evaluate', {
    expression: `JSON.stringify({theme:document.documentElement.getAttribute('data-theme'),
      tabs:document.querySelectorAll('.tabbar button').length,
      rootLen:document.getElementById('root').innerHTML.length,
      highlight:(document.querySelector('.exampleCard')||{}).innerText||''})`,
    returnByValue: true
  });
  console.log(name + ' → ' + info.result.value);
}
await shot('shot-light.png');
await cdp.send('Runtime.evaluate', { expression: "document.querySelector('.themeBtn').click(); true" });
await sleep(350);
// 关掉主题切换弹出的 appTip 提示卡（含半透明遮罩），否则无法真实评估深色对比度
await cdp.send('Runtime.evaluate', {
  expression: `(function(){var b=Array.from(document.querySelectorAll('button')).find(function(x){return x.innerText.trim()==='知道了';}); if(b)b.click(); return !!b;})()`
});
await sleep(400);
await shot('shot-dark.png');
console.log('截图路径: ' + OUT + '/shot-light.png, ' + OUT + '/shot-dark.png');
cdp.close();
