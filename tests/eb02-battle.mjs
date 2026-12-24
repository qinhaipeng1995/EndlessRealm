import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { startPartyServer } from '../server/party.mjs';
const out='build/eb02/shots/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
const server=await startPartyServer();
try{
    for(const target of ['wx','tt','web','art3d']){
        const web=target==='web'||target==='art3d';
        const page=await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
        page.on('pageerror',err=>errors.push(err.message));
        const b=new Battle('剑士',2026);
        b.started=true;
        b.attack=1800;
        b.wave=b.waves.wave=6;
        b.waves.batch=12;
        b.waves.left=22500;
        b.enemies=[{...b.enemies[0],id:1,kind:'spark',x:99,y:233,affix:'twin',elite:true,
            age:5000,hp:120,max:120,cooldown:0}];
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
        await page.goto(web?server.url+(target==='art3d'?'#art3d':''):pathToFileURL('build/eb02/battle-'+target+'.html').href);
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
        let first=-1,bright=0,warned=false;
        for(let i=0;i<104;i++){
            const {tiles,lines}=await tick(1000/60+.001);
            if(i===55)await shot('warning');
            if(tiles.filter(tile=>tile===6).length>=2 && !tiles.includes(1))warned=true;
            if(tiles.includes(1)){
                if(first<0) first=i;
                assert.equal(tiles.filter(tile=>tile===1).length,1);
                assert.ok(tiles.filter(tile=>tile===6).length>=4);
                bright++;
            }
            if(first>=0 && i===first+3)await shot('impact');
            if(first>=0 && i===first+14)await shot('fade');
        }
        console.log(target,{first,bright,warned});
        assert.ok(warned && first>0 && bright>=6 && bright<=8);
        if(!web)assert.equal(await page.evaluate(()=>localStorage.length),0);
        await page.close();
    }
    assert.deepEqual(errors,[]);
}finally{
    await browser.close();
    await server.close();
}
