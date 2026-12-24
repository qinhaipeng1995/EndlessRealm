import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {art,r4,r5} from './revision.mjs';
if(r4){
    const page=readFileSync('docs/art/jv01_e/charge_r3/compare.html','utf8')
        .replaceAll('R3','R4').replaceAll('../charge/','../charge_r3/')
        .replace('R2 · 原模型','R3 · 原模型')
        .replace('<button data-src="side.png">','<button data-src="front.png">正面</button><button data-src="side.png">')
        .replace('跑攻精修对照','金玉与衣摆精修').replace('马尾、肩背和后袍摆','马尾、腰间流苏、剑格与衣摆金边');
    const current=r5?page.replaceAll('R4','R5').replaceAll('../charge_r3/','../charge_r4/')
        .replace('R3 · 原模型','R4 · 原模型').replace('金玉与衣摆精修','冲刺步态与衣料精修')
        .replace('马尾、腰间流苏、剑格与衣摆金边','前脚落地、后脚蹬伸、围巾与下摆')
        .replace('<a href=','<a href="steps.png">步态分解</a><a href='):page;
    writeFileSync(art+'compare.html',current);
}
const browser=await chromium.launch({channel:'msedge'});
try{
    const page=await browser.newPage({viewport:{width:1240,height:830}});
    await page.goto(pathToFileURL(art+'compare.html').href,{timeout:90000});
    const load=async()=>await page.evaluate(async()=>{
        await Promise.all([...document.images].map(img=>img.decode()));
        return [...document.images].map(img=>img.naturalWidth);
    });
    const widths=await load();
    assert.equal(widths[0],800);
    assert.equal(widths[1],800);
    await page.screenshot({path:art+'compare.png',fullPage:true});
    for(const file of ['side.png',...(r4?['front.png']:[]),'clay.png','back.png','return.png','carry.png','charge.webp']){
        await page.click('[data-src="'+file+'"]');
        const sizes=await load();
        assert.equal(sizes[0],sizes[1]);
        if(file==='side.png')await page.screenshot({path:art+'compare_side.png',fullPage:true});
        if(file==='front.png')await page.screenshot({path:art+'compare_front.png',fullPage:true});
        console.log(file,sizes);
    }
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}finally{await browser.close()}
