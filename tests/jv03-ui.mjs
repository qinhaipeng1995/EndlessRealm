// 在真实小游戏构建与网页入口上用独立内存存档核对职业行、杖头、双档和脚底。
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';
import { viewport } from '../client/mini/host.ts';
import { startPartyServer } from '../server/party.mjs';

const dest='build/jv03/';
mkdirSync(dest,{recursive:true});
const jobs=['法师','元素术士','星界召唤师'];
const size={width:390,height:844};
const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{left:0,right:390,top:24,bottom:826}};
const view=viewport({getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56})});
const browser=await chromium.launch({channel:'msedge',timeout:120000});
const errors=[];
const server=await startPartyServer();
const casts=process.argv.includes('--cast');
const fit=process.argv.includes('--fit');
try{
    for(const platform of casts||fit?['wx','tt']:(process.argv.slice(2).length?process.argv.slice(2):['wx','tt','web'])){
        for(const [row,job] of jobs.entries()){
            const page=await browser.newPage({viewport:size,deviceScaleFactor:2,hasTouch:true});
            page.setDefaultTimeout(90000);
            page.on('pageerror',e=>errors.push(e.message));
            const battle=new Battle('法师',782);
            Object.assign(battle,{started:true,level:row?23:8,job,shield:0});
            battle.waves.phase='rest';battle.waves.left=30000;battle.enemies=[];
            const armed=platform==='tt'&&!casts;
            battle.inventory=createGear(true,armed);
            assert.equal(!!battle.inventory.worn[0],armed);
            if(casts) {
                // 微信向右跑，抖音向上移动并保持向右面朝。左上方的敌人仍在原有扇区内。
                const p=battle.player;
                p.y=1250;
                battle.attack=1700;
                battle.enemies=[{id:1,kind:'shell',age:5000,bornWave:1,depth:0,
                    x:p.x+(platform==='wx'?245:-156),y:p.y+(platform==='wx'?-106:-207),hp:90000,max:90000,
                    cooldown:9000,flash:0,elite:false,boss:false}];
            }
            const snap=name=>page.screenshot({path:dest+platform+'_'+row+name+'.png',scale:'css'});
            const instrument=()=>{
                window.figures=[];
                const paint=CanvasRenderingContext2D.prototype.drawImage;
                CanvasRenderingContext2D.prototype.drawImage=function(im,...a){
                    if((im.width===2400||im.width===1080)&&im.height*10===im.width*3&&a.length===8){
                        const w=im.width/10;
                        if(a[6]===444&&a[2]===w || a[6]===148&&a[2]===w/3)
                            window.figures.push([w,Math.floor(a[1]/w),a[0]/w,a[2]/w]);
                    }
                    return paint.call(this,im,...a);
                };
            };
            if(platform==='web'){
                await page.addInitScript(instrument);
                await page.addInitScript(s=>localStorage.setItem('endless-realm.preview.1.mage',s),JSON.stringify(battle));
                await page.goto(server.url+'/?class=mage');
                await page.getByText('继续冒险').tap();
                await page.waitForFunction(()=>window.figures.length>1);
            }else{
                const dir='build/mini/'+platform+'/';
                await page.goto(pathToFileURL(dir+'game.json').href);
                await page.evaluate(instrument);
                await page.evaluate(({info,platform,view,value})=>{
                    document.body.innerHTML='<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>';
                    const canvas=document.querySelector('canvas');
                    const storage={['endless-realm.mini.'+platform+'.v1']:value};
                    const host=window[platform]={
                        getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:56}),
                        createCanvas:()=>canvas,createImage:()=>new Image(),
                        getStorageSync:k=>storage[k],setStorageSync:(k,v)=>storage[k]=v,
                        getNetworkType:o=>o.success({networkType:'wifi'}),loadSubpackage:o=>o.success(),
                        onMemoryWarning:fn=>window.memory=fn,
                        createInnerAudioContext:()=>({play(){},stop(){},destroy(){}}),
                    };
                    const h={};
                    for(const n of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize'])
                        host['on'+n]=fn=>h[n]=fn;
                    window.requestAnimationFrame=fn=>window.pending=fn;
                    window.touch=(n,x,y)=>h['Touch'+n]({changedTouches:[{identifier:7,clientX:view.x+x*view.scale,clientY:view.y+y*view.scale}]});
                    let now=100;
                    window.ticks=0;
                    window.step=(count=2)=>{
                        for(let i=0;i<count;i++){
                            const fn=window.pending;window.pending=null;if(fn){ticks++;fn(now+=17)}
                        }
                        return figures.length;
                    };
                },{info,platform,view,value:JSON.stringify({version:1,platform,battle})});
                await page.addScriptTag({path:dir+'game.js'});
                await page.waitForFunction(()=>!!window.pending,null,{polling:120});
                await page.evaluate(()=>{step();touch('Start',195,412);step()});
                await page.waitForFunction(()=>{step();return figures.some(a=>a[0]===240&&a[3]===1)},null,{polling:150});
                await page.evaluate(()=>{figures.length=0;step(6)});
            }
            const frames=await page.evaluate(()=>figures.slice(-20));
            console.log(platform,job,frames.slice(-2));
            const body=frames.filter(a=>a[3]===1);
            assert.ok(body.length>0&&body.every(a=>a[0]===240&&a[1]===row&&a[2]>=0&&a[2]<8));
            assert.equal(frames.some(a=>a[2]>=8),!armed);
            if(fit){
                await page.evaluate(()=>{
                    touch('End',195,412);step(4);figures.length=0;
                    touch('Start',346,94);touch('End',346,94);step(8);
                });
                await snap('_front');
                for(const [name,col,dx] of [['front',4,0],['side',5,63],['back',6,114]]){
                    const views=await page.evaluate(dx=>{
                        if(dx===63)touch('Start',170,176);
                        if(dx)touch('Move',170+dx,176);
                        figures.length=0;step(6);
                        return figures.filter(f=>f[3]===1);
                    },dx);
                    await snap('_'+name);console.log(platform,job,name,views.at(-1));
                    assert.ok(views.some(f=>f[1]===row&&f[2]===col),name);
                }
                await page.evaluate(()=>touch('End',284,176));
                assert.deepEqual(errors,[]);await page.close();continue;
            }
            if(casts){
                const motion=await page.evaluate(col=>{
                    if(ticks<89)step(89-ticks);
                    touch('Start',154,570);
                    if(col===0)touch('Move',250,570);else touch('Move',154,474);
                    figures.length=0;
                    for(let i=0;i<62;i++){
                        step(1);
                        if(figures.some(a=>a[2]===col&&a[3]===1)){step(col===1?10:3);break}
                    }
                    return {ticks,cols:figures.filter(a=>a[3]===1).map(a=>a[2])};
                },platform==='wx'?0:1);
                console.log('cast',platform,job,motion);
                await snap('_cast');
                assert.equal(motion.cols.at(-1),platform==='wx'?0:1);
                await page.evaluate(()=>step(6));
                await snap('_recover');
                assert.equal(await page.evaluate(()=>figures.filter(a=>a[3]===1).at(-1)[2]),2);
                assert.deepEqual(errors,[]);
                await page.close();continue;
            }
            await snap('');
            if(platform!=='web'){
                const walk=await page.evaluate(()=>{figures.length=0;touch('Start',154,570);touch('Move',250,574);step(19);return figures});
                assert.ok(walk.some(a=>a[1]===row&&a[2]===2&&a[3]===1));
                await snap('_walk');
                const low=await page.evaluate(()=>{memory();figures.length=0;step(9);return figures.filter(a=>a[3]===1)});
                assert.ok(low.length&&low.every(a=>a[0]===108&&a[1]===row));
                await snap('_base');
            }
            assert.deepEqual(errors,[]);
            await page.close();
        }
    }
}finally{await browser.close();await server.close()}
