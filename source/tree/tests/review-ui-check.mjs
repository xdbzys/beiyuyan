import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
const exe = ['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
const b = await puppeteer.launch({executablePath:exe,headless:'new',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const p = await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function res(name, cond, detail){ console.log((cond?'[PASS] ':'[FAIL] ')+name+(detail?'  '+detail:'')); if(!cond) process.exitCode=1; }

await p.goto('file:///workspace/背文雁.html',{waitUntil:'load'});
await p.waitForSelector('.tabbar button'); await sleep(500);
// 制造作答记录，让「温习做过的题」可用
await p.evaluate(()=>{
  const d=new Date().toISOString().slice(0,10);
  const ids=['zhi|zhi-s1|zhi-s1#e1','zhi|zhi-s1|zhi-s1#e2','zhi|zhi-s1|zhi-s1#e3','zhi|zhi-s2|zhi-s2#e1','zhi|zhi-s2|zhi-s2#e2'];
  localStorage.setItem('wenyan_study_log',JSON.stringify(ids.map(id=>({date:d,unitId:id,ok:true}))));
});
await p.reload({waitUntil:'load'}); await p.waitForSelector('.tabbar button'); await sleep(500);

// 进入「我的」页
await p.evaluate(()=>{const x=[].slice.call(document.querySelectorAll('.tabbar button')).find(e=>/我的/.test(e.textContent));if(x)x.click();});
await p.waitForSelector('.mePage'); await sleep(250);
const tabBefore = await p.evaluate(()=>[].slice.call(document.querySelectorAll('.tabbar button')).findIndex(e=>e.classList.contains('active')));

// 点「温习做过的题」
const clicked = await p.evaluate(()=>{const x=[].slice.call(document.querySelectorAll('button')).find(e=>/温习做过的题/.test(e.textContent));if(x){x.click();return true;}return false;});
await sleep(400);
res('点击温习入口生效', clicked);
// 独立界面顶栏存在
res('独立温习顶栏出现', !!(await p.$('.reviewScreenHead')));
res('顶栏标题为温习', /温习/.test(await p.$eval('.reviewScreenTitle',e=>e.textContent).catch(()=>'')));
// 底部 Tab 隐藏
res('底部导航栏隐藏', !(await p.$('.tabbar')) || await p.$eval('.tabbar',e=>getComputedStyle(e).display==='none').catch(()=>true));
res('全局顶栏隐藏', !(await p.$('.topbar')) || await p.$eval('.topbar',e=>getComputedStyle(e).display==='none').catch(()=>true));
// app 进入 reviewing 全屏态
res('app 处于全屏温习态', await p.$eval('.app',e=>e.classList.contains('appReviewing')).catch(()=>false));
// 背诵页专属控件隐藏
res('词库切换已隐藏', !(await p.$('.learnTop')) || await p.$eval('.learnTop',e=>getComputedStyle(e).display==='none').catch(()=>true));
res('常用开关磁贴已隐藏', !(await p.$('.quickSettings')) || await p.$eval('.quickSettings',e=>getComputedStyle(e).display==='none').catch(()=>true));
res('更多设置已隐藏', !(await p.$('.configSummary')) || await p.$eval('.configSummary',e=>getComputedStyle(e).display==='none').catch(()=>true));
// 题目卡仍渲染（复用答题流程）
res('题目卡正常渲染', !!(await p.$('.card .exampleCard, .card .exampleText')));
res('进度条存在', !!(await p.$('.reviewStatusBar .reviewProgressFill')));
// 返回按钮
const back = await p.evaluate(()=>{const x=document.querySelector('.reviewBackBtn');if(x){x.click();return true;}return false;});
await sleep(400);
res('返回按钮生效', back);
res('退出后底部栏恢复', !!(await p.$('.tabbar')));
const tabAfter = await p.evaluate(()=>[].slice.call(document.querySelectorAll('.tabbar button')).findIndex(e=>e.classList.contains('active')));
res('退出后回到来源Tab(我的)', tabAfter===tabBefore, 'before='+tabBefore+' after='+tabAfter);
res('独立界面已移除', !(await p.$('.reviewScreenHead')));
res('无JS运行时错误', errs.length===0, errs.slice(0,2).join(' | '));
await b.close();
