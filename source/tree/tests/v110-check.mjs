#!/usr/bin/env node
/**
 * v1.10 回归：更新改为手动触发 / 更新日志只写功能 / 更新后提示。
 *
 *  1) 启动只做静默版本检查，绝不下载新页面、绝不替换、绝不跳下载页；
 *  2) 「我的 → 检查更新」同样只查询，不产生任何更新动作；
 *  3) 只有点「立即更新」才下载并应用新页面（或打开下载页）；
 *  4) 开屏提示仍在，且明确「不会自动更新」，按钮接到手动更新；
 *  5) 更新日志只列功能变化，官网与 App 同源；
 *  6) 版本号变化后第一次打开提示「已更新到 vX」并附本次日志。
 *
 * 用法：node tests/v110-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';

const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }

const FILE = '/workspace/背语雁.html';
const ROOT = '/workspace/wenyan-recite';
const results = [];
function check(name, ok, extra) {
  results.push({ name, ok: !!ok, extra: extra == null ? '' : String(extra) });
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  [' + extra + ']' : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- 1. 静态：版本、日志内容、官网 ---------------- */
console.log('\n[1] 更新日志内容与版本号');
const upd = await import('../src/update.js');
const notes = upd.RELEASE_NOTES;
check('版本号为 1.14.0 / 116', upd.APP_VERSION === '1.14.0' && upd.APP_VERSION_CODE === 116,
  upd.APP_VERSION + ' / ' + upd.APP_VERSION_CODE);
check('内置 10 个版本更新日志', notes.length === 10, notes.map((r) => r.version).join(','));
// v1.13.2（彩色磁贴）/ v1.13.1（紧凑化）都是如实的小修订，分别写 3 / 2 条功能变化；
// 其余历史大版本仍要求每版 ≥4 条。这里按「最近三个版本 ≥2 条，其余 ≥4 条」核对。
check('每个版本都有功能条目', notes.every((r, i) => (r.items || []).length >= (i <= 2 ? 2 : 4)));
const allLines = notes.reduce((a, r) => a.concat(r.items || []), []);
const banned = /同步|构建|校验|签名|脚本|发布|打包|SHA|git|deploy|versionCode|测试通过|回下载|逐字节|清单生成/;
check('更新日志不含操控端内容', !allLines.some((l) => banned.test(l)),
  allLines.filter((l) => banned.test(l)).join(' | '));
check('条目都以功能动词开头', allLines.every((l) => /^(新增|调整|删除|修复|优化) · /.test(l)));

const cl = JSON.parse(readFileSync(ROOT + '/deploy/changelog.json', 'utf8'));
check('官网历史日志 10 个版本', cl.releases.length === 10);
check('官网日志与 App 内置同源', cl.releases[0].items.join('|') === notes[0].items.join('|'));
const site = readFileSync(ROOT + '/deploy/index.html', 'utf8');
check('官网改为读取 changelog.json', site.indexOf("manifestHref('changelog.json')") >= 0 && site.indexOf('renderHistory') >= 0);
check('官网不再宣称静默热更新', site.indexOf('静默热更新') < 0 && site.indexOf('只静默替换') < 0);
check('官网说明更新需手动确认', site.indexOf('点「立即更新」才下载') >= 0);
const vm = JSON.parse(readFileSync(ROOT + '/deploy/version.json', 'utf8'));
const au = JSON.parse(readFileSync(ROOT + '/deploy/app-update.json', 'utf8'));
check('清单 changelog 首行为本版', vm.changelog.startsWith('v1.14.0'));
check('清单 changelog 不含操控端内容', !banned.test(vm.changelog), vm.changelog.split('\n').filter((l) => banned.test(l)).join('|'));
check('内部备注不再写幕后操作', !/发布|签名|构建号|脚本|同步|校验/.test(au.devNotes || ''), au.devNotes);

/* ---------------- 浏览器环境 ---------------- */
const html = readFileSync(FILE);
const NEW_HTML = '<!doctype html><html><head><meta charset="utf-8"><script>var APP_VERSION=\'1.15.0\';</script></head><body><h1>MOCK_NEW_PAGE_OK</h1></body></html>';
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: exe,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

