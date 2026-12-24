import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = 'docs/art/jc01/';
const browser = await chromium.launch({channel:'msedge',headless:true});
try {
 const p = await browser.newPage({viewport:{width:1040,height:800},deviceScaleFactor:1,hasTouch:true});
 p.setDefaultTimeout(5500);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())});
 await p.goto(pathToFileURL('docs/jc01.html').href);
 const ready=async()=>{await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));await p.waitForTimeout(120)};
 const shot=async(name,el='#phone')=>{await ready();await p.locator(el).screenshot({path:out+name+'.png',animations:'disabled'})};
 const select=async value=>p.locator('nav button[value='+value+']').click();
 const verify=async (bg,visible)=>{
   await ready();
   assert.equal(await p.locator('#phone>img').getAttribute('src'),'art/jc01/'+bg+'.png');
   assert.equal(await p.locator('#phone .job').isVisible(),visible);
 };
 const tap=async key=>p.locator('#phone .'+key).tap();
 await verify('before',true);
 await p.screenshot({path:out+'review.png',fullPage:true});
 await p.addStyleTag({content:'.viewport{border-radius:0;box-shadow:none}'});
 await shot('phone_r1');
 await shot('detail_r1','#pair');
 await select('original');await verify('before',false);
 await select('press');await shot('pressed_r1');
 await select('field');await verify('field',true);await shot('field_r1');
 await tap('job');await verify('branches',false);
 await tap('later');await verify('later',true);
 for (const [choice,bg] of [['jade','promoted'],['sword','warrior']]) {
   await select('ready');await tap('job');await verify('branches',false);
   await tap(choice);await verify(bg,false);
 }
 await select('before');
 for(const width of [320,360,390,430,768,1040]){
   await p.setViewportSize({width,height:800});await ready();
   const ok=await p.evaluate(()=>{
     const rect=sel=>document.querySelector(sel).getBoundingClientRect();
     const s=rect('#phone'),b=rect('#phone .job'),t=rect('#phone .job b'),a=rect('#phone .job i');
     return document.documentElement.scrollWidth<=innerWidth && b.left>s.left+.66*s.width && b.right<s.left+.95*s.width &&
       b.top>s.top+.418*s.height && b.bottom<s.top+.49*s.height && t.right<a.left+1;
   });
   assert.ok(ok,'Check layout at '+width);
 }
 await p.setViewportSize({width:820,height:920});
 await p.evaluate(()=>{
   const board=document.createElement('div');board.id='board';
   board.style.cssText='display:grid;grid-template-columns:360px 360px;gap:22px;padding:15px 22px 22px;background:#f7f5e7;width:max-content';
   for(const [i,title] of ['原按钮','星翼徽章'].entries()){
     const col=document.createElement('section'),tag=document.createElement('div');
     tag.textContent=title;
     tag.style.cssText='font-size:20px;font-weight:700;letter-spacing:.06em;text-align:center;margin-bottom:11px;color:'+(i?'#0a685c':'#526962');
     const frame=document.querySelector('#phone').cloneNode(true);frame.removeAttribute('id');
     frame.querySelector('.job').classList.remove('intro');frame.querySelector('.job').hidden=!i;
     frame.style='border-radius:14px;overflow:hidden';
     col.append(tag,frame);board.append(col);
   }
   document.body.replaceChildren(board);
 });
 await shot('compare_r1','#board');
 assert.deepEqual(errors,[]);
 console.log('JC01 preview OK, both field layouts, six widths, defer, two sword branches');
} finally {await browser.close()}
