import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { viewport } from '../client/mini/host.ts';

const browser=await chromium.launch({ channel:'msedge', headless:true });
try {
    await mkdir('build/eq02/shots',{recursive:true});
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
        await page.goto(pathToFileURL('build/eq02/旧装保护与换回试玩.html').href);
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
        await check('field');
        await has('旧装已保护');
        await tap(195,626);
        await has('一键换回');
        await page.screenshot({path:'build/eq02/shots/demo_'+width+'.png'});
        await tap(270,635);
        await has('已换回星砂戒指');
        for (const id of ['bag','full','error']) {
            await page.locator('[data-case="'+id+'"]').tap();
            await page.locator('[data-case="'+id+'"][aria-current=true]').waitFor();
            await check(id);
            await tap(346,102);
            await has('快捷分解');
            if (id==='bag') {
                await tap(285,668);
                await has('已选 2 件');
                await tap(65,284);
                await has('仅本次选中');
                await tap(280,569);
                await has('已选 3 件');
                continue;
            }
            if (id==='full') {
                await tap(261,670);
                await has('刚换下');
                await tap(263,610);
                await has('背包已满');
            } else {
                await tap(57,480);
                await has('一键换回');
                await tap(270,635);
                await has('重试');
                await page.waitForTimeout(400);
            }
            await tap(270,635);
            await has('已换回星砂戒指');
        }
        assert.deepEqual(errors,[]);
        console.log(width,'试玩四场景、旧装保护和换回通过');
        await page.close();
    }
} finally {await browser.close()}
