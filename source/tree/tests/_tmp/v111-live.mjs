#!/usr/bin/env node
/** v1.11 线上无回归：官网与网页版在真实 GitHub Pages 上打开无 JS 错误、内容正确。 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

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

const browser = await puppeteer.launch({
  executablePath: exe, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});
try {
  // 官网
  const site = await browser.newPage();
  const siteErrs = [];
  site.on('pageerror', (e) => siteErrs.push(String(e)));
  site.on('console', (m) => { if (m.type() === 'error') siteErrs.push(m.text()); });
  await site.goto(ROOT + T, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await site.waitForFunction(() => {
    var el = document.getElementById('versionLine');
    return el && /v1\.11\.0/.test(el.textContent);
  }, { timeout: 10000 }).catch(() => {});
  // 线上图片需要等实际下载完成，domcontentloaded 时可能尚未解码
  await site.waitForFunction(function () {
    var l = document.querySelector('.logo img');
    var h = document.querySelector('.heroArt img');
    return l && l.complete && l.naturalWidth > 0
      && h && h.complete && h.naturalWidth > 0;
  }, { timeout: 15000 }).catch(() => {});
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
  check('线上官网显示 v1.11.0', /v1\.11\.0/.test(s.version), s.version.slice(0, 40));
  check('线上官网显示累计更新日志', /v1\.11\.0/.test(s.log) && /打开官网/.test(s.log));
  check('线上官网 logo / 主视觉均为软件图标', s.logo && s.hero);
  check('线上官网主题色为图标红', s.theme === '#C62828', s.theme);
  check('线上官网无 JS 报错', siteErrs.length === 0, siteErrs.join(' | ').slice(0, 120));
  await site.close();

  // 网页版
  const app = await browser.newPage();
  const appErrs = [];
  app.on('pageerror', (e) => appErrs.push(String(e)));
  app.on('console', (m) => { if (m.type() === 'error') appErrs.push(m.text()); });
  await app.goto(ROOT + 'app/' + T, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await app.waitForFunction(() => document.getElementById('bootSplash') === null
    && document.querySelectorAll('.tabbar button').length > 0, { timeout: 20000 }).catch(() => {});
  const a = await app.evaluate(function () {
    return {
      splash: !!document.getElementById('bootSplash'),
      tabs: document.querySelectorAll('.tabbar button').length,
      version: (document.querySelector('meta[name="app-version"]') || {}).content
    };
  });
  check('线上网页版载入画面被替换、主界面就绪', !a.splash && a.tabs >= 6,
    'splash=' + a.splash + ' tabs=' + a.tabs);
  check('线上网页版版本号为 1.11.0', a.version === '1.11.0', a.version);
  // 「我的」页入口
  await app.evaluate(function () {
    var t = Array.from(document.querySelectorAll('.tabbar button'))
      .find((b) => /我的/.test(b.textContent));
    if (t) t.click();
  });
  await new Promise((r) => setTimeout(r, 350));
  const entries = await app.evaluate(function () {
    var b = document.querySelector('.siteEntryGroup');
    return b ? b.innerText.replace(/\s+/g, ' ') : '';
  });
  check('线上网页版「我的」有官网 / 网页版入口',
    /打开官网/.test(entries) && /打开网页版/.test(entries), entries.slice(0, 80));
  check('线上网页版无 JS 报错', appErrs.length === 0, appErrs.join(' | ').slice(0, 120));
  await app.close();
} finally {
  await browser.close();
}
const pass = out.filter(Boolean).length;
console.log('\n=== 线上无回归: ' + pass + '/' + out.length + ' PASS ===');
if (pass !== out.length) process.exit(1);
