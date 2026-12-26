import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const exe = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].find((p) => existsSync(p));
const browser = await puppeteer.launch({ executablePath: exe, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.goto('file:///workspace/背语雁.html', { waitUntil: 'load' });
await page.waitForSelector('.tabbar button');
await new Promise((r) => setTimeout(r, 500));

const tab = async (l) => {
  await page.evaluate((x) => {
    const b = Array.from(document.querySelectorAll('.tabbar button')).find((n) => n.innerText.trim().indexOf(x) >= 0);
    if (b) b.click();
  }, l);
  await new Promise((r) => setTimeout(r, 500));
};

// 1. 词库 -> 词条详情 -> 展开课内用例
await tab('词库');
await page.waitForSelector('.libraryPage .listItem');
await page.click('.libraryPage .listItem');
await page.waitForSelector('.detailPage');
const usageSummary = await page.$eval('.usageBox > summary', (el) => el.innerText.trim()).catch(() => '(无)');
console.log('课内用例入口:', usageSummary);
await page.click('.usageBox > summary');
await new Promise((r) => setTimeout(r, 350));
const usageCount = await page.$$eval('.usageItem', (x) => x.length);
const firstUsage = await page.$eval('.usageItem p', (el) => el.innerText.slice(0, 40)).catch(() => '(无)');
console.log('用例条数:', usageCount, '| 首条:', firstUsage);
await page.screenshot({ path: '/tmp/shot-detail.png', fullPage: false });

// 2. 课文页
await tab('课文');
await page.waitForSelector('.textPage');
await page.screenshot({ path: '/tmp/shot-textlist.png', fullPage: false });
await page.click('.textCard');
await page.waitForSelector('.textBody');
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: '/tmp/shot-textbody.png', fullPage: false });
const markCount = await page.$$eval('.txtMark', (x) => x.length);
console.log('正文标注:', markCount);

// 3. 句式页倒装二级
await tab('句式');
await page.waitForSelector('.patternPage');
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.patternPage .typeFilterBtn')).find((x) => x.innerText.trim() === '倒装句');
  if (b) b.click();
});
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: '/tmp/shot-pattern.png', fullPage: false });

// 4. 词库页
await tab('词库');
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.smallBtn')).find((x) => x.innerText.indexOf('返回词库') >= 0);
  if (b) b.click();
});
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: '/tmp/shot-library.png', fullPage: false });

console.log('JS 错误:', errors.length ? errors.slice(0, 3) : '无');
await browser.close();
