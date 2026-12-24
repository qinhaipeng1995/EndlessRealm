// 用隔离的进度与手动时钟回放实际发布文件。弹道来自共享发射函数。
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright-core';
import {Battle} from '../shared/battle.ts';
import {fly,release} from '../shared/enemyProjectiles.ts';
import {viewport} from '../client/mini/host.ts';
import {RULES} from '../configs/battle.ts';

const out = process.env.JV04_OUT || 'build/jv04';
await mkdir(out,{recursive:true});
const size={width:390,height:844};
const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{left:0,right:390,top:24,bottom:826}};
const menu={bottom:56};
const view=viewport({getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>menu});
const problems=[], report=[];
function scene(mode){
    const b=new Battle('剑士',2026);
    Object.assign(b,{started:true,attack:30000,wave:21,level:23,job:'御剑使',shield:0,enemies:[]});
    Object.assign(b.waves,{wave:21,left:27000,batch:100,shots:[],pools:[]});
    b.player.y+=240;
    const point=(x,y)=>({x:b.player.x+x,y:b.player.y+y});
    function add(kind,x,y,props={}){
        const e={...point(x,y),id:b.enemies.length+1,kind,bornWave:b.wave,age:5000,depth:0,
            hp:120,max:120,cooldown:3000,flash:0,...props};
        b.enemies.push(e);
        return e;
    }
    const core=[['jelly',-12,-152],['sprinter',-92,121],['shell',-146,34],['spark',150,42],
        ['ram',-91,3],['guard',35,168]];
    if(mode==='opening'){
        b.wave=b.waves.wave=1;b.job='剑士';b.level=1;
        for(const [x,y] of [[-117,-84],[11,-139],[117,-94],[-112,65],[101,64],[12,155]])add('jelly',x,y);
    }else if(mode==='common'){
        for(const args of core)add(...args);
        add('jelly',-89,-82);add('sprinter',81,-87);add('jelly',-1,89);
    }else{
        const bean=add('jelly',-138,-109,{ranged:'bean'});
        const bat=add('jelly',133,-136,{ranged:'bat'});
        const tox=add('jelly',-142,154,{ranged:'bean',toxic:true,cooldown:8500});
        const angle=e=>Math.atan2(b.player.y-e.y,b.player.x-e.x);
        if(mode==='aim'){
            for(const e of [bean,bat,tox])e.cooldown=0;
            for(const e of [bean,bat])e.cast={angle:angle(e),left:244};
            b.waves.bottleId=1;
            tox.bottle={id:1,...point(0,28),left:360,from:{x:tox.x,y:tox.y}};
        }else{
            for(const e of [bean,bat])release(b.waves.shots,e,angle(e),8);
            fly(b.waves.shots,[],335,[]);
            if(mode!=='plain'){
                for(const args of core)add(...args);
                add('guard',-83,-193);add('shell',75,-195);add('jelly',16,105);
                add('sprinter',-148,-27);add('spark',135,170);
                b.waves.pools.push({...point(85,79),id:1,from:{x:tox.x,y:tox.y},left:4880});
            }
        }
    }
    b.waves.serial=b.enemies.length;
    return b;
}
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
for(const [platform,mode,offline] of [['tt','aim',false],['web','mixed',false],['web','plain',true],
    ['wx','mixed',false],['tt','mixed',true],['wx','common',false],['wx','plain',false],['wx','opening',false]]){
    const web=platform==='web', b=scene(mode);
    const name=platform+'_'+mode+(offline?'_lite':'');
    const p=await browser.newPage({viewport:size,deviceScaleFactor:2,reducedMotion:offline?'reduce':'no-preference'});
    // 让 png/webp 与预览用同一来源，浏览器允许抽样，无需改安全设置或开放端口。
    const root='http://jv04.local/';
    await p.route('**/*',async route=>{
        const url=new URL(route.request().url());
        const path=resolve(decodeURIComponent(url.pathname.slice(1)));
        if(url.origin+'/'!==root || !path.startsWith(resolve('.')+sep) ||
            !/\.(webp|html|png|js|json|css|mp3|wav|svg|glb|ogg)$/.test(path))return route.abort();
        await route.fulfill({path}).catch(()=>route.abort());
    });
    p.setDefaultTimeout(60000);
    p.on('pageerror',e=>problems.push(e.message));
    await p.addInitScript(({platform,menu,info,b,web,offline,version})=>{
        let now=100,pending=[],frames=[],seed=null,high=false,jellies=0;
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
        proto.drawImage=function(img,...a){
            const ret=draw.call(this,img,...a);
            if(img.src?.includes('/packs/monsters/'))high=true;
            if(img.src?.endsWith('/assets/jelly_faces.webp')&&a.length===8)jellies++;
            if(img.width*3===img.height*5&&a.length===8&&a[2]===img.width/5&&a[3]===a[2]){
                const id=(a[0]+a[1]*5)/a[2];
                frames.push(id);
                if(id===11)seed={ctx:this,m:this.getTransform()};
            }
            return ret;
        };
        window.requestAnimationFrame=fn=>pending.push(fn);
        window.go=(delta=0)=>{
            now+=delta;frames=[];seed=null;jellies=0;
            const q=pending;pending=[];for(const fn of q)fn(now);
            return {frames,high,jellies};
        };
        window.sample=()=>{
            if(!seed)return null;
            const {m,ctx}=seed;
            const f=Math.hypot(m.a,m.b),r=Math.round(f*15);
            const d=ctx.getImageData(Math.round(m.e)-r,Math.round(m.f)-r,2*r,2*r).data;
            let dark=0,light=0,green=0;
            for(let i=0;i<d.length;i+=4){
                const x=d[i],y=d[i+1],z=d[i+2];
                if(x<49&&y<94&&z<80&&d[i+3]>175)dark++;
                if(x>237&&y>236&&z>123)light++;
                if(y>x+30&&y>125&&z<115)green++;
            }
            return [dark,light,green].map(v=>Math.round(v/f/f));
        };
        if(web){localStorage.setItem('endless-realm.preview.'+version,JSON.stringify(b));return}
        const handlers={},storage={['endless-realm.mini.'+platform+'.v1']:JSON.stringify({version:1,platform,battle:b})};
        const host={getSystemInfoSync:()=>info,getMenuButtonBoundingClientRect:()=>menu,
            getNetworkType:o=>o.success({networkType:'wifi'}),
            loadSubpackage:o=>setTimeout(()=>offline?o.fail?.({errMsg:'offline'}):o.success(),0),
            createCanvas:()=>document.querySelector('canvas'),createImage:()=>new Image(),
            createOffscreenCanvas:()=>document.createElement('canvas'),
            getStorageSync:k=>storage[k],setStorageSync:(k,v)=>storage[k]=v,
            createInnerAudioContext:()=>({play(){},stop(){},destroy(){}})};
        for(const id of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize','MemoryWarning'])
            host['on'+id]=fn=>handlers[id]=fn;
        window[platform]=host;
        window.ready=()=>pending.length>0&&!!handlers.TouchStart;
        window.resume=(x,y)=>{
            const event={changedTouches:[{clientX:x,clientY:y,identifier:1}]};
            handlers.TouchStart(event);handlers.TouchEnd(event);
            if(offline)handlers.MemoryWarning?.({level:10});
        };
    },{platform,menu,info,b,web,offline,version:RULES.version});
    if(web){
        await p.goto(root+'index.html');
        const btn=p.getByText('继续冒险',{exact:true});
        await btn.waitFor({state:'attached'});
        await p.evaluate(()=>go());
        await btn.evaluate(el=>el.click());
    }else{
        const dir='build/mini/'+platform+'/';
        await p.goto(root+dir+'game.json');
        await p.evaluate(()=>document.body.innerHTML='<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>');
        await p.addScriptTag({path:dir+'game.js'});
        await p.waitForFunction(()=>window.ready(),null,{polling:50});
        await p.evaluate(v=>{go(17);go(17);resume(v.x+195*v.scale,v.y+412*v.scale)},view);
    }
    await p.evaluate(()=>{go(17);go(17)});
    if(!web&&!offline&&['common','mixed'].includes(mode)){
        await p.waitForFunction(()=>go(0).high,null,{polling:150,timeout:60000});
    }
    const {frames,high,jellies,pixels}=await p.evaluate(()=>({...go(17),pixels:sample()}));
    await p.screenshot({path:out+'/'+name+'.png'});
    const item={name,high,jellies,frames,pixels};report.push(item);console.log(JSON.stringify(item));
    await p.close();
    if(mode==='aim'){
        for(const i of [3,4,5])assert(frames.includes(i),name+' pose '+i);
    }else if(mode==='opening'){
        assert.equal(jellies,6);
    }else if(mode!=='common'){
        assert.equal(frames.filter(i=>i===11).length,1,name+' seed');
        assert.equal(frames.filter(i=>i===12).length,3,name+' moons');
        if(mode==='mixed')assert(frames.indexOf(14)<frames.indexOf(11)&&frames.includes(14),name+' pool');
        assert(pixels&&pixels.every(v=>v>10),name+' seed contrast '+pixels);
    }else for(const i of [9,10])assert(frames.includes(i),name+' profile '+i);
    if(!web&&offline)assert(!high);
}
assert.deepEqual(problems,[]);
await writeFile(out+'/ui.json',JSON.stringify(report,null,2));
}finally{await browser.close()}
