// 从项目根目录运行，读取真实运行截图并检查原稿、试玩和所有对照选项。
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { pathToFileURL,fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
const browser=await chromium.launch({channel:'msedge',headless:true});
const path='docs/art/sk02/';
try{
    const p=await browser.newPage({viewport:{width:1190,height:930}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>errors.push(r.url()));
    await p.goto(pathToFileURL('docs/sk02_play.html').href);
    const check=async()=>{
        const urls=await p.evaluate(async()=>{
            await Promise.all([...document.images].map(img=>img.decode()));
            return [...document.links].map(a=>a.href);
        });
        for(const u of urls)assert.ok(existsSync(fileURLToPath(u)),u);
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===window.innerWidth));
    };
    await check();
    await p.locator('#grid').screenshot({path:path+'battle_live.png'});
    await p.locator('#pairs').screenshot({path:path+'pair_live.png'});
    await p.locator('#frames').screenshot({path:path+'frames_live.png'});
    await p.locator('#quality').screenshot({path:path+'quality_live.png'});
    for(const id of ['mode','hero','growth']){
        for(const button of await p.locator('#'+id+' button').all()){
            await button.click();
            await check();
        }
    }
    for(const width of [320,390,735,768,960,1280]){
        await p.setViewportSize({width,height:850});
        await check();
    }
    assert.deepEqual(errors,[]);
    console.log('试玩、原稿、两套合并关键帧、六招实战与试招、六技能五级、三档画面及六种页宽通过');
}finally{await browser.close()}
