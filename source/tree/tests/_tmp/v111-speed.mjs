#!/usr/bin/env node
/**
 * v1.11 提速量化：模拟清单接口慢响应（1.5 秒），对比
 *   A. 新版官网（版本信息内联）首屏出现版本号的耗时
 *   B. 去掉内联数据、只能等联网清单的旧行为耗时
 * 两者只差一个内联数据块，其余页面完全相同。
 */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync } from 'node:fs';

const exe = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find((p) => existsSync(p));
if (!exe) { console.error('未找到 Chromium'); process.exit(2); }

const DEPLOY = '/workspace/wenyan-recite/deploy';
const siteHtml = readFileSync(DEPLOY + '/index.html', 'utf8');
const versionText = readFileSync(DEPLOY + '/version.json', 'utf8');
const changelogText = readFileSync(DEPLOY + '/changelog.json', 'utf8');
const oldHtml = siteHtml.replace(
  /(<script id="siteInlineData"[^>]*>)[\s\S]*?(<\/script>)/,
  '$1{"product":"x"}$2'
);
if (oldHtml === siteHtml) { console.error('未能构造旧行为页面'); process.exit(2); }

const browser = await puppeteer.launch({
  executablePath: exe, headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

async function measure(label, body) {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', function (r) {
    const url = r.url();
    if (url.startsWith('data:')) { r.continue(); return; }
    if (/changelog\.json|version\.json/.test(url)) {
      // 模拟清单接口慢响应，1.5 秒后返回真实的清单内容
      setTimeout(function () {
        r.respond({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: /changelog\.json/.test(url) ? changelogText : versionText
        }).catch(() => {});
      }, 1500);
      return;
    }
    if (/\/site-speed-test$/.test(url)) {
      r.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: body });
      return;
    }
    r.abort(); // 图标等资源与本次测量无关
  });
  const t0 = Date.now();
  await page.goto('http://speed.local/site-speed-test', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(function () {
    var el = document.getElementById('versionLine');
    return el && /v1\.11\.0/.test(el.textContent);
  }, { timeout: 8000 }).catch(() => {});
  const ms = Date.now() - t0;
  const text = await page.$eval('#versionLine', (el) => el.textContent).catch(() => '(未显示)');
  console.log(label + ': ' + ms + ' ms  |  ' + text.slice(0, 46));
  await page.close();
  return ms;
}

try {
  const modern = await measure('新版官网（内联数据，清单慢 1.5s）', siteHtml);
  const legacy = await measure('旧行为（必须等清单，清单慢 1.5s）', oldHtml);
  console.log('\n首屏版本信息提速: ' + (legacy - modern) + ' ms');
  console.log('结论: ' + (modern < 800 && legacy > 1400
    ? 'PASS 新版首屏不再等待联网清单' : 'CHECK 数据异常，需复核'));
} finally {
  await browser.close();
}
