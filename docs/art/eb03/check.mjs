import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
const dir=fileURLToPath(new URL('./',import.meta.url));
try{
 const page=await browser.newPage({viewport:{width:1220,height:850},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('requestfailed',r=>errors.push(r.url()));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(new URL('../../eb03.html',import.meta.url).href);
 await page.waitForSelector('body[data-ready]',{timeout:7500});
 const tap=(s,i)=>page.locator(s+' button').nth(i).click();
 const shot=(id,s='canvas')=>page.locator(s).screenshot({path:dir+id+'.png'});
 const input=page.locator('input');
 const read=()=>page.locator('#readout').textContent();
 await shot('review','main');await shot('throw');
 await tap('#options',1);await tap('#steps',3);
 assert.match(await read(),/毒伤 0 点/);await shot('dodge');
 await tap('#options',2);assert.match(await read(),/撤销/);
 await tap('nav',3);await shot('five');
 await tap('#steps',4);assert.match(await read(),/毒伤 36 点，当前回复效率 100%/);
 await tap('#options',1);await tap('#steps',3);assert.match(await read(),/毒伤 9 点，当前回复效率 70%/);await shot('leave');
 for(const [i,v] of [6,7,9,7].entries()){
  await tap('#extra',i);assert.match(await read(),new RegExp('毒伤 '+v+' 点'));
 }
 await tap('nav',1);await tap('#steps',3);
 for(const [i,n] of [6,10,13].entries()){
  await tap('#options',i);assert.match(await read(),new RegExp('有 '+n+' 只'));
 }
 await tap('#steps',2);await shot('bridge');
 await tap('#options',0);await shot('old');
 await input.focus();await input.press('Home');assert.equal(await input.inputValue(),'0');
 await page.locator('#play').click();await page.waitForFunction(()=>Number(document.querySelector('input').value)>0);
 await page.locator('#play').click();assert.equal(await page.locator('#play').textContent(),'播放');
 await tap('nav',0);await shot('wave');
 for(const i of [0,1,2,3]){
  await tap('#options',i);
  await page.locator('select').nth(0).selectOption(String(i));
  await page.locator('select').nth(2).selectOption('orbit');
 }
 for(const width of [320,390,768,1220]){
  await page.setViewportSize({width,height:820});
  for(const i of [0,1,2,3]){
   await tap('nav',i);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'横向溢出 '+width+' / '+i);
   if(i===3&&width===390)await shot('mobile','main');
  }
 }
 await page.evaluate(()=>{
    const group=document.createElement('div');
    group.id='strip';
    group.style.cssText='display:flex;gap:16px;padding:20px;width:942px;background:#e9f0e6';
    for(const [j,opt,at,title] of [[2,0,1060,'01　看红圈，提前躲开'],[3,0,6450,'02　久站叠毒，回复减半'],[3,1,5100,'03　出圈停伤，逐层恢复']]){
        choose(j);choice=opt;seek(at);
        const col=document.createElement('div');
        col.style.cssText='width:290px;text-align:center;font-weight:bold;font-size:17px';
        const copy=document.createElement('canvas');copy.width=cv.width;copy.height=cv.height;
        copy.style.cssText='margin-top:10px;border-radius:18px;border:4px solid #153e38';
        copy.getContext('2d').drawImage(cv,0,0);
        col.append(title,copy);group.append(col);
    }
    document.body.prepend(group);
 });
 await shot('poison_r1','#strip');
 assert.deepEqual(errors,[]);
 console.log('4 tabs, 4 widths, 3 bridge trials, 4 gear profiles, timeline and images OK');
}finally{await browser.close()}
