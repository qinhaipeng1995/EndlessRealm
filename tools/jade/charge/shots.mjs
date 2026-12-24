import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dir as out,art,r4} from './revision.mjs';
mkdirSync(art,{recursive:true});
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
try{
    const page=await browser.newPage({viewport:{width:1100,height:990},reducedMotion:'reduce'});
    const errors=[];
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(-600))});
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(pathToFileURL(out+'index.html').href,{waitUntil:'commit',timeout:90000});
    await page.waitForSelector('#hero[data-ready]',{timeout:90000});
    const shots=[['strike',17,48],['side',17,90],['carry',0,48],['lift',13,48],['follow',21,48],['return',27,48],['front',17,0],['back',17,180]];
    for(const [name,t,a] of shots){
        const data=await page.evaluate(([t,a])=>{
            window.pose(t,a);
            return document.getElementById('hero').toDataURL('image/png').split(',')[1];
        },[t,a]);
        writeFileSync(art+name+'.png',Buffer.from(data,'base64'));
        console.log(name);
    }
    await page.evaluate(()=>window.pose(17,48));
    await page.screenshot({path:art+'review.png',fullPage:true,timeout:90000});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:art+'phone.png',timeout:90000});
    await page.click('#white');
    await page.click('[data-a="90"]');
    await page.locator('canvas').screenshot({path:art+'clay.png'});
    await page.click('#white');
    await page.click('#fx');
    await page.click('#play');
    await page.waitForFunction(()=>Number(document.querySelector('canvas').dataset.frame)!==17);
    await page.click('#play');
    console.log('Controls verified');
    for(const tier of ['low','battle']){
        await page.goto(pathToFileURL(out+'index.html').href+'?tier='+tier,{waitUntil:'commit',timeout:90000});
        await page.waitForSelector('#hero[data-ready]',{timeout:120000});
        await page.locator('canvas').screenshot({path:art+tier+'.png',timeout:90000});
        console.log(tier);
    }
    assert.deepEqual(errors,[]);
}finally{await browser.close()}
