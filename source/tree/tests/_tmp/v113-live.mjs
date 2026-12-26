#!/usr/bin/env node
/**
 * v1.14.0 线上无回归校验（真实 GitHub Pages）。
 *
 * 两部分：
 *   A. 线上静态产物：version.json / changelog.json / app/index.html / app/sw.js /
 *      官网 index.html / 站内 APK 的版本、大小与 SHA-256 均与本地 deploy 一致。
 *   B. 线上浏览器实测：官网版本与图标、网页版 2 列 × 3 行彩色磁贴（不点开更多设置）、
 *      开/关两态配色、题目与四个选项首屏可见、点整块切换、音量键标签不含「软件版」、
 *      「答后展开词条全文」收在「更多设置」里、答后展开词条全文、无 JS 报错。
 *
 * 静态核对刻意放进已打开的同源页面里执行：本沙箱到 GitHub Pages 的 Node fetch /
 * curl 子进程会间歇性挂起，浏览器连接已预热且更稳定；大文件（~930KB HTML、386KB APK）
 * 也只在页面内处理，跨 CDP 只回传很小的结果对象，避免协议超时。
 *
 * 用法：node tests/_tmp/v113-live.mjs
 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync } from 'node:fs';
import crypto from 'node:crypto';

const exe = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }

const ROOT = 'https://xdbzys.github.io/beiyuyan/';
// GitHub Pages 对带查询参数的请求会触发回源并长时间挂起，这里用不带参数的 URL。
const T = '';
const DEPLOY = '/workspace/wenyan-recite/deploy';
const localVersion = JSON.parse(readFileSync(DEPLOY + '/version.json', 'utf8'));
const localApkBytes = readFileSync(DEPLOY + '/背语雁.apk');
const localApkSha = crypto.createHash('sha256').update(localApkBytes).digest('hex');
const out = [];
function check(name, ok, extra) {
  out.push(!!ok);
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  [' + extra + ']' : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: exe, headless: 'new', protocolTimeout: 180000,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});
try {
  /* ==================== A. 线上静态产物（页面内计算，只回传小结果） ==================== */
  console.log('=== A. 线上静态产物核对（目标 v' + localVersion.version + ' / ' + localVersion.versionCode + '）===');
  const probe = await browser.newPage();
  await probe.goto(ROOT + 'index.html' + T, { waitUntil: 'domcontentloaded', timeout: 45000 });
  let R;
  try {
    R = await probe.evaluate(async function (args) {
      var ROOT = args.ROOT;
      var local = args.local;
      async function text(rel) {
        var r = await fetch(ROOT + encodeURI(rel), { cache: 'no-store' });
        if (!r.ok) throw new Error(rel + ' HTTP ' + r.status);
        return await r.text();
      }
      async function apkDigest(rel) {
        var r = await fetch(ROOT + encodeURI(rel), { cache: 'no-store' });
        if (!r.ok) throw new Error(rel + ' HTTP ' + r.status);
        var buf = await r.arrayBuffer();
        var hash = await crypto.subtle.digest('SHA-256', buf);
        var hex = Array.from(new Uint8Array(hash)).map(function (b) {
          return b.toString(16).padStart(2, '0');
        }).join('');
        return { size: buf.byteLength, sha: hex };
      }
      var res = {};
      var v = JSON.parse(await text('version.json'));
      res.version = { ok: v.version === local.version && v.versionCode === local.versionCode,
        extra: v.version + '/' + v.versionCode };
      res.apkManifest = { ok: v.apkSize === local.apkSize && v.apkSha256 === local.apkSha,
        extra: 'size=' + v.apkSize + ' sha=' + String(v.apkSha256).slice(0, 12) };
      var c = JSON.parse(await text('changelog.json'));
      res.changelog = { ok: c.latest === 'v' + local.version && c.releases.length === 10,
        extra: c.latest + ' / ' + c.releases.length + ' 个版本' };
      // 本版（v1.14.0）日志写明打开即新版 / 温习 / 错词库 / 数据备份
      var head = JSON.stringify(c.releases[0]);
      res.notes = { ok: /打开软件不再先显示旧版本画面/.test(head)
        && /温习改为复习回答过的题目/.test(head)
        && /错词库/.test(head)
        && /自动双份保存/.test(head) };
      // 上一版（v1.13.2）历史日志仍完整保留
      res.prevNotes = { ok: c.releases.length >= 2 && c.releases[1].version === 'v1.13.2'
        && /背群英同款彩色磁贴/.test(JSON.stringify(c.releases[1]))
        && /题目和四个选项/.test(JSON.stringify(c.releases[1])) };
      var web = await text('app/index.html');
      res.webMarks = { ok: ['quickSettings', 'qsTile', 'wordFullBrief', '__wenyanVolumeKey',
        '错词库', '复习回答过的题目', 'wenyan_auto_snapshot', 'WenyanBackup']
        .every(function (k) { return web.indexOf(k) >= 0; }) };
      // 彩色磁贴：2 列网格 + 开/关两态 + data-tone + 旧胶囊横滑样式已移除
      res.tileCss = { ok: web.indexOf('.qsGrid{display:grid;grid-template-columns:repeat(2') >= 0
        && web.indexOf('.qsTile.on{') >= 0 && web.indexOf('.qsTile.off{') >= 0
        && web.indexOf('data-tone') >= 0
        && web.indexOf('.qsGrid{display:flex;flex-wrap:wrap') < 0
        && web.indexOf('.qsGrid{flex-wrap:nowrap;overflow-x:auto') < 0 };
      res.themeCss = { ok: /html\[data-theme="dark"\]|html\[data-theme=dark\]/.test(web)
        && /html\[data-theme="eye"\]|html\[data-theme=eye\]/.test(web)
        && /--tile-off-bg/.test(web) };
      res.mediaCss = { ok: /@media\s*\(max-width:480px\)\{/.test(web)
        && /\.learnPage \.masterProgress\{/.test(web) };
      res.diffLabel = { ok: web.indexOf('children:"难度"') >= 0
        && web.indexOf('难度（干扰项）') < 0 && web.indexOf('children:"作答方式"') >= 0 };
      res.volumeLabel = { ok: web.indexOf('音量键翻题') >= 0
        && web.indexOf('音量键翻题（软件版）') < 0 };
      res.answerDetailInPanel = { ok: web.indexOf('"data-setting":"answerDetail"') >= 0
        && web.indexOf('settingsSwitchRow') >= 0 };
      var sw = await text('app/sw.js');
      var cv = new RegExp("CACHE_VERSION\\s*=\\s*['\"]" + local.version.replace(/\./g, '\\.') + "['\"]");
      res.sw = { ok: cv.test(sw) };
      res.swNav = { ok: /function networkFirstNavigation/.test(sw)
        && /networkFirstNavigation\(request\)/.test(sw)
        && !/return cached \|\| network;/.test(sw)
        && /compareVersion\(remoteVersion, CACHE_VERSION\) < 0/.test(sw) };
      var site = await text('index.html');
      res.site = { ok: site.indexOf('"version":"' + local.version + '"') >= 0
        && site.indexOf('彩色磁贴') >= 0 && site.indexOf('更多设置') >= 0
        && site.indexOf('答后展开词条全文') >= 0
        && site.indexOf('错词库') >= 0 && site.indexOf('温习会') >= 0
        && site.indexOf('自动恢复') >= 0 };
      var apk = await apkDigest('背语雁.apk');
      res.apk = { ok: apk.size === local.apkSize && apk.sha === local.apkSha,
        extra: apk.size + ' 字节 / ' + apk.sha.slice(0, 12) };
      return res;
    }, {
      ROOT: ROOT,
      local: {
        version: localVersion.version,
        versionCode: localVersion.versionCode,
        apkSize: localApkBytes.length,
        apkSha: localApkSha
      }
    });
  } catch (e) {
    R = null;
    check('线上静态产物抓取', false, String(e).slice(0, 140));
  }
  if (R) {
    check('线上 version.json 版本与版本码正确', R.version.ok, R.version.extra);
    check('线上 version.json APK 大小与 SHA 与本地一致', R.apkManifest.ok, R.apkManifest.extra);
    check('线上 changelog.json 为 v' + localVersion.version + ' 且含 10 个版本', R.changelog.ok, R.changelog.extra);
    check('线上本版日志写明打开即新版 / 温习 / 错词库 / 数据备份', R.notes.ok);
    check('线上仍完整保留 v1.13.2 历史日志', R.prevNotes.ok);
    check('线上网页版含磁贴 / 音量键 / 错词库 / 温习 / 数据快照标记', R.webMarks.ok);
    check('线上网页版含 2 列磁贴网格与开/关两态样式', R.tileCss.ok);
    check('线上网页版含深色 / 护眼主题色与关闭态配色', R.themeCss.ok);
    check('线上网页版含手机端留白压缩（保证首屏可见）', R.mediaCss.ok);
    check('线上网页版含「难度」「作答方式」短标签且不含旧长标签', R.diffLabel.ok);
    check('线上网页版音量键标签不含「软件版」', R.volumeLabel.ok);
    check('线上网页版「答后展开词条全文」开关在折叠面板里', R.answerDetailInPanel.ok);
    check('线上 sw.js 缓存名为 ' + localVersion.version, R.sw.ok);
    check('线上 sw.js 导航为网络优先且带版本闸门', R.swNav.ok);
    check('线上官网内联版本信息与本版功能文案', R.site.ok);
    check('线上 APK 可下载且与本地逐字节一致', R.apk.ok, R.apk.extra);
  }
  await probe.close();

  /* ==================== B. 线上浏览器实测 ==================== */
  console.log('=== B. 线上浏览器实测 ===');
  /* ---- 官网 ---- */
  const site = await browser.newPage();
  const siteErrs = [];
  site.on('pageerror', (e) => siteErrs.push(String(e)));
  site.on('console', (m) => { if (m.type() === 'error') siteErrs.push(m.text()); });
  await site.goto(ROOT + T, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await site.waitForFunction(function (v) {
    var el = document.getElementById('versionLine');
    return el && el.textContent.indexOf(v) >= 0;
  }, { timeout: 20000 }, 'v' + localVersion.version).catch(() => {});
  await site.waitForFunction(function () {
    var l = document.querySelector('.logo img');
    var h = document.querySelector('.heroArt img');
    return l && l.complete && l.naturalWidth > 0 && h && h.complete && h.naturalWidth > 0;
  }, { timeout: 30000 }).catch(() => {});
  await site.evaluate(async function () {
    var imgs = [document.querySelector('.logo img'), document.querySelector('.heroArt img')]
      .filter(Boolean);
    await Promise.all(imgs.map(function (im) {
      return im.decode ? im.decode().catch(function () {}) : Promise.resolve();
    }));
  });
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
    s.version.indexOf('v' + localVersion.version) >= 0, s.version.slice(0, 60).replace(/\s+/g, ' '));
  check('线上官网更新日志含本版功能（打开即新版 / 温习 / 错词库 / 数据备份）',
    /v1\.14\.0/.test(s.log) && /打开软件不再先显示旧版本画面/.test(s.log)
    && /温习改为复习回答过的题目/.test(s.log) && /错词库/.test(s.log)
    && /自动双份保存/.test(s.log), s.log.slice(0, 90).replace(/\s+/g, ' '));
  check('线上官网 logo / 主视觉均为软件图标', s.logo && s.hero);
  check('线上官网主题色为图标红', s.theme === '#C62828', s.theme);
  check('线上官网无 JS 报错', siteErrs.length === 0, siteErrs.join(' | ').slice(0, 120));
  await site.close();

  /* ---- 网页版 ---- */
  const app = await browser.newPage();
  await app.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  const appErrs = [];
  app.on('pageerror', (e) => appErrs.push(String(e)));
  app.on('console', (m) => { if (m.type() === 'error') appErrs.push(m.text()); });
  await app.goto(ROOT + 'app/' + T, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await app.waitForFunction(function () {
    return document.getElementById('bootSplash') === null
      && document.querySelectorAll('.tabbar button').length > 0;
  }, { timeout: 30000 }).catch(() => {});
  // LearnPage 的组卷在主界面挂载后才经 effect 完成，底栏出现 ≠ 题目已渲染。
  // 必须等题目区与四个选项真正上屏再取几何，否则会拿到 questionTop=-1 /
  // lastOptBottom=-1 的竞态空值，把「打开即最新版」误判成首屏被遮挡。
  await app.waitForFunction(function () {
    return !!document.querySelector('.questionAreaWrap')
      && document.querySelectorAll('.compOptions button').length >= 2;
  }, { timeout: 20000 }).catch(() => {});

  const a = await app.evaluate(function () {
    var qs = document.querySelector('.quickSettings');
    var tiles = qs ? Array.from(qs.querySelectorAll('.qsItem')) : [];
    var rows = Array.from(new Set(tiles.map(function (e) { return Math.round(e.getBoundingClientRect().top); }))).length;
    var cols = Array.from(new Set(tiles.map(function (e) { return Math.round(e.getBoundingClientRect().left); }))).length;
    var tab = document.querySelector('.tabbar');
    var opts = Array.from(document.querySelectorAll('.compOptions button'))
      .map(function (b) { return Math.round(b.getBoundingClientRect().bottom); });
    var q = document.querySelector('.questionAreaWrap');
    var one = tiles[0];
    var on = qs ? qs.querySelector('.qsTile.on') : null;
    var off = qs ? qs.querySelector('.qsTile.off') : null;
    var col = function (e) { return e ? getComputedStyle(e).color : ''; };
    return {
      splash: !!document.getElementById('bootSplash'),
      tabs: document.querySelectorAll('.tabbar button').length,
      version: (document.querySelector('meta[name="app-version"]') || {}).content,
      qsExists: !!qs,
      items: tiles.length,
      rows: rows, cols: cols,
      tileTag: one ? one.tagName : '',
      hasIcon: one ? !!one.querySelector('svg') : false,
      onColor: col(on), offColor: col(off),
      tabTop: tab ? Math.round(tab.getBoundingClientRect().top) : 99999,
      questionTop: q ? Math.round(q.getBoundingClientRect().top) : -1,
      lastOptBottom: opts.length ? opts[opts.length - 1] : -1,
      optCount: opts.length,
      expanded: (document.querySelector('.configSummary') || {}).getAttribute
        ? document.querySelector('.configSummary').getAttribute('aria-expanded') : '',
      labels: tiles.map(function (x) { var l = x.querySelector('.qsLabel'); return l ? l.innerText.trim() : ''; }),
      tones: tiles.map(function (x) { return x.getAttribute('data-tone'); }),
      volumeCb: typeof window.__wenyanVolumeKey === 'function'
    };
  });
  check('线上网页版载入画面被替换、主界面就绪', !a.splash && a.tabs >= 6,
    'splash=' + a.splash + ' tabs=' + a.tabs);
  check('线上网页版版本号为 ' + localVersion.version, a.version === localVersion.version, a.version);
  check('线上网页版常显 6 项磁贴且「更多设置」保持收起',
    a.qsExists && a.items === 6 && a.expanded === 'false',
    'items=' + a.items + ' expanded=' + a.expanded);
  check('线上网页版磁贴为 2 列 × 3 行整块 button、带图标',
    a.rows === 3 && a.cols === 2 && a.tileTag === 'BUTTON' && a.hasIcon,
    '行=' + a.rows + ' 列=' + a.cols + ' tag=' + a.tileTag);
  check('线上网页版 6 块各有独立主题色',
    a.tones.filter(Boolean).length === 6, a.tones.join('/'));
  check('线上网页版开态/关态颜色不同（彩色 vs 中性灰）',
    !!a.onColor && !!a.offColor && a.onColor !== a.offColor,
    '开=' + a.onColor + ' 关=' + a.offColor);
  check('线上网页版含自动下一题 / 自动标记掌握 / 隐藏已掌握 / 难度 / 作答方式 / 音量键翻题',
    ['自动下一题', '自动标记掌握', '隐藏已掌握义项', '难度', '作答方式', '音量键翻题']
      .every(function (k) { return a.labels.indexOf(k) >= 0; }),
    a.labels.join('/'));
  check('线上网页版常显区不含「答后展开词条全文」，音量键标签不含「软件版」',
    !/答后展开词条全文/.test(a.labels.join('')) && !/软件版/.test(a.labels.join('')),
    a.labels.join('/'));
  check('线上网页版题目与四个选项首屏可见（不被底栏遮挡）',
    a.questionTop < a.tabTop && a.optCount >= 2 && a.lastOptBottom <= a.tabTop,
    '题目top=' + a.questionTop + ' 末选项bottom=' + a.lastOptBottom + ' 底栏top=' + a.tabTop);
  check('线上网页版音量键回调已注册', a.volumeCb);

  /* 点整块磁贴切换并验证状态文字 / on-off 类 / localStorage 三者一致。
     线上网页版未注入 localStorage，用的是默认 autoNext=true（开），点一下应变「关」；
     这里按「点击前后取反」断言，与默认值方向无关，避免把默认开误判成失败。 */
  const before = await app.evaluate(function () {
    var e = document.querySelector('.qsTile[data-setting="autoNext"]');
    return { on: /on/.test(e ? e.className : ''), st: e ? e.querySelector('.qsState').innerText.trim() : '' };
  });
  await app.evaluate(function () {
    var e = document.querySelector('.qsTile[data-setting="autoNext"]');
    if (e) e.click();
  });
  await sleep(180);
  const clicked = await app.evaluate(function () {
    var e = document.querySelector('.qsTile[data-setting="autoNext"]');
    return { cls: e ? e.className : '', st: e && e.querySelector('.qsState') ? e.querySelector('.qsState').innerText.trim() : '',
      ls: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').autoNext };
  });
  const afterOn = /on/.test(clicked.cls) && !/off/.test(clicked.cls);
  check('线上网页版点整块磁贴即时切换并持久化（状态取反且类/文字/存储一致）',
    afterOn !== before.on
    && clicked.st === (afterOn ? '开' : '关')
    && clicked.ls === afterOn,
    '前=' + JSON.stringify(before) + ' 后=' + JSON.stringify(clicked));

  /* 关闭自动下一题；点开「更多设置」开启答后展开词条全文，再答题到 DONE 验证全文 */
  await app.evaluate(function () {
    var e = document.querySelector('.qsTile[data-setting="autoNext"]');
    if (e && /on/.test(e.className)) e.click();
  });
  await sleep(160);
  const moreRow = await app.evaluate(function () {
    var t = document.querySelector('.configSummary');
    if (t) t.click();
    return new Promise(function (r) {
      setTimeout(function () {
        var row = document.querySelector('.configPanel [data-setting="answerDetail"]');
        var b = row ? row.querySelector('button') : null;
        if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
        r({ exists: !!row, label: row ? row.innerText.replace(/\s+/g, ' ').trim() : '' });
      }, 240);
    });
  });
  check('线上网页版「答后展开词条全文」开关收在「更多设置」里',
    moreRow.exists && /答后展开词条全文/.test(moreRow.label), moreRow.label);
  await sleep(160);
  await app.evaluate(function () {
    var b = document.querySelector('.compOptions button');
    if (b) b.click();
  });
  await sleep(240);
  await app.evaluate(function () {
    var b = document.querySelector('.q2Block .grid2 button');
    if (b) b.click();
  });
  await sleep(420);
  const full = await app.evaluate(function () {
    var f = document.querySelector('.wordFullBrief');
    return {
      exists: !!f,
      title: f ? (f.querySelector('.wfbTitle') || {}).innerText || '' : '',
      senses: f ? f.querySelectorAll('.senseItem').length : 0,
      egs: f ? f.querySelectorAll('.senseEg').length : 0,
      exam: f ? !!f.querySelector('.examPointBox') : false,
      noFold: f ? !f.querySelector('.foldBtn, .exampleFold') : false
    };
  });
  check('线上网页版在「更多设置」开开关后答完题展开词条全文',
    full.exists && full.egs > 0 && full.title.indexOf('全部内容') >= 0,
    JSON.stringify(full));
  check('线上网页版词条全文含多义项 / 考点 / 无折叠按钮',
    full.senses >= 1 && full.exam && full.noFold);

  /* v1.14.0：词库三块并列 / 错词库 / 温习入口 / 自动快照 */
  await app.evaluate(function () {
    var t = Array.from(document.querySelectorAll('.tabbar button')).find(function (x) { return /词库/.test(x.textContent); });
    if (t) t.click();
  });
  await sleep(300);
  const lib = await app.evaluate(function () {
    var boards = Array.from(document.querySelectorAll('.libBoards .libBoard'));
    return { n: boards.length, text: boards.map(function (b) { return b.innerText.replace(/\s+/g, ' ').trim(); }) };
  });
  check('线上网页版词库三块并列（含错词库）', lib.n === 3 && /错词库/.test(lib.text.join(' ')), lib.text.join(' | '));

  await app.evaluate(function () {
    var t = Array.from(document.querySelectorAll('.tabbar button')).find(function (x) { return /我的/.test(x.textContent); });
    if (t) t.click();
  });
  await sleep(300);
  const me = await app.evaluate(function () {
    var btn = Array.from(document.querySelectorAll('.reviewGroup button')).find(function (x) { return /复习回答过的题目/.test(x.innerText); });
    return { review: !!btn, snapshot: !!localStorage.getItem('wenyan_auto_snapshot'),
      bak: !!localStorage.getItem('wenyan_settings__bak') };
  });
  check('线上网页版温习入口改为复习回答过的题目', me.review);
  check('线上网页版自动生成全量快照与影子备份', me.snapshot && me.bak,
    'snapshot=' + me.snapshot + ' bak=' + me.bak);

  check('线上网页版无 JS 报错', appErrs.length === 0, appErrs.join(' | ').slice(0, 120));
  await app.close();
} finally {
  await browser.close();
}

const pass = out.filter(Boolean).length;
console.log('\n=== v1.14.0 线上无回归: ' + pass + '/' + out.length + ' PASS ===');
if (pass !== out.length) process.exit(1);
