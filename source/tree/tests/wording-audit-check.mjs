#!/usr/bin/env node
/**
 * 全软件术语规范化与文案合理性专项验收。
 * 用法：先起 chromium --remote-debugging-port=9444，再 node tests/wording-audit-check.mjs
 *
 * 覆盖：
 *  1) 源码 / 页面 / 清单 / 产物中用户可见文案不再出现旧口语术语「意思 / 复习 / 错词库 / 错题库」。
 *  2) 正式术语「义译 / 温习 / 错词本」已生效，且历史日志与界面口径一致。
 *  3) 顶栏必考词数改为按数据动态统计，不再把高频补充词算作「必考」。
 *  4) 浏览器实测：加载产物走多个页面，可见文本中无旧术语、无 JS 异常。
 * 结论行：WORDING_AUDIT_PASS: YES | NO
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CDP_HTTP = 'http://127.0.0.1:9444';
const FILE_URL = 'file:///workspace/\u80cc\u6587\u96c1.html';
const OLD_TERMS = ['意思', '复习', '错词库', '错题库'];
const NEW_TERMS = ['义译', '温习', '错词本'];
const failures = [];
function assert(cond, name, detail) {
  if (!cond) failures.push(name + (detail ? ' → ' + detail : ''));
  console.log('  [' + (cond ? 'PASS' : 'FAIL') + '] ' + name + (detail ? '  ' + detail : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

console.log('--- 1) 静态源码与配置旧术语清零 ---');
const sources = [
  'src/main.jsx', 'src/ui.jsx', 'src/wordFull.jsx', 'src/core.js', 'src/update.js',
  'src/pagesLearn.jsx', 'src/pagesFlash.jsx', 'src/pagesLibrary.jsx', 'src/pagesExtra.jsx',
  'src/data/wordBank.js', 'src/data/related.js', 'src/data/polyphone.js',
  'src/data/examplesExtra.js', 'src/data/examExamples.js',
  'index.html', 'pwa-assets/manifest.webmanifest', 'scripts/gen-manifests.mjs'
];
for (const f of sources) {
  const s = read(f);
  const hit = OLD_TERMS.filter((t) => s.includes(t));
  assert(hit.length === 0, f + ' 无旧术语', hit.join('/'));
}

console.log('--- 2) 正式术语已生效 ---');
const flash = read('src/pagesFlash.jsx');
assert(/label: '义译 \+ 例句'/.test(flash) && /label: '只显示例句'/.test(flash), '闪卡两种显示模式使用「义译 + 例句」');
assert(/看这句义译/.test(flash) && /收起这句义译/.test(flash) && />看义译</.test(flash), '闪卡逐句与底部按钮使用「义译」');
const learn = read('src/pagesLearn.jsx');
assert(/对应的现代义译是什么/.test(learn) && /placeholder="输入该义项的现代义译"/.test(learn), '答题问句与输入框使用「现代义译」');
assert(/退出温习/.test(learn) && !/退出复习/.test(learn), '温习界面用语统一为「温习」');
const lib = read('src/pagesLibrary.jsx');
assert(/义译理解错/.test(lib) && /正确义译：/.test(lib) && / · 义译：/.test(lib), '错词解析与标注使用「义译」');
assert(/温习这个词/.test(lib) && /温习这条/.test(lib), '错词操作按钮统一为「温习」');
assert(!/错词库|错题库/.test(lib) && /错词本/.test(lib), '错词入口名称统一为「错词本」');

console.log('--- 3) 词库统计不再把补充词算作必考 ---');
const ui = read('src/ui.jsx');
assert(/实词 \{categoryCount\('实词', app\.words\)\.staple\} 必考/.test(ui)
  && !/实词 120 必考/.test(ui), '顶栏必考实词数按 staple 动态统计');
const me = read('src/pagesExtra.jsx');
assert(/高考必考实词 \{shiStat\.staple\} \+ 必考虚词 \{xuStat\.staple\}，另收 \{shiStat\.extra \+ xuStat\.extra\} 个高频补充/.test(me)
  && !/实词库 120 \+ 虚词库 18/.test(me), '学习概览统计数字动态化且口径准确');

console.log('--- 4) 构建产物旧术语清零 ---');
const html = fs.readFileSync('/workspace/\u80cc\u6587\u96c1.html', 'utf8');
for (const t of OLD_TERMS) assert(!html.includes(t), '产物无「' + t + '」');
for (const t of NEW_TERMS) assert(html.includes(t), '产物含「' + t + '」');

console.log('--- 5) 浏览器实测可见文案 ---');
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
const clickText = (re) => `(function(){var b=[].slice.call(document.querySelectorAll('button')).find(function(x){return ${re}.test(x.textContent);});if(b){b.click();return true;}return false;})()`;

async function main() {
  // 独立新标签页：避免其它回归测试注入的 addScriptToEvaluateOnNewDocument 污染本用例
  const page = await (await fetch(CDP_HTTP + '/json/new?about:blank', { method: 'PUT' })).json();
  const cdp = new CDP(page.webSocketDebuggerUrl); await cdp.ready();
  await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');
  await cdp.send('Page.navigate', { url: FILE_URL }); await sleep(1400);

  const readBody = `document.body.innerText`;
  const initial = await cdp.eval(readBody);
  assert(OLD_TERMS.every((t) => !initial.includes(t)), '首页/背诵页可见文本无旧术语',
    OLD_TERMS.filter((t) => initial.includes(t)).join('/'));
  assert(/义译/.test(initial) && /错词本/.test(initial), '首页/背诵页含「义译」与「错词本」');

  // 依次走词库、错词本、我的、课文
  for (const label of ['词库', '错词本', '我的', '课文']) {
    await cdp.eval(clickText('/^' + label + '$/')); await sleep(300);
    const txt = await cdp.eval(readBody);
    assert(OLD_TERMS.every((t) => !txt.includes(t)), label + ' 页可见文本无旧术语',
      OLD_TERMS.filter((t) => txt.includes(t)).join('/'));
    if (label === '我的') assert(/温习/.test(txt), '「我的」页含「温习」入口');
  }
  await cdp.eval(clickText('/^背诵$/')); await sleep(250);
  await cdp.eval(clickText('/闪卡/'));
  // 闪卡面板渲染需要时间（套件连续跑多个用例时机器负载高，固定 300ms 会偶发不足），
  // 改为轮询等待目标文案出现，断言本身不变。
  let flashTxt = '';
  for (let i = 0; i < 25; i += 1) {
    await sleep(200);
    flashTxt = await cdp.eval(readBody);
    if (/义译 \+ 例句/.test(flashTxt) && /看这句义译/.test(flashTxt)) break;
  }
  assert(OLD_TERMS.every((t) => !flashTxt.includes(t)), '闪卡页可见文本无旧术语',
    OLD_TERMS.filter((t) => flashTxt.includes(t)).join('/'));
  assert(/义译 \+ 例句/.test(flashTxt) && /看这句义译/.test(flashTxt), '闪卡显示「义译 + 例句」与「看这句义译」',
    JSON.stringify(flashTxt.slice(0, 260)));

  assert(cdp.exceptions().length === 0, '全程无 JS 异常', 'exceptions=' + cdp.exceptions().length);
  cdp.ws.close();
  try { await fetch(CDP_HTTP + '/json/close/' + page.id); } catch (e) { /* 忽略 */ }

  console.log('\n--- 汇总 ---');
  if (failures.length) { console.log('FAILS:\n - ' + failures.join('\n - ')); console.log('WORDING_AUDIT_PASS: NO'); process.exit(1); }
  console.log('WORDING_AUDIT_PASS: YES');
}
main().catch((e) => { console.error('ERROR', e); console.log('WORDING_AUDIT_PASS: NO'); process.exit(1); });
