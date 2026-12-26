import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath:'/usr/bin/chromium', headless:'new', args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const p = await b.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.evaluateOnNewDocument(()=>{localStorage.clear();localStorage.setItem('wenyan_settings',JSON.stringify({autoNext:false,queueOrder:'word',exampleScope:'in',theme:'light'}));});
await p.setViewport({width:390,height:900,deviceScaleFactor:2});
await p.goto('file:///workspace/背语雁.html',{waitUntil:'load'});
await p.waitForSelector('.learnPage .exampleText');
const s=ms=>new Promise(r=>setTimeout(r,ms));
await s(500);
await p.screenshot({path:'/tmp/v17-learn.png'});
// 答题看解析
await p.evaluate(()=>document.querySelector('.compOptions button').click()); await s(150);
await p.evaluate(()=>document.querySelector('.options.grid2 button').click()); await s(500);
await p.screenshot({path:'/tmp/v17-answer.png'});
// 词库
await p.evaluate(()=>{const x=[...document.querySelectorAll('.tabbar button')].find(b=>b.innerText.includes('词库'));x.click();});
await s(700);
await p.screenshot({path:'/tmp/v17-lib.png'});
// 词条详情
await p.evaluate(()=>document.querySelector('.wordCardItem').click()); await s(600);
await p.screenshot({path:'/tmp/v17-detail.png'});
await p.evaluate(()=>window.scrollTo(0,880)); await s(300);
await p.screenshot({path:'/tmp/v17-detail2.png'});
// 闪卡
await p.evaluate(()=>{const x=[...document.querySelectorAll('.tabbar button')].find(b=>b.innerText.includes('背诵'));x.click();});
await s(500);
await p.evaluate(()=>{const x=[...document.querySelectorAll('.segmented button')].find(b=>b.innerText.includes('闪卡'));x.click();});
await s(600);
await p.evaluate(()=>{const x=document.querySelector('.flashReveal'); if(x)x.click();});
await s(400);
await p.screenshot({path:'/tmp/v17-flash.png'});
console.log('errors', errs.length, errs.slice(0,2));
await b.close();
