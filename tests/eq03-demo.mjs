import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { viewport } from '../client/mini/host.ts';

const browser=await chromium.launch({ channel:'msedge', headless:true });
try {
    await mkdir('build/eq03/shots',{recursive:true});
    for (const [width,height] of [[1216,870],[390,844]]) {
        const page=await browser.newPage({viewport:{width,height},hasTouch:true});
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
        page.setDefaultTimeout(35000);
        await page.addInitScript(()=>{
            window.trace=new Set();
            const draw=CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText=function(name,...args){
                trace.add(name);
                draw.call(this,name,...args);
            };
        });
        await page.goto(pathToFileURL('build/eq03/穿戴负重与移速试玩.html').href);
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
        await has('已留包');
        await tap(195,626);
        await has('穿上重甲');
        await page.screenshot({path:'build/eq03/shots/demo_'+width+'.png'});
        await tap(270,635);
        await has('已穿上青岚·重甲袍');
        for(const id of ['bag','heavy','tank','reserve','protect']) {
            await page.locator('[data-case="'+id+'"]').tap();
            await page.locator('[data-case="'+id+'"][aria-current=true]').waitFor();
            await check(id);
            if(id==='reserve'){ await has('空槽预留'); continue; }
            await tap(346,102);
            await has('快捷分解');
            if(id==='protect'){
                await tap(285,668);
                await has('可提速');
            }else{
                await tap(192,377);
                await has('穿戴负重');
                await has(id==='bag'?'还可增加 2 点':id==='heavy'?'超出 8 点':'超出 5 点');
            }
        }
        assert.deepEqual(errors,[]);
        console.log(width,'试玩六场景、负重和保护通过');
        await page.close();
    }
} finally {await browser.close()}
