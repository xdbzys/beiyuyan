#!/usr/bin/env node
/**
 * v1.12 回归：下一题间隔左右滚轮 · 更多时间档位 · 答题音效（对/错分开）· 开关与更换。
 *
 *  1) 版本号、更新日志同源且只写功能变化；
 *  2) AUTO_NEXT_GAPS 10 档、WheelPicker 横向吸附、0 秒与小数秒倒计时不再被抹平；
 *  3) 5 套音效每套 correct / wrong 是两条独立音轨，零外链、断网可用；
 *  4) 浏览器实测：点击 / 滚轮 / 方向键 / 拖动换档、开关、试听、更换、答题即时反馈、关闭后静音。
 *
 * 用法：node tests/v112-check.mjs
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- 1. 版本与更新日志 ---------------- */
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
const latest = notes[0].items;                 // 当前版本 v1.14.0 的日志
const v112 = (notes.find((r) => r.version === 'v1.12.0') || { items: [] }).items;
check('v1.12 音效 / 正确错误分开 / 滚轮 / 更多档位日志仍保留',
  v112.some((l) => /答题音效/.test(l))
  && v112.some((l) => /答对与答错用两种不同音效/.test(l))
  && v112.some((l) => /滚轮/.test(l))
  && v112.some((l) => /10 档/.test(l)), v112.join(' | '));

