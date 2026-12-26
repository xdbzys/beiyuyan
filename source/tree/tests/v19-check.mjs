#!/usr/bin/env node
/**
 * v1.9 回归：句式覆盖全部考点 / 官网图标 / 开屏更新提示 / 护眼模式。
 *
 *  1) 句式 9 类、44 条例句、34 个固定结构，分 5 组；展开/收起按钮有效；
 *  2) 官网 index.html 同时给出 ico / png / svg / apple-touch-icon，文件真实存在；
 *  3) 护眼主题：设置里三档可选，选中后 data-theme=eye 且写入 localStorage，刷新仍在；
 *  4) 开屏更新：拦截版本清单返回更高版本 → 弹窗出现；「以后再说」关掉本次但重载再现；
 *     「不再提示这个版本」写入 skipUpdateCode，重载不再弹；换更高版本仍会弹。
 *
 * 用法：node tests/v19-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';

const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }

const FILE = '/workspace/背语雁.html';
const results = [];
function check(name, ok, extra) {
  results.push({ name, ok: !!ok, extra: extra == null ? '' : String(extra) });
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  [' + extra + ']' : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- 1. 静态：句式数据 + 官网图标 ---------------- */
console.log('\n[1] 句式数据与官网图标');
const core = await import('../src/core.js');
const patterns = core.syntaxPatterns;
const structs = patterns.reduce((n, p) => n + (p.structures || []).length, 0);
const examples = patterns.reduce((n, p) => n + (p.examples || []).length, 0);
check('句式共 9 类', patterns.length === 9, patterns.length + ' 类');
check('每类都有例句', patterns.every((p) => (p.examples || []).length >= 3), patterns.map((p) => (p.examples || []).length).join('/'));
check('固定结构 34 条', structs === 34, structs + ' 条');
check('固定结构分 5 组', new Set(patterns.find((p) => p.id === 'fixed').structures.map((s) => s.group)).size === 5);
check('每条固定结构都有例句与译文', patterns.find((p) => p.id === 'fixed').structures.every((s) => s.example && s.translation && s.source));
const covered = ['judgment', 'passive', 'omission', 'obj-front', 'attrib-post', 'adverbial-post', 'subject-post', 'interrogative', 'fixed'];
check('高考句式考点齐全', covered.every((id) => patterns.some((p) => p.id === id)), covered.join(','));

const siteHtml = readFileSync('/workspace/wenyan-recite/deploy/index.html', 'utf8');
check('官网引用 favicon.ico', siteHtml.indexOf('href="./favicon.ico') >= 0);
check('官网引用 PNG 图标', siteHtml.indexOf('icon-192.png') >= 0);
check('官网引用 apple-touch-icon', siteHtml.indexOf('rel="apple-touch-icon"') >= 0);
check('官网引用 SVG 图标（带缓存版本）', siteHtml.indexOf('icon.svg?v=3') >= 0);
check('图标文件真实存在', ['favicon.ico', 'icon-192.png', 'icon-512.png'].every((f) => existsSync('/workspace/wenyan-recite/deploy/' + f)));

/* ---------------- 启动本地服务（供开屏更新测试） ---------------- */
const html = readFileSync(FILE);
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

let remote = { version: '1.15.0', versionCode: 1150, apkVersion: '1.15.0', apkVersionCode: 1150 };
const manifestJson = () => JSON.stringify({
  product: '背语雁',
  packageName: 'com.beiyuyan.wenyan',
  version: remote.version,
  versionCode: remote.versionCode,
  apkVersion: remote.apkVersion,
  apkVersionCode: remote.apkVersionCode,
  webVersion: remote.version,
  webVersionCode: remote.versionCode,
  webUrl: './app/',
  webGzUrl: './app/index.html.gz',
  apkSize: 370000,
  apkSha256: 'a'.repeat(64),
  minVersionCode: 100,
  apkUrl: './背语雁.apk',
  changelog: 'v1.15.0 测试用更新\n修复若干问题',
  releaseDate: '2026-11-08',
  minSdk: 21
});

