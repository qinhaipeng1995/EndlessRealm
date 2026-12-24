import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

mkdirSync('build/sp01/shots',{recursive:true});
const browser = await chromium.launch({channel:'msedge',headless:true});
try {
    const errors = [];
    for (const target of ['wx','tt','web']) {
        const web=target==='web';
        const url=pathToFileURL(web?'sp01-web.html':'build/sp01/'+target+'.html').href;
        const p=await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
        p.setDefaultTimeout(45000);
        p.on('pageerror',e=>{errors.push(String(e));console.error(e.message)});
        await p.addInitScript(()=>{
            if(location.protocol!=='file:')return;
            let now = 100, batch = [];
            window.labels = [];
            const pen = CanvasRenderingContext2D.prototype;
            const draw = pen.fillText;
            pen.fillText = function(text,...args){
                if(this.canvas.isConnected)window.labels.push(text);
                return draw.call(this,text,...args);
            };
            window.requestAnimationFrame = fn => batch.push(fn);
            window.run=(n=1)=>{
                for(let i=0;i<n;i++){
                    now+=1000/60;
                    const active=batch;
                    batch=[];
                    if(active.length)window.labels=[];
                    active.forEach(fn=>fn(now));
                }
            };
        });
        const tick=n=>p.evaluate(n=>window.run(n),n);
        const tap=async(x,y)=>{await p.mouse.click(x,y);await tick(1);};
        const check=async text=>{
            // 当前网页的波次在冒险画布显示，倍速选档仍用原生按钮。
            const result=await p.evaluate(web=>(web?document.body.innerText+'|':'')+window.labels.join('|'),web);
            assert.ok(result.includes(text),target+' missing '+text+' in '+result.slice(-230));
        };
        await p.goto(url);
        await p.waitForFunction(web=>{
            window.run();
            return web ? document.querySelector('#xp').style.width==='0%' : window.labels.length>5;
        },web,{polling:100});
        if(!web)await tap(195,583);
        await tap(296,34);
        await check('战斗倍速');
        await tap(297,177);
        await check('3×');
        await p.mouse.move(60,530);
        await p.mouse.down();
        await p.mouse.move(112,530);
        await tick(8);
        await p.mouse.up();
        await check('3×');
        await p.goto('about:blank');
        await p.goto(url+'#boss');
        await p.waitForFunction(web=>{
            window.run();
            return web?document.querySelector('#veil .go'):window.labels.includes('继续冒险');
        },web,{polling:100});
        if (web) {
            await p.evaluate(()=>document.querySelector('#veil .go').click());
            await p.waitForFunction(()=>{
                window.run(1);
                return window.labels.some(text=>String(text).includes('第4波'));
            },null,{polling:100});
        } else await tap(195,412);
        await check('第4波');
        await tap(296,34);
        await tap(195,180);
        if(web)await p.evaluate(()=>document.querySelector('#awaken').click());
        else await tap(318,542);
        await tick(6);
        await check('2×');
        await p.screenshot({path:'build/sp01/shots/'+target+'_awake.png'});
        await tap(296,34);
        await tap(296,34);
        await tap(297,180);
        await check('3×');
        assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),[]);
        console.log(target,'离线试玩开局、走位、第 4 波、觉醒、切档、浏览器存档隔离通过');
        await p.close();
    }
    assert.deepEqual(errors,[]);
} finally {
    await browser.close();
}