const pkg = JSON.parse(read('package.json'));
const versionJson = JSON.parse(read('deploy/version.json'));
const changelog = JSON.parse(read('deploy/changelog.json'));
const appUpdate = JSON.parse(read('deploy/app-update.json'));
check('版本号在各清单 / 配置中一致',
  pkg.version === '1.14.0' && versionJson.version === '1.14.0'
  && versionJson.versionCode === 116 && /versionCode="116"/.test(read('android/AndroidManifest.xml'))
  && /versionName="1.14.0"/.test(read('android/AndroidManifest.xml'))
  && /app-version" content="1.14.0"/.test(read('index.html')));
check('清单 changelog 首行为本版', versionJson.changelog.startsWith('v1.14.0'));
check('累计日志 10 个版本，首条为本版',
  changelog.releases.length === 10 && changelog.releases[0].version === 'v1.14.0'
  && changelog.latest === 'v' + versionJson.version, changelog.releases.map((r) => r.version).join(','));
check('清单 changelog 不含幕后操作内容', !banned.test(versionJson.changelog));
check('内部备注不写幕后操作', !banned.test(appUpdate.devNotes || ''));
const genSrc = read('scripts/gen-manifests.mjs');
check('清单日志与内置日志同源',
  latest.every((l) => genSrc.indexOf(l) >= 0));
const siteHtml = read('deploy/index.html');
check('官网内联数据已刷新到 1.14.0', /"version":"1\.14\.0"/.test(siteHtml));

/* ---------------- 2. 间隔滚轮与档位（静态） ---------------- */
console.log('\n[2] 间隔滚轮与更多档位');
const core = await import('../src/core.js');
const gaps = core.AUTO_NEXT_GAPS;
const gapVals = gaps.map((g) => g.value);
check('AUTO_NEXT_GAPS 提供 10 档',
  gaps.length === 10 && Object.isFrozen(gaps), gaps.map((g) => g.label).join('/'));
check('档位含「立即」与 0.5 / 1.5 / 10 秒且递增',
  gapVals[0] === 0 && gapVals.indexOf(0.5) >= 0 && gapVals.indexOf(1.5) >= 0
  && gapVals[gapVals.length - 1] === 10
  && gapVals.every((v, i) => i === 0 || v > gapVals[i - 1]));
check('默认设置含 soundOn / soundPack，间隔仍为 2 秒',
  core.DEFAULT_SETTINGS.autoNextGap === 2 && core.DEFAULT_SETTINGS.soundOn === true
  && core.DEFAULT_SETTINGS.soundPack === 'ding');
const uiSrc = read('src/ui.jsx');
check('WheelPicker 导出且支持点击 / 拖动 / 滚轮 / 方向键',
  /export function WheelPicker/.test(uiSrc)
  && /onPointerDown/.test(uiSrc) && /addEventListener\('wheel'/.test(uiSrc)
  && /ArrowLeft/.test(uiSrc) && /ArrowRight/.test(uiSrc)
  && /selectAt/.test(uiSrc));
check('滚轮条带横向、居中吸附',
  /translateX\(/.test(uiSrc) && /offsetFor\(idx\)/.test(uiSrc)
  && /flex-direction: row/.test(read('src/styles.css')));
const css = read('src/styles.css');
check('滚轮新增吸附动画与设置行样式',
  /\.wheelStrip\.anim\{transition:transform/.test(css)
  && /\.gapWheelRow \.wheelPicker/.test(css)
  && /\.soundPicker\{/.test(css) && /\.pickerMask\{/.test(css));
const learnSrc = read('src/pagesLearn.jsx');
check('背诵页用 WheelPicker 渲染间隔，不再用四个并排按钮',
  /<WheelPicker[\s\S]*?options=\{AUTO_NEXT_GAPS\}/.test(learnSrc)
  && !/gapBtns/.test(learnSrc) && !/\[0, 1, 2, 3\]\.map/.test(learnSrc));
check('倒计时支持 0 秒立即下一题与小数秒',
  /secs <= 0/.test(learnSrc) && /setTimeout\(function \(\) \{ if \(goNextRef\.current\)/.test(learnSrc)
  && /leftMs = Math\.round\(secs \* 1000\)/.test(learnSrc)
  && /toFixed\(1\)/.test(learnSrc)
  && !/Math\.max\(1, Math\.round\(Number\(app\.settings\.autoNextGap\)/.test(learnSrc));

/* ---------------- 3. 音效模块（静态 + 模块级） ---------------- */
console.log('\n[3] 多套答题音效');
const sound = await import('../src/sound.js');
const packs = sound.SOUND_PACKS;
check('提供 5 套音效', packs.length === 5, packs.map((p) => p.name).join('/'));
check('每套都有独立名称与说明',
  packs.every((p) => p.id && p.name && p.desc && p.desc.length >= 8));
check('每套答对 / 答错是两条不同音轨',
  packs.every((p) => Array.isArray(p.correct) && Array.isArray(p.wrong)
    && p.correct.length > 0 && p.wrong.length > 0
    && JSON.stringify(p.correct) !== JSON.stringify(p.wrong)
    && p.correct.length !== p.wrong.length),
  packs.map((p) => p.id + ':' + p.correct.length + '/' + p.wrong.length).join(','));
check('答对偏明亮上行、答错偏低沉下行',
  packs.every((p) => {
    const avg = (a) => a.reduce((s, n) => s + n.f, 0) / a.length;
    return avg(p.wrong) < avg(p.correct);
  }), packs.map((p) => p.id).join(','));
check('未知方案回落默认方案',
  sound.getSoundPack('not-exist').id === sound.DEFAULT_SOUND_PACK
  && sound.soundPackLabel('coin') === '金币得分');
const soundSrc = read('src/sound.js');
check('音效零外链、端上合成',
  /AudioContext/.test(soundSrc) && /createOscillator/.test(soundSrc)
  && !/https?:\/\//.test(soundSrc)
  && !/\.(mp3|wav|ogg|m4a)['")]/.test(soundSrc)
  && !/new Audio\(/.test(soundSrc));
check('总开关关闭时不发声，试听不受开关限制',
  sound.playAnswerSound(true, { soundOn: false, soundPack: 'ding' }) === false
  && typeof sound.playPreview === 'function');
check('答题两问都即时反馈，且按对错分流',
  /playAnswerSound\(i === question\.q1\.answerIndex, app\.settings\)/.test(learnSrc)
  && /playAnswerSound\(!!q2Ok, app\.settings\)/.test(learnSrc));
check('设置面板有音效开关 / 更换按钮 / 5 套选择面板',
  /答题音效/.test(learnSrc) && /soundChangeBtn/.test(learnSrc)
  && /showSoundPicker/.test(learnSrc) && /SOUND_PACKS\.map/.test(learnSrc)
  && /playPreview\(p\.id, true\)/.test(learnSrc) && /playPreview\(p\.id, false\)/.test(learnSrc));
const appHtml = read('deploy/app/index.html');
const singleHtml = readFileSync('/workspace/背语雁.html', 'utf8');
check('网页版与单文件版都打包了滚轮与音效',
  /wheelPicker/.test(appHtml) && /清脆叮咚/.test(appHtml)
  && /wheelPicker/.test(singleHtml) && /清脆叮咚/.test(singleHtml));
check('产物中无外链音频文件',
  !/https?:\/\/[^\s"']*\.(mp3|wav|ogg|m4a)/.test(appHtml));
// 防止「源码改了音效、成品还是旧包」：取一条只在最新版出现的音符定义做哨兵。
check('构建产物含最新音效定义（源码 / 网页版 / 单文件版同步）',
  /f:147/.test(appHtml) && /f:147/.test(singleHtml)
  && /f: 147/.test(soundSrc));

/* ---------------- 4. 浏览器实测 ---------------- */
console.log('\n[4] 浏览器实测');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip',
  '.apk': 'application/vnd.android.package-archive'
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

/** 注入可计数的假 AudioContext，精确断言「有没有真的发声」。 */
function installAudioCounter(page, seed) {
  return page.evaluateOnNewDocument(function (s) {
    window.__OSC_COUNT__ = 0;
    function Param() {
      this.value = 0;
      this.setValueAtTime = function () {};
      this.exponentialRampToValueAtTime = function () {};
    }
    function Ctx() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
    Ctx.prototype.createOscillator = function () {
      window.__OSC_COUNT__ += 1;
      return {
        type: 'sine', frequency: new Param(), connect: function () {},
        start: function () {}, stop: function () {}
      };
    };
    Ctx.prototype.createGain = function () {
      return { gain: new Param(), connect: function () {} };
    };
    window.AudioContext = Ctx;
    window.webkitAudioContext = Ctx;
    if (s) localStorage.setItem('wenyan_settings', JSON.stringify(s));
  }, seed || null);
}

async function openSingle(page) {
  await page.goto(base + '/背语雁.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length > 0,
    { timeout: 15000 });
}

try {
  /* ---- A. 默认开启音效：滚轮 / 开关 / 更换 / 答题 ---- */
  const A = await browser.newPage();
  await installAudioCounter(A, null);
  await openSingle(A);
  await A.evaluate(() => document.querySelector('.configSummary').click());
  await A.waitForFunction(() => !!document.querySelector('.configPanel'), { timeout: 5000 });

  const wheel = await A.evaluate(() => {
    const p = document.querySelector('.gapWheelRow .wheelPicker');
    if (!p) return null;
    const strip = p.querySelector('.wheelStrip');
    const items = Array.from(p.querySelectorAll('[role="option"]'));
    const on = p.querySelector('.wheelItem.on');
    const cs = getComputedStyle(strip);
    return {
      labels: items.map((x) => x.innerText.trim()),
      count: items.length,
      selected: on ? on.innerText.trim() : '',
      direction: cs.flexDirection,
      mask: getComputedStyle(p).maskImage || getComputedStyle(p).webkitMaskImage || '',
      highlight: !!p.querySelector('.wheelHighlight'),
      transform: strip.style.transform,
      role: p.getAttribute('role')
    };
  });
  check('设置面板渲染横向滚轮（10 档 + 居中高亮）',
    !!wheel && wheel.count === 10 && wheel.direction === 'row'
    && wheel.highlight && wheel.role === 'listbox',
    wheel ? wheel.count + ' 项 / ' + wheel.direction : 'null');
  check('滚轮默认选中 2s 并居中',
    !!wheel && wheel.selected === '2s' && /translateX\(-?\d/.test(wheel.transform),
    wheel ? wheel.selected + ' / ' + wheel.transform : 'null');
  check('档位含「立即」「0.5s」「1.5s」「10s」',
    !!wheel && ['立即', '0.5s', '1.5s', '10s'].every((t) => wheel.labels.indexOf(t) >= 0),
    wheel ? wheel.labels.join('/') : 'null');
  check('左右两端渐隐（横向滚轮视觉）',
    !!wheel && /linear-gradient/.test(wheel.mask) && /right/.test(wheel.mask),
    wheel ? wheel.mask.slice(0, 60) : 'null');

  async function clickGap(page, label) {
    await page.evaluate(function (t) {
      const items = Array.from(document.querySelectorAll('.gapWheelRow [role="option"]'));
      const hit = items.find((x) => x.innerText.trim() === t);
      if (hit) hit.click();
    }, label);
    await sleep(220);
  }
  async function gapState(page) {
    return page.evaluate(() => ({
      selected: (document.querySelector('.gapWheelRow .wheelItem.on') || {}).innerText,
      gap: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').autoNextGap
    }));
  }
  await clickGap(A, '10s');
  const after10 = await gapState(A);
  check('点击滚轮项即换档并写入设置',
    after10.selected === '10s' && after10.gap === 10, JSON.stringify(after10));
  await clickGap(A, '2s');
  await A.evaluate(() => {
    const p = document.querySelector('.gapWheelRow .wheelPicker');
    p.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }));
  });
  await sleep(220);
  const afterWheel = await gapState(A);
  check('鼠标滚轮向右滚动换到下一档',
    afterWheel.selected === '3s' && afterWheel.gap === 3, JSON.stringify(afterWheel));
  await A.evaluate(() => {
    const p = document.querySelector('.gapWheelRow .wheelPicker');
    p.focus();
    p.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
  });
  await sleep(220);
  const afterKey = await gapState(A);
  check('方向键可回退一档',
    afterKey.selected === '2s' && afterKey.gap === 2, JSON.stringify(afterKey));
  const box = await A.$('.gapWheelRow .wheelPicker');
  const bb = await box.boundingBox();
  await A.mouse.move(bb.x + bb.width * 0.66, bb.y + bb.height / 2);
  await A.mouse.down();
  await A.mouse.move(bb.x + bb.width * 0.66 - 150, bb.y + bb.height / 2, { steps: 12 });
  await A.mouse.up();
  await sleep(320);
  const afterDrag = await gapState(A);
  check('左右拖动滚轮可换档',
    afterDrag.selected !== '2s' && typeof afterDrag.gap === 'number',
    JSON.stringify(afterDrag));
  await clickGap(A, '2s');

  const soundRow = await A.evaluate(() => {
    const row = Array.from(document.querySelectorAll('.configPanel .settingsSwitchRow'))
      .find((r) => /答题音效/.test(r.innerText));
    return row ? {
      text: row.innerText.replace(/\s+/g, ' '),
      btns: Array.from(row.querySelectorAll('button')).map((b) => b.innerText.trim())
    } : null;
  });
  check('设置面板有「答题音效」开关与「更换」按钮',
    !!soundRow && soundRow.btns.indexOf('更换') >= 0
    && soundRow.btns.some((t) => t === '开' || t === '关'),
    soundRow ? soundRow.btns.join('/') : 'null');
  async function clickSoundRow(page, text) {
    await page.evaluate(function (t) {
      const row = Array.from(document.querySelectorAll('.configPanel .settingsSwitchRow'))
        .find((r) => /答题音效/.test(r.innerText));
      const b = Array.from(row.querySelectorAll('button')).find((x) => x.innerText.trim() === t);
      if (b) b.click();
    }, text);
    await sleep(220);
  }
  await clickSoundRow(A, '开');
  const offState = await A.evaluate(() => JSON.parse(localStorage.getItem('wenyan_settings') || '{}').soundOn);
  check('开关可关闭答题音效', offState === false, String(offState));
  await clickSoundRow(A, '关');
  const onState = await A.evaluate(() => JSON.parse(localStorage.getItem('wenyan_settings') || '{}').soundOn);
  check('开关可重新开启答题音效', onState === true, String(onState));

  await clickSoundRow(A, '更换');
  await A.waitForFunction(() => !!document.querySelector('.soundPicker'), { timeout: 4000 });
  const picker = await A.evaluate(() => {
    const items = Array.from(document.querySelectorAll('.soundPackItem'));
    return {
      count: items.length,
      names: items.map((x) => x.querySelector('.spInfo b').innerText.trim()),
      btns: items.map((x) => Array.from(x.querySelectorAll('button')).map((b) => b.innerText.trim())),
      using: items.filter((x) => x.classList.contains('on')).length
    };
  });
  check('更换面板列出 5 套音效', picker.count === 5, picker.names.join('/'));
  check('每套可分别试听答对 / 答错',
    picker.btns.every((a) => a.indexOf('试听答对') >= 0 && a.indexOf('试听答错') >= 0));
  check('当前音效有「使用中」标记', picker.using === 1, String(picker.using));

  async function preview(page, label) {
    const before = await page.evaluate(() => window.__OSC_COUNT__);
    await page.evaluate(function (t) {
      const items = Array.from(document.querySelectorAll('.soundPackItem'));
      const first = items[0];
      const b = Array.from(first.querySelectorAll('button')).find((x) => x.innerText.trim() === t);
      if (b) b.click();
    }, label);
    await sleep(140);
    const after = await page.evaluate(() => window.__OSC_COUNT__);
    return after - before;
  }
  const okOsc = await preview(A, '试听答对');
  const badOsc = await preview(A, '试听答错');
  check('试听答对 / 答错各发声，且两条音轨音符数不同',
    okOsc > 0 && badOsc > 0 && okOsc !== badOsc, okOsc + ' vs ' + badOsc);
  const previews = await A.evaluate(() => window.__WENYAN_SOUND_EVENTS__.slice(-2));
  check('试听事件分别标记答对 / 答错',
    previews.length === 2 && previews[0].ok === true && previews[1].ok === false
    && previews[0].kind === 'preview' && previews[1].kind === 'preview',
    JSON.stringify(previews.map((e) => e.ok + ':' + e.kind)));

  await A.evaluate(() => {
    const items = Array.from(document.querySelectorAll('.soundPackItem'));
    const coin = items.find((x) => /金币得分/.test(x.innerText));
    const b = Array.from(coin.querySelectorAll('button')).find((x) => x.innerText.trim() === '选用');
    if (b) b.click();
  });
  await sleep(260);
  const picked = await A.evaluate(() => ({
    pack: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').soundPack,
    closed: !document.querySelector('.soundPicker')
  }));
  check('选用「金币得分」后写入设置并关闭面板',
    picked.pack === 'coin' && picked.closed, JSON.stringify(picked));

  await A.evaluate(() => {
    const b = document.querySelector('.configSummary');
    if (b && b.getAttribute('aria-expanded') === 'true') b.click();
  });
  await sleep(220);
  const oscBeforeQ = await A.evaluate(() => window.__OSC_COUNT__);
  await A.evaluate(() => {
    const b = document.querySelector('.compOptions button');
    if (b) b.click();
  });
  await sleep(220);
  const q1 = await A.evaluate(() => ({
    fb: document.querySelector('.q1Feedback') ? document.querySelector('.q1Feedback').className : '',
    ev: window.__WENYAN_SOUND_EVENTS__.slice(-1)[0],
    osc: window.__OSC_COUNT__
  }));
  check('Q1 作答即时触发答题音效',
    q1.ev && q1.ev.kind === 'answer' && q1.ev.on === true && q1.osc > oscBeforeQ,
    JSON.stringify(q1.ev));
  const uiOk = /\bok\b/.test(q1.fb);
  check('答对 / 答错事件与界面正误一致',
    q1.ev && uiOk === q1.ev.ok, q1.fb + ' / ' + (q1.ev ? q1.ev.ok : 'null'));
  await A.evaluate(() => {
    const b = document.querySelector('.q2Block .grid2 button');
    if (b) b.click();
  });
  await sleep(220);
  const q2 = await A.evaluate(() => ({
    ev: window.__WENYAN_SOUND_EVENTS__.slice(-1)[0],
    osc: window.__OSC_COUNT__,
    pack: JSON.parse(localStorage.getItem('wenyan_settings') || '{}').soundPack
  }));
  check('Q2 作答同样触发答题音效', q2.ev && q2.ev.kind === 'answer' && q2.osc > q1.osc,
    JSON.stringify(q2.ev));
  check('答题使用刚选中的音效方案', q2.ev.pack === 'coin' && q2.pack === 'coin',
    q2.ev.pack + ' / ' + q2.pack);
  await A.close();

  /* ---- B. 关闭音效后答题静音 ---- */
  const B = await browser.newPage();
  await installAudioCounter(B, { soundOn: false });
  await openSingle(B);
  const bOsc0 = await B.evaluate(() => window.__OSC_COUNT__);
  await B.evaluate(() => {
    const b = document.querySelector('.compOptions button');
    if (b) b.click();
  });
  await sleep(220);
  const bs = await B.evaluate(() => ({
    osc: window.__OSC_COUNT__,
    ev: window.__WENYAN_SOUND_EVENTS__.slice(-1)[0]
  }));
  check('关闭音效后答题不发声', bs.osc === bOsc0, bOsc0 + ' -> ' + bs.osc);
  check('关闭状态被事件如实记录',
    bs.ev && bs.ev.kind === 'answer' && bs.ev.on === false, JSON.stringify(bs.ev));
  await B.close();

  /* ---- C/D. 0 秒「立即」与 0.5 秒小数档真实生效 ---- */
  async function testGap(gap, waitMs, label) {
    const P = await browser.newPage();
    await P.evaluateOnNewDocument(function (g) {
      localStorage.setItem('wenyan_settings', JSON.stringify({
        autoNext: true, autoNextGap: g, soundOn: false
      }));
    }, gap);
    await openSingle(P);
    const before = await P.evaluate(() => {
      const e = document.querySelector('.exampleCard');
      return e ? e.innerText.slice(0, 90) : '';
    });
    await P.evaluate(() => {
      const b = document.querySelector('.compOptions button');
      if (b) b.click();
    });
    await sleep(140);
    await P.evaluate(() => {
      const b = document.querySelector('.q2Block .grid2 button');
      if (b) b.click();
    });
    await sleep(waitMs);
    const after = await P.evaluate(() => {
      const e = document.querySelector('.exampleCard');
      return {
        text: e ? e.innerText.slice(0, 90) : '',
        freshQ1: !!document.querySelector('.compOptions button:not([disabled])')
      };
    });
    check(label, after.text !== before && after.freshQ1,
      '换题=' + (after.text !== before) + ' 新题可答=' + after.freshQ1);
    await P.close();
  }
  await testGap(0, 700, '选「立即」后答完自动进下一题（不再强制等 1 秒）');
  await testGap(0.5, 1000, '选「0.5s」后按半秒自动进下一题');

  /* ---- E. 闪卡模式不出现间隔滚轮与音效行（避免设置冗余） ---- */
  const E = await browser.newPage();
  await E.evaluateOnNewDocument(function () {
    localStorage.setItem('wenyan_settings', JSON.stringify({ learnMode: 'flash', soundOn: false }));
  });
  await openSingle(E);
  await E.evaluate(() => {
    const b = Array.from(document.querySelectorAll('.learnTop .segmented button'))
      .find((x) => /闪卡背词/.test(x.innerText));
    if (b) b.click();
  });
  await sleep(300);
  await E.evaluate(() => {
    const b = document.querySelector('.configSummary');
    if (b) b.click();
  });
  await E.waitForFunction(() => !!document.querySelector('.configPanel'), { timeout: 5000 });
  const flashPanel = await E.evaluate(() => {
    const p = document.querySelector('.configPanel');
    return {
      switches: p ? p.querySelectorAll('.settingsSwitchRow').length : -1,
      wheel: p ? p.querySelectorAll('.gapWheelRow').length : -1,
      text: p ? p.innerText.replace(/\s+/g, ' ') : ''
    };
  });
  check('闪卡模式不出现间隔滚轮与音效行',
    flashPanel.wheel === 0 && flashPanel.switches === 0 && !/答题音效/.test(flashPanel.text),
    JSON.stringify(flashPanel));
  await E.close();
} finally {
  await browser.close();
  server.close();
}

const passed = results.filter((r) => r.ok).length;
console.log('\n=== v1.12 回归: ' + passed + '/' + results.length + ' PASS ===');
if (passed !== results.length) {
  results.filter((r) => !r.ok).forEach((r) => console.log('  FAILED: ' + r.name + ' ' + r.extra));
  process.exit(1);
}