async function newPage(url) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 900 });
  // 单文件网页版不注入更新地址；这里模拟 APK 里 MainActivity 注入的站点根，
  // 才能触发开屏更新提示的真实分支。
  await page.evaluateOnNewDocument(() => { window.__UPDATE_BASE__ = 'https://xdbzys.github.io/beiyuyan/'; });
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = req.url();
    if (u.indexOf('version.json') >= 0) {
      req.respond({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: manifestJson() });
      return;
    }
    if (u.indexOf('app-update.json') >= 0) {
      req.respond({ status: 404, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' });
      return;
    }
    req.continue();
  });
  await page.goto(url, { waitUntil: 'load' });
  return page;
}

try {
  /* ---------------- 2. 护眼模式 ---------------- */
  console.log('\n[2] 护眼模式');
  const page = await newPage('http://127.0.0.1:' + port + '/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('wenyan_settings', JSON.stringify({ autoNext: false, theme: 'light' }));
    location.reload();
  });
  await sleep(1000);
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.includes('我的'));
    if (b) b.click();
  });
  await sleep(500);
  const themeLabels = await page.evaluate(() => Array.from(document.querySelectorAll('.settingsGroup .segmented button')).map((b) => b.innerText.trim()));
  check('设置里有浅色/深色/护眼三档', themeLabels.indexOf('护眼') >= 0 && themeLabels.indexOf('深色') >= 0 && themeLabels.indexOf('浅色') >= 0, themeLabels.join('/'));
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.settingsGroup .segmented button')).find((x) => x.innerText.trim() === '护眼');
    if (b) b.click();
  });
  await sleep(500);
  const eyeState = await page.evaluate(() => ({
    attr: document.documentElement.getAttribute('data-theme'),
    saved: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').theme,
    bg: getComputedStyle(document.body).backgroundColor
  }));
  check('切护眼后 data-theme=eye', eyeState.attr === 'eye', eyeState.attr);
  check('护眼选择已持久化', eyeState.saved === 'eye', eyeState.saved);
  check('护眼底色是豆沙绿', /rgb\(220,\s*236,\s*221\)/.test(eyeState.bg), eyeState.bg);
  await page.reload({ waitUntil: 'load' });
  await sleep(900);
  check('刷新后仍是护眼', (await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'eye');
  const beforeTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await page.evaluate(() => { const b = document.querySelector('.themeBtn'); if (b) b.click(); });
  await sleep(500);
  const cycle = await page.evaluate(() => ({
    after: document.documentElement.getAttribute('data-theme'),
    saved: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').theme
  }));
  check('顶栏主题按钮从护眼循环回浅色', beforeTheme === 'eye' && cycle.after === 'light' && cycle.saved === 'light', JSON.stringify({ beforeTheme, ...cycle }));

  /* ---------------- 3. 开屏更新提示 ---------------- */
  console.log('\n[3] 开屏更新提示');
  const p2 = await newPage('http://127.0.0.1:' + port + '/');
  await p2.evaluateOnNewDocument(() => {
    // 只在首次导航写入，后续 reload 保留「不再提示」记录，否则会把自己的断言重置掉
    if (!localStorage.getItem('wenyan_settings')) {
      localStorage.setItem('wenyan_settings', JSON.stringify({ autoNext: false, splashUpdate: true, skipUpdateCode: 0 }));
    }
  });
  await p2.reload({ waitUntil: 'load' });
  await sleep(3200);
  const splash = await p2.evaluate(() => {
    const card = document.querySelector('.splashCard');
    return {
      exists: !!card,
      text: card ? card.innerText.replace(/\s+/g, ' ') : '',
      btns: card ? Array.from(card.querySelectorAll('button')).map((b) => b.innerText.trim()) : []
    };
  });
  check('发现新版本时开屏弹窗出现', splash.exists, splash.text.slice(0, 50));
  check('弹窗显示新版本号与当前版本', /发现新版本 v1\.15\.0/.test(splash.text) && /当前 v/.test(splash.text), splash.text.slice(0, 60));
  check('弹窗有立即更新/以后再说/不再提示', splash.btns.some((t) => t.indexOf('立即更新') >= 0) && splash.btns.some((t) => t.indexOf('以后再说') >= 0) && splash.btns.some((t) => t.indexOf('不再提示') >= 0), splash.btns.join('|'));

  await p2.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.splashCard button')).find((x) => x.innerText.indexOf('以后再说') >= 0);
    if (b) b.click();
  });
  await sleep(300);
  check('「以后再说」关闭本次弹窗', (await p2.evaluate(() => !document.querySelector('.splashCard'))));
  await p2.reload({ waitUntil: 'load' });
  await sleep(3200);
  check('只用「以后再说」时下次启动仍提示', await p2.evaluate(() => !!document.querySelector('.splashCard')));

  await p2.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.splashCard button')).find((x) => x.innerText.indexOf('不再提示') >= 0);
    if (b) b.click();
  });
  await sleep(300);
  const skipState = await p2.evaluate(() => ({
    closed: !document.querySelector('.splashCard'),
    code: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').skipUpdateCode
  }));
  check('「不再提示」关闭弹窗并记录版本号', skipState.closed && Number(skipState.code) === 1150, JSON.stringify(skipState));
  await p2.reload({ waitUntil: 'load' });
  await sleep(3200);
  check('同一版本不再提示', await p2.evaluate(() => !document.querySelector('.splashCard')));

  // 换一个更高版本：应当重新提示
  remote = { version: '1.15.1', versionCode: 1151, apkVersion: '1.15.1', apkVersionCode: 1151 };
  await p2.reload({ waitUntil: 'load' });
  await sleep(3200);
  const again = await p2.evaluate(() => {
    const c = document.querySelector('.splashCard');
    return { exists: !!c, text: c ? c.innerText.replace(/\s+/g, ' ') : '' };
  });
  check('出现更高版本时重新提示', again.exists && /v1\.15\.1/.test(again.text), again.text.slice(0, 40));

  // 总开关关闭后不提示
  await p2.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('wenyan_settings') || '{}');
    s.splashUpdate = false;
    localStorage.setItem('wenyan_settings', JSON.stringify(s));
    location.reload();
  });
  await sleep(3200);
  check('关闭「开屏提示新版本」后不弹', await p2.evaluate(() => !document.querySelector('.splashCard')));

  /* ---------------- 4. 页面内固定结构交互 ---------------- */
  console.log('\n[4] 句式页固定结构');
  const p3 = await browser.newPage();
  await p3.setViewport({ width: 390, height: 900 });
  await p3.goto(FILE.startsWith('/') ? 'file://' + FILE : FILE, { waitUntil: 'load' });
  await sleep(900);
  await p3.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((x) => x.innerText.includes('句式'));
    if (b) b.click();
  });
  await sleep(500);
  await p3.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.typeFilterRow button')).find((x) => x.innerText.trim() === '固定句式');
    if (b) b.click();
  });
  await sleep(400);
  const collapsed = await p3.evaluate(() => ({
    items: document.querySelectorAll('.structItem').length,
    groups: document.querySelectorAll('.structGroup').length,
    toggle: document.querySelector('.structToggle') ? document.querySelector('.structToggle').innerText : ''
  }));
  check('收起时每组露 2 条', collapsed.items === 10 && collapsed.groups === 5, JSON.stringify(collapsed));
  await p3.evaluate(() => { const b = document.querySelector('.structToggle'); if (b) b.click(); });
  await sleep(400);
  const expanded = await p3.evaluate(() => ({
    items: document.querySelectorAll('.structItem').length,
    toggle: document.querySelector('.structToggle') ? document.querySelector('.structToggle').innerText : ''
  }));
  check('展开后 34 条全出', expanded.items === 34, JSON.stringify(expanded));
  check('展开按钮变为收起', /收起/.test(expanded.toggle), expanded.toggle);
  await p3.evaluate(() => { const b = document.querySelector('.structToggle'); if (b) b.click(); });
  await sleep(300);
  check('再点恢复收起', (await p3.evaluate(() => document.querySelectorAll('.structItem').length)) === 10);
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log('\n' + '='.repeat(52));
console.log('用例 ' + results.length + ' 条，通过 ' + (results.length - failed.length) + ' 条，失败 ' + failed.length + ' 条');
if (failed.length) {
  failed.forEach((f) => console.log('  ✗ ' + f.name + (f.extra ? ' → ' + f.extra : '')));
  console.log('V19_PASS: NO');
  process.exit(1);
}
console.log('V19_PASS: YES');
