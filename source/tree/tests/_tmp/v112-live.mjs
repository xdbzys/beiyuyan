#!/usr/bin/env node
/** v1.12 线上无回归：官网与网页版在真实 GitHub Pages 上版本正确、滚轮/音效可用、无 JS 报错。 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync } from 'node:fs';

const exe = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }
const ROOT = 'https://xdbzys.github.io/beiyuyan/';
const T = '?t=' + Date.now();
const out = [];
function check(name, ok, extra) {
  out.push(!!ok);
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  [' + extra + ']' : ''));
}
const localVersion = JSON.parse(readFileSync('/workspace/wenyan-recite/deploy/version.json', 'utf8'));

const browser = await puppeteer.launch({
  executablePath: exe, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});
try {
  /* ---- 官网 ---- */
  const site = await browser.newPage();
  const siteErrs = [];
  site.on('pageerror', (e) => siteErrs.push(String(e)));
  site.on('console', (m) => { if (m.type() === 'error') siteErrs.push(m.text()); });
  await site.goto(ROOT + T, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await site.waitForFunction(function (v) {
    var el = document.getElementById('versionLine');
    return el && el.textContent.indexOf(v) >= 0;
  }, { timeout: 20000 }, 'v' + localVersion.version).catch(() => {});
  await site.waitForFunction(function () {
    var l = document.querySelector('.logo img');
    var h = document.querySelector('.heroArt img');
    return l && l.complete && l.naturalWidth > 0 && h && h.complete && h.naturalWidth > 0;
  }, { timeout: 20000 }).catch(() => {});
  const s = await site.evaluate(function () {
    var logo = document.querySelector('.logo img');
    var hero = document.querySelector('.heroArt img');
    return {
      version: (document.getElementById('versionLine') || {}).textContent || '',
      log: (document.getElementById('changelogBox') || {}).textContent || '',
      logo: !!logo && logo.naturalWidth > 0,
      hero: !!hero && hero.naturalWidth > 0,
      theme: (document.querySelector('meta[name="theme-color"]') || {}).content
    };
  });
  check('线上官网显示 v' + localVersion.version,
    s.version.indexOf('v' + localVersion.version) >= 0, s.version.slice(0, 50));
  check('线上官网更新日志含本版答题音效',
    /v1\.12\.0/.test(s.log) && /答题音效/.test(s.log) && /滚轮/.test(s.log),
    s.log.slice(0, 60).replace(/\s+/g, ' '));
  check('线上官网 logo / 主视觉均为软件图标', s.logo && s.hero);
  check('线上官网主题色为图标红', s.theme === '#C62828', s.theme);
  check('线上官网无 JS 报错', siteErrs.length === 0, siteErrs.join(' | ').slice(0, 120));
  await site.close();

  /* ---- 网页版 ---- */
  const app = await browser.newPage();
  const appErrs = [];
  app.on('pageerror', (e) => appErrs.push(String(e)));
  app.on('console', (m) => { if (m.type() === 'error') appErrs.push(m.text()); });
  await app.goto(ROOT + 'app/' + T, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await app.waitForFunction(() => document.getElementById('bootSplash') === null
    && document.querySelectorAll('.tabbar button').length > 0, { timeout: 25000 }).catch(() => {});
  const a = await app.evaluate(function () {
    return {
      splash: !!document.getElementById('bootSplash'),
      tabs: document.querySelectorAll('.tabbar button').length,
      version: (document.querySelector('meta[name="app-version"]') || {}).content
    };
  });
  check('线上网页版载入画面被替换、主界面就绪', !a.splash && a.tabs >= 6,
    'splash=' + a.splash + ' tabs=' + a.tabs);
  check('线上网页版版本号为 ' + localVersion.version,
    a.version === localVersion.version, a.version);

  // 设置面板：滚轮 10 档 + 音效开关 / 更换按钮
  await app.evaluate(function () {
    var b = document.querySelector('.configSummary');
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 500));
  const cfg = await app.evaluate(function () {
    var p = document.querySelector('.gapWheelRow .wheelPicker');
    var row = Array.from(document.querySelectorAll('.configPanel .settingsSwitchRow'))
      .find(function (r) { return /答题音效/.test(r.innerText); });
    return {
      wheel: !!p,
      options: p ? p.querySelectorAll('[role="option"]').length : -1,
      selected: p && p.querySelector('.wheelItem.on')
        ? p.querySelector('.wheelItem.on').innerText.trim() : '',
      soundRow: row ? row.innerText.replace(/\s+/g, ' ') : ''
    };
  });
  check('线上网页版有 10 档间隔滚轮', cfg.wheel && cfg.options === 10,
    '档位=' + cfg.options + ' 选中=' + cfg.selected);
  check('线上网页版有答题音效开关与更换按钮',
    /答题音效/.test(cfg.soundRow) && /更换/.test(cfg.soundRow), cfg.soundRow.slice(0, 60));

  await app.evaluate(function () {
    var row = Array.from(document.querySelectorAll('.configPanel .settingsSwitchRow'))
      .find(function (r) { return /答题音效/.test(r.innerText); });
    if (!row) return;
    var b = Array.from(row.querySelectorAll('button')).find(function (x) { return x.innerText.trim() === '更换'; });
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 400));
  const picker = await app.evaluate(function () {
    return {
      open: !!document.querySelector('.soundPicker'),
      packs: document.querySelectorAll('.soundPackItem').length,
      names: Array.from(document.querySelectorAll('.soundPackItem .spInfo b')).map(function (x) { return x.innerText.trim(); })
    };
  });
  check('线上网页版更换面板列出 5 套音效',
    picker.open && picker.packs === 5 && picker.names.indexOf('电子滴答') >= 0,
    picker.names.join('/'));
  check('线上网页版无 JS 报错', appErrs.length === 0, appErrs.join(' | ').slice(0, 120));
  await app.close();
} finally {
  await browser.close();
}
const pass = out.filter(Boolean).length;
console.log('\n=== 线上无回归: ' + pass + '/' + out.length + ' PASS ===');
if (pass !== out.length) process.exit(1);
