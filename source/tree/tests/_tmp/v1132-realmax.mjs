import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const DEPLOY='/workspace/wenyan-recite/deploy';
const MIME={'.html':'text/html; charset=utf-8','.png':'image/png','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(rel==='/')rel='/index.html';const f=path.join(DEPLOY,rel);if(!f.startsWith(DEPLOY)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end('404');return;}res.setHeader('Content-Type',MIME[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const b=await puppeteer.launch({executablePath:'/usr/bin/chromium',headless:'new',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// 真实词库最长例句 25 字
const MAX='古人之观于天地、山川、草木、虫鱼、鸟兽，往往有得。';
try{
 for(const sz of [{w:360,h:780,t:'360x780'},{w:390,h:844,t:'390x844'},{w:412,h:915,t:'412x915'},{w:430,h:932,t:'430x932'}]){
  const p=await b.newPage();
  await p.setViewport({width:sz.w,height:sz.h,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(()=>localStorage.setItem('wenyan_settings',JSON.stringify({autoNext:false,q2Mode:'choice'})));
  await p.goto(base+'/背语雁.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelectorAll('.tabbar button').length>0,{timeout:15000});
  await sleep(200);
  const d=await p.evaluate((MAX)=>{
    const ex=document.querySelector('.exampleText');
    // 保留目标字高亮 span 结构，只替换文本：直接改 textContent 即可近似
    if(ex) ex.textContent=MAX;
    const tab=document.querySelector('.tabbar');
    const opts=Array.from(document.querySelectorAll('.compOptions button')).map(x=>Math.round(x.getBoundingClientRect().bottom));
    const q=document.querySelector('.questionAreaWrap');
    return {tabTop:Math.round(tab.getBoundingClientRect().top),qTop:q?Math.round(q.getBoundingClientRect().top):-1,lastOpt:opts.length?opts[opts.length-1]:-1,n:opts.length,exH:ex?Math.round(ex.getBoundingClientRect().height):-1};
  },MAX);
  const ok=d.lastOpt<=d.tabTop && d.n>=4;
  console.log(sz.t,'真实最长例句('+MAX.length+'字) → 例句高='+d.exH+' 题目top='+d.qTop+' 末选项bottom='+d.lastOpt+' 底栏top='+d.tabTop+' 四选项首屏可见='+(ok?'YES':'NO'));
  await p.close();
 }
}finally{await b.close();server.close();}
