#!/usr/bin/env node
/**
 * v1.11 回归：软件内官网/网页版入口 · 官网与网页版打开速度 · 官网图片统一软件图标。
 *
 *  1) 「我的」新增两个跳转按钮，点击走 APK 外链桥接打开正确地址；
 *  2) 官网首屏不依赖联网请求即可显示版本信息与更新日志；
 *  3) 网页版有首屏载入画面、SW 缓存随版本更新且导航走后台更新；
 *  4) 官网 logo / 主视觉 / 分享图全部使用软件图标，主色为图标同款红色；
 *  5) 版本号、日志同源、日志纯净等常规约束。
 *
 * 用法：node tests/v111-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const CANDIDATES = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }

const ROOT = '/workspace/wenyan-recite';
const DEPLOY = path.join(ROOT, 'deploy');
const results = [];
function check(name, ok, extra) {
  results.push({ name, ok: !!ok, extra: extra == null ? '' : String(extra) });
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  [' + extra + ']' : ''));
}
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

/* ---------------- 1. 版本与日志 ---------------- */
console.log('\n[1] 版本号与更新日志');
const upd = await import('../src/update.js');
const notes = upd.RELEASE_NOTES;
check('版本号为 1.14.0 / 116',
  upd.APP_VERSION === '1.14.0' && upd.APP_VERSION_CODE === 116,
  upd.APP_VERSION + ' / ' + upd.APP_VERSION_CODE);
check('内置 10 个版本日志，最新为 v1.14.0',
  notes.length === 10 && notes[0].version === 'v1.14.0',
  notes.map((r) => r.version).join(','));
const allLines = notes.reduce((a, r) => a.concat(r.items || []), []);
const banned = /同步|构建|校验|签名|脚本|发布|打包|SHA|git|deploy|versionCode|测试通过|逐字节|清单生成|操控端|服务端/;
check('日志不含操控端 / 幕后操作内容',
  !allLines.some((l) => banned.test(l)), allLines.filter((l) => banned.test(l)).join(' | '));
check('日志条目都以功能动词开头',
  allLines.every((l) => /^(新增|调整|删除|修复|优化) · /.test(l)));

const pkg = JSON.parse(read('package.json'));
const manifest = JSON.parse(read('deploy/version.json'));
const changelog = JSON.parse(read('deploy/changelog.json'));
const appUpdate = JSON.parse(read('deploy/app-update.json'));
check('package.json / version.json 版本一致',
  pkg.version === '1.14.0' && manifest.version === '1.14.0' && manifest.versionCode === 116);
check('AndroidManifest 版本一致',
  /android:versionCode="116"/.test(read('android/AndroidManifest.xml'))
  && /android:versionName="1.14.0"/.test(read('android/AndroidManifest.xml')));
check('vite 入口 app-version 一致', /content="1\.14\.0"/.test(read('index.html')));
check('官网历史日志 10 个版本且与 App 内置同源',
  changelog.releases.length === 10 && changelog.releases.every(function (r, i) {
    return r.version === notes[i].version && r.items.join('|') === notes[i].items.join('|');
  }));
check('清单 changelog 首行为本版', manifest.changelog.startsWith('v1.14.0'));
check('清单 changelog 不含幕后操作内容', !banned.test(manifest.changelog));
check('内部备注不写幕后操作', !banned.test(appUpdate.devNotes || ''));

/* ---------------- 2. 软件内官网 / 网页版入口 ---------------- */
console.log('\n[2] 软件内跳转入口');
check('SITE_URL / WEB_APP_URL / PRIVACY_URL 均为 https 绝对地址',
  [upd.SITE_URL, upd.WEB_APP_URL, upd.PRIVACY_URL].every(function (u) {
    return /^https:\/\/xdbzys\.github\.io\/beiyuyan\//.test(u);
  }), upd.SITE_URL + ' | ' + upd.WEB_APP_URL);
