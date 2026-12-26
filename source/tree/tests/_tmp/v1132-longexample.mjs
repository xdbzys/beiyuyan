import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const DEPLOY='/workspace/wenyan-recite/deploy';
const MIME={'.html':'text/html; charset=utf-8','.png':'image/png','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(rel==='/')rel='/index.html';const f=path.join(DEPLOY,rel);if(!f.startsWith(DEPLOY)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end('404');return;}res.setHeader('Content-Type',MIME[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const b=await puppeteer.launch({executablePath:'/usr/bin/chromium',headless:'new',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(const sz of [{w:360,h:780,t:'360x780'},{w:390,h:844,t:'390x844'}]){
  const p=await b.newPage();
  await p.setViewport({width:sz.w,height:sz.h,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(()=>localStorage.setItem('wenyan_settings',JSON.stringify({autoNext:false,q2Mode:'choice'})));
  await p.goto(base+'/背语雁.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelectorAll('.tabbar button').length>0,{timeout:15000});
  await sleep(200);
  // 强制把例句文本撑成 3 行，模拟最长例句
  const d=await p.evaluate(()=>{
    const ex=document.querySelector('.exampleText');
    if(ex) ex.textContent='愚以为营中之事，悉以咨之，必能使行阵和睦，优劣得所，此悉贞良死节之臣，愿陛下亲之信之，则汉室之隆，可计日而待也。';
    const tab=document.querySelector('.tabbar');
    const opts=Array.from(document.querySelectorAll('.compOptions button')).map(x=>Math.round(x.getBoundingClientRect().bottom));
    const q=document.querySelector('.questionAreaWrap');
    return {tabTop:Math.round(tab.getBoundingClientRect().top),qTop:q?Math.round(q.getBoundingClientRect().top):-1,lastOpt:opts.length?opts[opts.length-1]:-1,n:opts.length,exLines:ex?Math.round(ex.getBoundingClientRect().height):-1};
  });
  console.log(sz.t,'最长例句 →','题目top='+d.qTop,'末选项bottom='+d.lastOpt,'底栏top='+d.tabTop,'例句高='+d.exLines,'四选项不被遮挡='+(d.lastOpt<=d.tabTop));
  await p.close();
 }
}finally{await b.close();server.close();}