const baseManifest = {
  product: '背语雁',
  packageName: 'com.beiyuyan.wenyan',
  version: '1.15.0',
  versionCode: 1150,
  apkVersion: '1.15.0',
  apkVersionCode: 1150,
  webVersion: '1.15.0',
  webVersionCode: 1150,
  minVersionCode: 100,
  releaseDate: '2026-11-08',
  minSdk: 21,
  webUrl: './app/',
  webGzUrl: './app/index.html.gz',
  apkUrl: './背语雁.apk',
  apkSize: 380000,
  apkSha256: 'a'.repeat(64),
  changelog: 'v1.15.0 测试用更新\n新增 · 一个用于测试的功能'
};
const versionJson = () => JSON.stringify(baseManifest);
const appUpdateJson = () => JSON.stringify(Object.assign({}, baseManifest, { webHtmlUrl: './new.html', devNotes: '' }));

function jsonRespond(req, body, status) {
  return req.respond({
    status: status || 200,
    contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: body
  });
}

/** 每个 page 独立统计请求，避免互相干扰。 */
async function newPage(opts) {
  const o = opts || {};
  const hits = { version: 0, appUpdate: 0, newHtml: 0 };
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 900 });
  await page.evaluateOnNewDocument((seed) => {
    window.__UPDATE_BASE__ = 'https://xdbzys.github.io/beiyuyan/';
    if (seed.lastVersion) localStorage.setItem('wenyan_last_version', seed.lastVersion);
    if (seed.settings) localStorage.setItem('wenyan_settings', JSON.stringify(seed.settings));
    window.__opened = [];
    window.open = function (u) {
      window.__opened.push(String(u));
      return { closed: false, focus: function () {} };
    };
    window.__marker = 'original';
  }, o);
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = req.url();
    if (u.indexOf('version.json') >= 0) {
      hits.version += 1;
      jsonRespond(req, versionJson());
      return;
    }
    if (u.indexOf('app-update.json') >= 0) {
      hits.appUpdate += 1;
      if (o.noWeb) { jsonRespond(req, '{}', 404); return; }
      jsonRespond(req, appUpdateJson());
      return;
    }
    if (u.indexOf('new.html') >= 0) {
      hits.newHtml += 1;
      req.respond({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: NEW_HTML
      });
      return;
    }
    req.continue();
  });
  await page.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'load' });
  return { page, hits };
}

async function goMe(page) {
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.indexOf('我的') >= 0);
    if (b) b.click();
  });
  await sleep(500);
}

/* ---------------- 2. 启动绝不自动更新 ---------------- */
console.log('\n[2] 启动只检查、不更新');
const A = await newPage({ settings: { autoNext: false, splashUpdate: false, skipUpdateCode: 0 } });
await sleep(4200);
const boot = await A.page.evaluate(() => ({
  marker: window.__marker,
  opened: (window.__opened || []).length,
  lastVersion: localStorage.getItem('wenyan_last_version'),
  hasTabbar: !!document.querySelector('.tabbar')
}));
check('启动确实做了静默版本检查', A.hits.version > 0, 'version=' + A.hits.version);
check('启动未下载新页面', A.hits.newHtml === 0, 'newHtml=' + A.hits.newHtml);
check('启动未打开下载页', boot.opened === 0);
check('启动未替换页面', boot.marker === 'original' && boot.hasTabbar);
check('启动写入当前版本号', boot.lastVersion === '1.14.0', boot.lastVersion);

/* ---------------- 3. 「检查更新」也只查询 ---------------- */
console.log('\n[3] 检查更新只查询');
await goMe(A.page);
await A.page.evaluate(() => {
  const b = document.querySelector('.updateActions .primary');
  if (b) b.click();
});
await sleep(1500);
const afterCheck = await A.page.evaluate(() => ({
  marker: window.__marker,
  opened: (window.__opened || []).length,
  card: document.querySelector('.updateCard') ? document.querySelector('.updateCard').innerText : '',
  hasApply: Array.from(document.querySelectorAll('.updateBtns button')).some((b) => b.innerText.indexOf('立即更新') >= 0)
}));
check('点检查更新后仍未下载新页面', A.hits.newHtml === 0, 'newHtml=' + A.hits.newHtml);
check('点检查更新后仍未替换页面', afterCheck.marker === 'original');
check('点检查更新后仍未跳转', afterCheck.opened === 0);
check('检查结果显示发现新版本', /发现新版本 v1\.15\.0/.test(afterCheck.card), afterCheck.card.slice(0, 40).replace(/\s+/g, ' '));
check('提供「立即更新」按钮', afterCheck.hasApply);

