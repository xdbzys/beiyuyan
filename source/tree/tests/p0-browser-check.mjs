/**
 * P0/P1 端到端浏览器实测（CDP）。
 * 真实点击验证：三步引导与跳过、预发布态禁止应用内下载、URL 白名单、
 * downloadVerified 参数、校验失败文案、失败原因区分、空队列空态与重置筛选。
 */
import fs from 'node:fs';
const CDP_HTTP = 'http://127.0.0.1:9444';
const FILE_URL = 'file:///workspace/背文雁.html';
const MOCK_DIR = '/tmp/qa-update-mock';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
function assert(ok, label, detail = '') {
  console.log((ok ? 'PASS ' : 'FAIL ') + label + (detail ? '  ' + detail : ''));
  if (!ok) fails++;
}
// 模拟「比当前产物高一个次版本」的清单：随 src/update.js 版本自动递增，
// 避免每次发版后旧常量被判为无更新。
const appSrc = fs.readFileSync('/workspace/wenyan-recite/src/update.js', 'utf8');
const curVer = /APP_VERSION\s*=\s*'([^']+)'/.exec(appSrc)[1];
const curCode = Number(/APP_VERSION_CODE\s*=\s*(\d+)/.exec(appSrc)[1]);
const verParts = curVer.split('.');
const mockVer = [verParts[0], String(Number(verParts[1]) + 1), '0'].join('.');
const mockCode = curCode + 1;
const BASE_MANIFEST = {
  product: '背语雁', packageName: 'com.beiyuyan.wenyan',
  version: mockVer, versionCode: mockCode, apkVersion: mockVer, apkVersionCode: mockCode,
  webVersion: '1.18.5', webVersionCode: 134, minVersionCode: 100, releaseDate: '2026-12-27',
  apkUrl: './背文雁.apk', apkUrlCdn: '', changelog: 'v' + mockVer + ' 验证清单'
};
function writeManifest(patch) {
  fs.writeFileSync(MOCK_DIR + '/version.json',
    JSON.stringify(Object.assign({}, BASE_MANIFEST, patch || {}), null, 2));
}
function removeManifest() { try { fs.unlinkSync(MOCK_DIR + '/version.json'); } catch (e) {} }

