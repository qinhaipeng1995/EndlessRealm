import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { viewport } from '../client/mini/host.ts';

const browser=await chromium.launch({ channel:'msedge', headless:true });
try {
    await mkdir('build/eq01/shots',{recursive:true});
    for (const [width,height] of [[1216,870],[390,844]]) {
        const page=await browser.newPage({viewport:{width,height},hasTouch:true});
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
        page.setDefaultTimeout(12000);
        await page.addInitScript(()=>{
            window.trace=new Set();
            const draw=CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText=function(name,...args){
                trace.add(name);
                draw.call(this,name,...args);
            };
        });
        await page.goto(pathToFileURL('build/eq01/自动装备试玩.html').href);
        const has=word=>page.waitForFunction(word=>Array.from(trace).some(t=>String(t).includes(word)),word);
        const tap=async(x,y)=>{
            const {width:windowWidth,height:windowHeight}=await page.locator('canvas').boundingBox();
            const v=viewport({getSystemInfoSync:()=>({windowWidth,windowHeight,pixelRatio:1})});
            await page.locator('canvas').tap({position:{x:x*v.scale+v.x,y:y*v.scale+v.y}});
        };
        const check=async id=>{
            assert.equal(await page.locator('[aria-current="true"]').getAttribute('data-case'),id);
            await has('继续冒险');
            await tap(195,412);
        };
        await check('settings');
        await tap(346,102);
        await has('一键穿戴');
        await tap(215,414);
        await has('自动处理装备');
        await page.screenshot({path:'build/eq01/shots/demo_'+width+'.png'});
        await tap(311,475);
        await has('分解后无法找回');
        await tap(268,634);
        await has('设置已同步');
        for (const [id,word] of Object.entries({
            fill:'已穿上',upgrade:'已换上',keep:'已留包',salvage:'晶石 +3',full:'背包已满',
        })) {
            await page.locator('[data-case="'+id+'"]').tap();
            await page.locator('[data-case="'+id+'"][aria-current=true]').waitFor();
            await check(id);
            await has(word);
            if(id==='upgrade')await page.screenshot({path:'build/eq01/shots/demo_upgrade_'+width+'.png'});
        }
        assert.deepEqual(errors,[]);
        console.log(width,'试玩六场景、设置与换装提示通过');
        await page.close();
    }
} finally {await browser.close()}
