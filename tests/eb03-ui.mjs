import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fixture } from '../tools/build-eb03.mjs';
import { RULES } from '../configs/battle.ts';
import { startPartyServer } from '../server/party.mjs';
const out='build/eb03/shots/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
const server=await startPartyServer();
try{
    for(const target of ['wx','tt','web','bridge','art3d']){
        const bridge=target==='bridge';
        const web=target==='web'||target==='art3d';
        const page=await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
        page.on('pageerror',err=>errors.push(err.message));
        const b=fixture(bridge);
        await page.addInitScript(({key,state})=>{
            if(key)localStorage.setItem(key,state);
            let pending=[],time=0,lines=[],tiles=[];
            window.requestAnimationFrame=fn=>pending.push(fn);
            const pen=CanvasRenderingContext2D.prototype;
            const draw=pen.drawImage,label=pen.fillText;
            pen.fillText=function(text,...args){
                lines.push(''+text);
                return label.call(this,text,...args);
            };
            pen.drawImage=function(img,...args){
                if([162,504].includes(img.width)&&img.width===img.height&&args.length===8&&args[2]===img.width/3)
                    tiles.push((args[0]+3*args[1])/args[2]);
                return draw.call(this,img,...args);
            };
            window.tick=(dt=0)=>{
                const q=pending;
                pending=[];
                lines=[];tiles=[];
                time+=dt;
                for (const fn of q)fn(time);
                return {lines,tiles};
            };
        },{key:web?'endless-realm.preview.'+RULES.version:'',state:JSON.stringify(b)});
        const tick=ms=>page.evaluate(v=>window.tick(v),ms);
        const shot=name=>page.screenshot({path:out+target+'_'+name+'.png'});
        await page.goto(web?server.url+(target==='art3d'?'#art3d':''):pathToFileURL('build/eb03/'+(bridge?'bridge-wx':'battle-'+target)+'.html').href);
        if(web){
            const resume=page.getByText('继续冒险',{exact:true});
            await resume.waitFor({state:'attached'});
            await tick(0);
            await resume.evaluate(btn=>btn.click());
        }else{
            await page.waitForFunction(()=>window.tick().lines.includes('继续冒险'),null,{polling:30});
            await page.touchscreen.tap(195,410.5);
        }
        await tick(0);

        const seen=new Set();
        let log=[];
        for(let i=0;i<=254;i++){
            const {lines}=await tick(50);
            const tokens=lines.filter(s=>/毒|层|回复/.test(s));
            for(const l of tokens)seen.add(l);
            if(i%40===0)log.push([i,lines.slice(0,9),tokens]);
            if(bridge){
                if(i===100){await shot('queue');break}
                continue;
            }
            for(const [n,name] of [[10,'aim'],[22,'throw'],[139,'five'],[196,'leave']])
                if(i===n)await shot(name);
            if(i===133&&target==='tt'){
                // 满层后向右实移，离池时原地毒池仍有半秒。
                await page.mouse.move(74,542);await page.mouse.down();
                await page.mouse.move(138,542);
            }
            if(i===144&&target==='tt'){
                await shot('exit');await page.mouse.up();
            }
        }
        console.log(target,JSON.stringify(log),errors);
        if(!bridge){
            assert.ok([...seen].some(s=>s.includes('毒瓶')));
            assert.ok([...seen].some(s=>s.includes('毒池')));
            assert.ok([...seen].some(s=>s.includes('中毒 5 层')));
            assert.ok([...seen].some(s=>s.includes('中毒 3 层')));
        }
        if(!web)assert.equal(await page.evaluate(()=>localStorage.length),0);
        await page.close();
    }
    assert.deepEqual(errors,[]);
}finally{
    await browser.close();
    await server.close();
}