async function main() {
  const tabs = await (await fetch(CDP_HTTP + '/json/list')).json();
  const cdp = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => cdp.addEventListener('open', r, { once: true }));
  let seq = 0, pending = new Map(), exceptions = [];
  cdp.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  });
  const send = (method, params) => new Promise((res) => {
    const id = ++seq; pending.set(id, res);
    cdp.send(JSON.stringify({ id, method, params: params || {} }));
  });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (!r) throw new Error('CDP 返回错误: ' + expr.slice(0, 80));
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result.value;
  };
  const click = (re) => ev(`(function(){var b=Array.from(document.querySelectorAll('button')).find(function(x){return ${re}.test(x.textContent);});if(b){b.click();return true;}return false;})()`);
  const body = () => ev('document.body.innerText');

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__UPDATE_BASE__='http://127.0.0.1:8899/';
window.__qaCalls=[];
window.WenyanUpdate={supported:function(){return true;},download:function(u){window.__qaCalls.push(['download',u]);},downloadVerified:function(a,b,c,d){window.__qaCalls.push(['downloadVerified',a,b,c,d]);}};
window.WenyanExternal={open:function(u){window.__qaCalls.push(['open',u]);}};`
  });

  // A) 三步新手引导（先清引导状态，保证测试可重复运行）
  writeManifest({ apkSize: 0, apkSha256: '' });
  removeManifest(); // 先只测引导，避免开屏更新提示干扰
  await send('Page.navigate', { url: FILE_URL }); await sleep(900);
  await ev(`localStorage.removeItem('byy_onboarding_v1')`);
  await send('Page.navigate', { url: FILE_URL }); await sleep(1500);
  assert(await ev(`!!document.querySelector('.onboardingCard')`), 'A1 首次启动出现新手引导');
  assert((await body()).includes('每天先完成今日任务'), 'A2 第一步文案正确');
  assert(await click('/^开始$/'), 'A3 点击「开始」推进');
  assert((await body()).includes('系统会据此安排下次温习'), 'A4 第二步文案正确');
  assert(await click('/知道了/'), 'A5 点击「知道了」推进');
  assert((await body()).includes('答错或模糊的词会自动进入错词本'), 'A6 第三步文案正确');
  assert(await click('/去试试/'), 'A7 完成三步引导');
  assert((await ev(`localStorage.getItem('byy_onboarding_v1')`)) === 'done', 'A8 引导状态写入 localStorage');
  assert(!(await ev(`!!document.querySelector('.onboardingCard')`)), 'A9 引导已关闭');

  // B) 预发布态清单（apkSize=0、sha 空）不得调用应用内下载
  writeManifest({ apkSize: 0, apkSha256: '' });
  await send('Page.navigate', { url: FILE_URL }); await sleep(1500);
  assert(!(await ev(`!!document.querySelector('.onboardingCard')`)), 'B1 第二次启动不再出现引导');
  assert(await click('/^我的$/'), 'B2 进入我的页');
  assert(await click(/检查更新/), 'B3 手动检查更新');
  await sleep(1200);
  assert((await body()).includes('有可用更新'), 'B4 发现预发布态新版本');
  await ev('window.__qaCalls=[]');
  assert(await click(/下载并更新|立即更新/), 'B5 点击更新按钮');
  await sleep(500);
  const calls1 = await ev('window.__qaCalls');
  assert(!calls1.some((c) => c[0] === 'download' || c[0] === 'downloadVerified'),
    'B6 预发布态未调用应用内下载', JSON.stringify(calls1));
  assert((await body()).includes('安装包尚未就绪，请稍后重试或前往官网下载'), 'B7 给出未就绪提示');

  // C) 正式清单 + javascript: 伪协议 CDN → 白名单拦截 + downloadVerified 参数
  const sha = 'a'.repeat(64);
  writeManifest({ apkSize: 410607, apkSha256: sha, apkUrlCdn: 'javascript:alert(1)' });
  assert(await click(/检查更新/), 'C1 重新检查更新');
  await sleep(1200);
  await ev('window.__qaCalls=[]');
  assert(await click(/下载并更新|立即更新/), 'C2 点击更新按钮');
  await sleep(500);
  const calls2 = await ev('window.__qaCalls');
  const dv = calls2.find((c) => c[0] === 'downloadVerified');
  assert(!!dv, 'C3 调用 downloadVerified', JSON.stringify(calls2));
  assert(dv && dv[1].indexOf('javascript:') < 0 && dv[1].startsWith('http://127.0.0.1:8899/'),
    'C4 伪协议 CDN 被拦截并降级到直链', dv ? dv[1] : '');
  assert(dv && dv[3] === sha && dv[4] === 410607, 'C5 传入期望 SHA-256 与 apkSize');
  await ev(`window.__wenyanApkProgress && window.__wenyanApkProgress(-1, 'verify_failed')`);
  await sleep(300);
  assert((await body()).includes('安装包校验失败，已切换备用源重试'), 'C6 校验失败提示正确');

  // D) 失败原因区分：清单损坏 / 404 / 网络不可达
  writeManifest({ product: '其他产品' });
  assert(await click(/检查更新/), 'D1 产品不匹配时检查更新');
  await sleep(1200);
  assert((await body()).includes('清单校验失败，请稍后重试'), 'D2 产品不匹配提示清单校验失败');
  removeManifest();
  assert(await click(/检查更新/), 'D3 404 时检查更新');
  await sleep(1200);
  assert((await body()).includes('清单校验失败，请稍后重试'), 'D4 404 提示清单校验失败');
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__UPDATE_BASE__='http://127.0.0.1:1/';`
  });
  await send('Page.navigate', { url: FILE_URL }); await sleep(1500);
  await click('/^我的$/');
  await click(/检查更新/);
  await sleep(1200);
  assert((await body()).includes('网络不可达，请检查网络'), 'D5 断网提示网络不可达');

  // E) 空队列空态与重置筛选
  await ev(`localStorage.setItem('wenyan_settings', JSON.stringify(Object.assign({}, JSON.parse(localStorage.getItem('wenyan_settings')||'{}'), {wordPos:'__no_such_pos__', exampleScope:'in', learnMode:'quiz'})))`);
  await send('Page.navigate', { url: FILE_URL }); await sleep(1500);
  assert(await click('/^背诵$/'), 'E0 切到背诵页');
  await sleep(300);
  assert((await body()).includes('当前筛选条件下没有可练习的例句'), 'E1 空队列显示明确空态');
  assert(await click(/^重置筛选$/), 'E2 存在重置筛选按钮并可点击');
  await sleep(500);
  assert(await ev(`!!document.querySelector('.questionBlock')`), 'E3 重置后恢复出题');

  // F) 设计令牌
  assert((await ev(`getComputedStyle(document.documentElement).getPropertyValue('--byy-font-scale').trim()`)) === '1',
    'F1 字号令牌默认 1');
  assert(exceptions.length === 0, 'G 无 JS 异常', exceptions.join('; '));
  console.log('TOTAL_FAIL=' + fails);
  cdp.close();
  process.exit(fails ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