const meSrc = read('src/pagesExtra.jsx');
check('「我的」有打开官网 / 打开网页版按钮',
  /siteEntryGroup/.test(meSrc)
  && /openExternal\(SITE_URL\)/.test(meSrc)
  && /openExternal\(WEB_APP_URL\)/.test(meSrc)
  && /打开官网/.test(meSrc) && /打开网页版/.test(meSrc));
check('「我的」还有隐私说明入口', /openExternal\(PRIVACY_URL\)/.test(meSrc));
const builtHtml = read('deploy/背语雁.html');
check('成品 HTML 内置三个站点地址',
  builtHtml.indexOf(upd.SITE_URL) >= 0
  && builtHtml.indexOf(upd.WEB_APP_URL) >= 0
  && builtHtml.indexOf(upd.PRIVACY_URL) >= 0);
check('UI 新增 globe / link 图标',
  /globe:/.test(read('src/ui.jsx')) && /link:/.test(read('src/ui.jsx')));

/* ---------------- 3. 官网图片与主色 ---------------- */
console.log('\n[3] 官网图片换成软件图标');
const site = read('deploy/index.html');
check('logo 使用软件图标文件', /class="logo"[\s\S]{0,300}?<img src="\.\/app\/icon\.svg/.test(site));
check('主视觉大图使用软件图标文件', /class="heroArt"[\s\S]{0,400}?<img src="\.\/app\/icon\.svg/.test(site));
check('官网不再有竹简 / 「雁」字旧图',
  !/竹简|>雁<|雁字|viewBox="0 0 320 340"/.test(site));
check('官网不再残留旧蓝色',
  !/#3b82f6|#1d4ed8|#1e3a8a|#93c5fd|#dbeafe|#eff6ff|#f0f7ff/.test(site));
check('meta theme-color 为图标红', /name="theme-color" content="#C62828"/.test(site));
check('分享图指向软件图标',
  /property="og:image" content="https:\/\/xdbzys\.github\.io\/beiyuyan\/app\/icon-512\.png"/.test(site));
check('favicon / PNG 图标文件齐全',
  ['deploy/favicon.ico', 'deploy/icon-192.png', 'deploy/icon-512.png',
    'deploy/app/icon.svg', 'deploy/app/icon-192.png', 'deploy/app/icon-512.png']
    .every((f) => existsSync(path.join(ROOT, f))));
const iconSvg = read('pwa-assets/icon.svg');
check('icon.svg 是红底黑「言」',
  /fill="#C62828"/.test(iconSvg) && /fill="#101010"/.test(iconSvg)
  && />言</.test(iconSvg));
check('deploy/app/icon.svg 与源图标一致', read('deploy/app/icon.svg') === iconSvg);
check('192 图标三处文件一致',
  ['deploy/icon-192.png', 'deploy/app/icon-192.png', 'pwa-assets/icon-192.png']
    .every((f) => readFileSync(path.join(ROOT, f)).equals(readFileSync(path.join(ROOT, 'pwa-assets/icon-192.png')))));
const privacy = read('deploy/privacy.html');
const jump = read('deploy/site/index.html');
check('隐私页 / 跳转页主色同为图标红',
  /#C62828/.test(privacy) && /#C62828/.test(jump)
  && !/#3b82f6/.test(privacy) && !/#3b82f6/.test(jump));
check('隐私页 logo 也使用软件图标', /class="logo"[\s\S]{0,200}?<img src="\.\/app\/icon\.svg/.test(privacy));
const iconScript = read('scripts/gen-icons.py');
check('图标生成脚本已改为红底黑「言」',
  /GLYPH = "言"/.test(iconScript)
  && /#C62828/.test(iconScript)
  && !/GLYPH = "雁"|竹简|BAMBOO_SEAMS|SLIP_FILL/.test(iconScript));

/* ---------------- 4. 官网 / 网页版打开速度 ---------------- */
console.log('\n[4] 打开速度优化');
const inlineMatch = /<script id="siteInlineData"[^>]*>([\s\S]*?)<\/script>/.exec(site);
check('官网有内联版本数据块', !!inlineMatch);
let inline = null;
try { inline = JSON.parse(inlineMatch[1]); } catch (e) { /* 下方断言会失败 */ }
check('内联数据可解析且与清单一致',
  !!inline && inline.version === manifest.version
  && inline.apkSize === manifest.apkSize && inline.changelog === manifest.changelog,
  inline ? inline.version + ' / ' + inline.apkSize : '解析失败');
check('内联日志与 changelog.json 同源',
  !!inline && JSON.stringify(inline.releases) === JSON.stringify(changelog.releases));
check('首屏先渲染内联数据，联网刷新放到空闲后',
  /readInlineData\(\)/.test(site) && /render\(inline, PAGE\)/.test(site)
  && /requestIdleCallback/.test(site) && /refreshInBackground/.test(site));
check('清单请求不再用时间戳破缓存',
  !/Date\.now\(\)/.test(site) && /cache: 'no-store'/.test(site) === false);
check('官网空闲时预取网页版',
  /rel = 'prefetch'/.test(site) && /resolveFrom\('\.\/app\/', PAGE\)/.test(site));
check('官网「在线使用」链接仍指向网页版', /class="btn btnPrimary" href="\.\/app\/"/.test(site));

const webHtml = read('deploy/app/index.html');
check('网页版与单文件版都有首屏载入画面',
  /id="bootSplash"/.test(webHtml) && /id="bootSplash"/.test(builtHtml));
check('载入画面用软件图标', /<svg width="76"[\s\S]{0,400}?fill="#C62828"/.test(webHtml));
const sw = read('deploy/app/sw.js');
check('SW 缓存名注入实际版本 1.14.0',
  /const CACHE_VERSION = '1\.14\.0';/.test(sw) && !/__APP_VERSION__/.test(sw));
check('SW 导航走缓存优先 + 后台更新',
  /request\.mode === 'navigate'/.test(sw) && /refresh\(request\)/.test(sw));
check('SW 保留凭据透传与离线兜底',
  /precacheUrl/.test(sw) && /caches\.match\('\.\/index\.html'\)/.test(sw));
check('pwa.mjs 构建时注入版本',
  /replace\(\/__APP_VERSION__\/g/.test(read('scripts/pwa.mjs')));

/* ---------------- 5. 浏览器实测 ---------------- */
console.log('\n[5] 浏览器实测');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip'
};
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (rel === '/' || rel === '/app' || rel === '/app/') rel = rel === '/' ? '/index.html' : '/app/index.html';
  const file = path.join(DEPLOY, rel);
  if (!file.startsWith(DEPLOY) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404); res.end('404'); return;
  }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;

const browser = await puppeteer.launch({
  executablePath: exe, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});
try {
  // 官网：直接掐断两个清单请求，验证首屏仍能显示版本与日志。
  const sitePage = await browser.newPage();
  await sitePage.setRequestInterception(true);
  sitePage.on('request', function (r) {
    if (/changelog\.json|version\.json/.test(r.url())) r.abort();
    else r.continue();
  });
  await sitePage.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await sitePage.waitForFunction(function () {
    var el = document.getElementById('versionLine');
    return el && /v1\.14\.0/.test(el.textContent);
  }, { timeout: 6000 }).catch(() => {});
  const noNetworkVersion = await sitePage.$eval('#versionLine', (el) => el.textContent);
  check('断网清单也显示 v1.14.0 版本信息', /v1\.14\.0/.test(noNetworkVersion), noNetworkVersion);
  const logText = await sitePage.$eval('#changelogBox', (el) => el.textContent);
  check('断网清单也显示累计更新日志', /v1\.14\.0/.test(logText) && /打开官网/.test(logText));
  const logoOk = await sitePage.evaluate(function () {
    var img = document.querySelector('.logo img');
    var hero = document.querySelector('.heroArt img');
    return { logo: !!img && img.naturalWidth > 0, hero: !!hero && hero.naturalWidth > 0,
      theme: document.querySelector('meta[name="theme-color"]').content };
  });
  check('官网 logo 与主视觉图片都加载成功', logoOk.logo && logoOk.hero,
    'logo=' + logoOk.logo + ' hero=' + logoOk.hero);
  check('官网运行时主题色为图标红', logoOk.theme === '#C62828', logoOk.theme);
  await sitePage.close();

  // 网页版：骨架在 React 挂载后消失，主界面正常出现。
  const appPage = await browser.newPage();
  await appPage.goto(base + '/app/', { waitUntil: 'domcontentloaded' });
  await appPage.waitForFunction(function () {
    return document.getElementById('bootSplash') === null
      && document.querySelectorAll('.tabbar button').length > 0;
  }, { timeout: 15000 }).catch(() => {});
  const appState = await appPage.evaluate(function () {
    return { splash: !!document.getElementById('bootSplash'),
      tabs: document.querySelectorAll('.tabbar button').length,
      title: document.title };
  });
  check('网页版载入画面被主界面替换', !appState.splash && appState.tabs >= 6,
    'splash=' + appState.splash + ' tabs=' + appState.tabs);
  await appPage.close();

  // 单文件版：「我的」里两个跳转按钮真实调用外链桥接。
  const mePage = await browser.newPage();
  await mePage.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await mePage.waitForFunction(function () {
    return document.querySelectorAll('.tabbar button').length > 0;
  }, { timeout: 15000 });
  await mePage.evaluate(function () {
    window.WenyanExternal = { open: function (u) { window.__opened = u; } };
    var tabs = Array.from(document.querySelectorAll('.tabbar button'));
    var me = tabs.find(function (b) { return /我的/.test(b.textContent); });
    if (me) me.click();
  });
  await new Promise((r) => setTimeout(r, 350));
  const entries = await mePage.evaluate(function () {
    var box = document.querySelector('.siteEntryGroup');
    if (!box) return { exists: false, buttons: [] };
    return { exists: true,
      buttons: Array.from(box.querySelectorAll('button.navBtn')).map(function (b) {
        return b.textContent.replace(/\s+/g, '').trim();
      }) };
  });
  check('「我的」显示两个跳转按钮',
    entries.exists && entries.buttons.length === 2
    && entries.buttons.some((t) => /打开官网/.test(t))
    && entries.buttons.some((t) => /打开网页版/.test(t)),
    entries.buttons.join(' | '));
  const openOfficial = await mePage.evaluate(function () {
    var box = document.querySelector('.siteEntryGroup');
    var b = Array.from(box.querySelectorAll('button.navBtn'))
      .find(function (x) { return /打开官网/.test(x.textContent); });
    b.click();
    return window.__opened;
  });
  check('点「打开官网」走外链桥接且地址正确', openOfficial === upd.SITE_URL, openOfficial);
  const openWeb = await mePage.evaluate(function () {
    var box = document.querySelector('.siteEntryGroup');
    var b = Array.from(box.querySelectorAll('button.navBtn'))
      .find(function (x) { return /打开网页版/.test(x.textContent); });
    b.click();
    return window.__opened;
  });
  check('点「打开网页版」走外链桥接且地址正确', openWeb === upd.WEB_APP_URL, openWeb);
  await mePage.close();
} finally {
  await browser.close();
  server.close();
}

const passed = results.filter((r) => r.ok).length;
console.log('\n=== v1.11 回归: ' + passed + '/' + results.length + ' PASS ===');
if (passed !== results.length) {
  results.filter((r) => !r.ok).forEach((r) => console.log('  FAILED: ' + r.name + ' ' + r.extra));
  process.exit(1);
}
