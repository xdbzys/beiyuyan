import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const DEPLOY='/workspace/wenyan-recite/deploy';
const MIME={'.html':'text/html; charset=utf-8','.png':'image/png','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(rel==='/')rel='/index.html';const f=path.join(DEPLOY,rel);if(!f.startsWith(DEPLOY)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end('404');return;}res.setHeader('Content-Type',MIME[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(file()));function file(){return f;}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const b=await puppeteer.launch({executablePath:'/usr/bin/chromium',headless:'new',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[]; const ck=(n,ok,x)=>{results.push(ok);console.log((ok?'PASS':'FAIL')+'  '+n+(x?' ['+x+']':''));};
try{
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2});
 // 仅首次导航写入初始设置；reload 时不覆盖，否则会把用户刚改的值冲掉（测试桩自证伪）。
 await p.evaluateOnNewDocument(()=>{if(!localStorage.getItem('wenyan_settings')){localStorage.setItem('wenyan_settings',JSON.stringify({autoNext:false,autoMaster:true,hideMasteredInQueue:false,volumeKeyControl:false,difficulty:'easy',q2Mode:'choice'}));}});
 await p.goto(base+'/背语雁.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelectorAll('.tabbar button').length>0,{timeout:15000});
 await sleep(220);
 const snap=()=>p.evaluate(()=>{
   const q=s=>document.querySelector('.qsTile[data-setting="'+s+'"]');
   const g=s=>{const e=q(s);return e?{cls:e.className,pressed:e.getAttribute('aria-pressed'),state:e.querySelector('.qsState')?e.querySelector('.qsState').innerText.trim():''}:null;};
   return {autoNext:g('autoNext'),autoMaster:g('autoMaster'),hideMasteredInQueue:g('hideMasteredInQueue'),volumeKeyControl:g('volumeKeyControl'),difficulty:g('difficulty'),q2Mode:g('q2Mode')};
 });
 let d=await snap();
 ck('初始：autoNext 关态(off)',/off/.test(d.autoNext.cls)&&d.autoNext.pressed==='false'&&d.autoNext.state==='关',d.autoNext.state);
 ck('初始：autoMaster 开态(on)',/on/.test(d.autoMaster.cls)&&d.autoMaster.pressed==='true'&&d.autoMaster.state==='开',d.autoMaster.state);
 ck('初始：二档 difficulty 显示「简单」',d.difficulty.state==='简单',d.difficulty.state);
 ck('初始：二档 q2Mode 显示「4 选 1」',d.q2Mode.state==='4 选 1',d.q2Mode.state);
 // 点整块按钮切换 autoNext
 await p.click('.qsTile[data-setting="autoNext"]'); await sleep(160);
 d=await snap();
 ck('点整块切换 autoNext → 开',/on/.test(d.autoNext.cls)&&d.autoNext.pressed==='true'&&d.autoNext.state==='开',d.autoNext.state);
 // 再点回关
 await p.click('.qsTile[data-setting="autoNext"]'); await sleep(160);
 d=await snap();
 ck('再点切换 autoNext → 关',/off/.test(d.autoNext.cls)&&d.autoNext.state==='关',d.autoNext.state);
 // 二档 difficulty 循环
 await p.click('.qsTile[data-setting="difficulty"]'); await sleep(160);
 d=await snap();
 ck('点整块切换 difficulty → 困难',d.difficulty.state==='困难',d.difficulty.state);
 await p.click('.qsTile[data-setting="difficulty"]'); await sleep(160);
 d=await snap();
 ck('再点切回 difficulty → 简单',d.difficulty.state==='简单',d.difficulty.state);
 // 二档 q2Mode 循环
 await p.click('.qsTile[data-setting="q2Mode"]'); await sleep(160);
 d=await snap();
 ck('点整块切换 q2Mode → 填空',d.q2Mode.state==='填空',d.q2Mode.state);
 // 音量键开
 await p.click('.qsTile[data-setting="volumeKeyControl"]'); await sleep(160);
 d=await snap();
 ck('点整块切换 volumeKeyControl → 开',/on/.test(d.volumeKeyControl.cls)&&d.volumeKeyControl.state==='开',d.volumeKeyControl.state);
 // 持久化：读 localStorage
 const ls=await p.evaluate(()=>JSON.parse(localStorage.getItem('wenyan_settings')||'{}'));
 ck('持久化 autoNext=false',ls.autoNext===false,String(ls.autoNext));
 ck('持久化 q2Mode=fill',ls.q2Mode==='fill',String(ls.q2Mode));
 ck('持久化 volumeKeyControl=true',ls.volumeKeyControl===true,String(ls.volumeKeyControl));
 ck('持久化 difficulty=easy',ls.difficulty==='easy',String(ls.difficulty));
 // 刷新后仍在
 await p.reload({waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelectorAll('.tabbar button').length>0,{timeout:15000});
 await sleep(220);
 d=await snap();
 ck('刷新后 volumeKeyControl 仍开',d.volumeKeyControl.state==='开',d.volumeKeyControl.state);
 ck('刷新后 q2Mode 仍填空',d.q2Mode.state==='填空',d.q2Mode.state);
 // 闪卡模式不出现磁贴
 await p.evaluate(()=>{const segs=document.querySelectorAll('.learnPage > .segmented button');const f=Array.from(segs).find(x=>/闪卡/.test(x.textContent));if(f)f.click();});
 await sleep(220);
 const flash=await p.evaluate(()=>({qs:!!document.querySelector('.quickSettings'),tiles:document.querySelectorAll('.qsTile').length}));
 ck('闪卡模式不出现常显磁贴',!flash.qs&&flash.tiles===0,'qs='+flash.qs+' tiles='+flash.tiles);
 await p.close();
 console.log('\n交互回归: '+results.filter(Boolean).length+'/'+results.length+' PASS');
 if(results.some(x=>!x))process.exit(1);
}finally{await b.close();server.close();}