/* ---------------- 4. 只有点「立即更新」才真正更新 ---------------- */
console.log('\n[4] 点立即更新才执行');
await A.page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.updateBtns button')).find((x) => x.innerText.indexOf('立即更新') >= 0);
  if (b) b.click();
});
await sleep(1800);
const appliedText = await A.page.evaluate(() => document.body.innerText);
check('点立即更新后才下载新页面', A.hits.newHtml > 0, 'newHtml=' + A.hits.newHtml);
check('新页面已应用（页面被替换）', appliedText.indexOf('MOCK_NEW_PAGE_OK') >= 0, appliedText.slice(0, 40).replace(/\s+/g, ' '));

/* ---------------- 5. 开屏提示仍在，按钮接到手动更新 ---------------- */
console.log('\n[5] 开屏提示只提示不更新');
const B = await newPage({ noWeb: true, settings: { autoNext: false, splashUpdate: true, skipUpdateCode: 0 } });
await sleep(3300);
const splash = await B.page.evaluate(() => {
  const c = document.querySelector('.splashCard');
  return { exists: !!c, text: c ? c.innerText : '' };
});
check('发现新版本仍会开屏提示', splash.exists && /发现新版本 v1\.15\.0/.test(splash.text), splash.text.slice(0, 40).replace(/\s+/g, ' '));
check('弹窗明确不会自动更新', /不会自动更新/.test(splash.text));
check('弹窗出现时未自动下载', B.hits.newHtml === 0 && B.hits.version > 0);
await B.page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.splashCard button')).find((x) => x.innerText.indexOf('立即更新') >= 0);
  if (b) b.click();
});
await sleep(900);
const opened = await B.page.evaluate(() => (window.__opened || []).slice());
check('开屏点立即更新才打开下载页', opened.length > 0, opened[0] || '');

/* ---------------- 6. 更新日志入口 ---------------- */
console.log('\n[6] 我的页更新日志');
const D = await newPage({ settings: { autoNext: false, splashUpdate: false } });
await sleep(700);
await goMe(D.page);
await D.page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.updateActions button')).find((x) => x.innerText.indexOf('更新日志') >= 0);
  if (b) b.click();
});
await sleep(400);
const rn = await D.page.evaluate(() => ({
  heads: Array.from(document.querySelectorAll('.releaseItem h4')).map((x) => x.innerText),
  lines: document.querySelectorAll('.releaseLine').length,
  hint: document.querySelector('.releaseNotesHint') ? document.querySelector('.releaseNotesHint').innerText : ''
}));
check('更新日志展示 10 个版本', rn.heads.length === 10 && rn.heads[0] === 'v1.14.0', rn.heads.join(','));
check('更新日志有多条功能条目', rn.lines >= 15, rn.lines + ' 条');
check('日志提示不含操控端词', !banned.test(rn.hint), rn.hint);

/* ---------------- 7. 更新完成后提示 ---------------- */
console.log('\n[7] 更新完成后首次打开');
const C = await newPage({ lastVersion: '1.9.0', settings: { autoNext: false, splashUpdate: false } });
await sleep(1000);
const done = await C.page.evaluate(() => {
  const c = document.querySelector('.splashCard');
  return { exists: !!c, text: c ? c.innerText : '' };
});
check('版本变化后提示已更新', done.exists && /已更新到 v1\.14\.0/.test(done.text), done.text.slice(0, 40).replace(/\s+/g, ' '));
check('提示里带本次更新日志', /本次更新内容|更新日志/.test(done.text) && /新增 · |调整 · |修复 · /.test(done.text));
await C.page.evaluate(() => {
  const b = document.querySelector('.splashBtns .primary');
  if (b) b.click();
});
await sleep(300);
check('点「知道了」后关闭', await C.page.evaluate(() => !document.querySelector('.splashCard')));

await browser.close();
server.close();

const failed = results.filter((r) => !r.ok);
console.log('\n' + '='.repeat(46));
console.log((failed.length ? 'V110_PASS: NO' : 'V110_PASS: YES') + '  ' + (results.length - failed.length) + '/' + results.length);
if (failed.length) {
  console.log('失败明细：');
  failed.forEach((r) => console.log('  - ' + r.name + (r.extra ? '  [' + r.extra + ']' : '')));
}
process.exit(failed.length ? 1 : 0);
