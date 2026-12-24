import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {example} from './eq01-scenes.mjs';
import {viewport} from '../client/mini/host.ts';

mkdirSync('build/jade',{recursive:true});
const browser=await chromium.launch({channel:'msedge'});
try {
    for (const platform of ['wx','tt']) {
        const dir='build/mini/'+platform+'/';
        const size={width:390,height:844};
        const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{left:0,right:390,top:24,bottom:826}};
        const view=viewport({getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56})});
        const page=await browser.newPage({viewport:size,deviceScaleFactor:2});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        const battle=example();
        if(platform==='wx') battle.inventory.worn.fill(0);
        const armed=!!battle.inventory.worn[0];
        const value=JSON.stringify({version:1,platform,battle});
        await page.goto(pathToFileURL(dir+'game.json').href,{timeout:90000});
        await page.evaluate(({info,platform,value,view})=>{
            document.body.innerHTML='<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>';
            const canvas=document.querySelector('canvas');
            const ctx=canvas.getContext('2d');
            const paint=ctx.drawImage.bind(ctx);
            window.jade=[];
            ctx.drawImage=(img,...args)=>{
                if(img.width===2304&&img.height===1368) jade.push(args.slice(0,4));
                paint(img,...args);
            };
            const storage={['endless-realm.mini.'+platform+'.v1']:value};
            const host=window[platform]={
                getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56}),
                createCanvas:()=>canvas,createImage:()=>new Image(),
                getStorageSync:k=>storage[k],setStorageSync:(k,v)=>storage[k]=v,
                getNetworkType:o=>o.success({networkType:'wifi'}),loadSubpackage:o=>o.success(),
                onMemoryWarning:fn=>window.memory=fn,
                createInnerAudioContext:()=>({play(){},stop(){},destroy(){}}),
            };
            const handlers={};
            for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize'])
                host['on'+name]=fn=>handlers[name]=fn;
            window.requestAnimationFrame=fn=>window.pending=fn;
            let now=100;
            window.step=(touch=false)=>{
                if(touch)handlers.TouchStart({changedTouches:[{identifier:7,clientX:view.x+195*view.scale,clientY:view.y+412*view.scale}]});
                for(let i=0;i<2;i++){
                    const fn=window.pending;
                    window.pending=null;
                    fn?.(now+=17);
                }
                return jade.length;
            };
        },{info,platform,value,view});
        await page.addScriptTag({path:dir+'game.js'});
        await page.waitForFunction(()=>!!window.pending,null,{polling:60,timeout:60000});
        await page.evaluate(()=>{step();step(true)});
        await page.waitForFunction(()=>step()>0,null,{polling:120,timeout:60000});
        const frames=await page.evaluate(()=>jade);
        console.log(platform,armed,frames.at(-1));
        const bodies=frames.filter(f=>f[1]<1080);
        assert.ok(bodies.length && bodies.every(f=>f[2]===192&&f[3]===180));
        assert.equal(frames.length, bodies.length*(armed?1:2));
        await page.screenshot({path:'build/jade/'+platform+'.png',timeout:60000});
        assert.equal(await page.evaluate(()=>{memory();jade.length=0;step();return step()}),0);
        await page.screenshot({path:'build/jade/'+platform+'_base.png',timeout:60000});
        assert.deepEqual(errors,[]);
        await page.close();
    }
} finally {await browser.close();}
