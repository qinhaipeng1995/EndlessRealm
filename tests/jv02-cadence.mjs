// 从独立候选或接收版根目录调用。只重放本地 /party 快照，直接加载构建生成的 game.js。
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { viewport } from '../client/mini/host.ts';
const [base='../../../integration_16_0_32/',target='./',run='measure',input='build/jv02-low/']=process.argv.slice(2);
const out=input+run+'/';
const rates=(process.env.RATES||'1,2,4').split(',').map(Number);
const duration=+(process.env.PERIOD||4600);
fs.mkdirSync(out,{recursive:true});
const info={windowWidth:360,windowHeight:640,pixelRatio:2,benchmarkLevel:6};
const v=viewport({getSystemInfoSync:()=>info});
function install({sys,info,v,value,mode,seat}){
    document.body.innerHTML='<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>';
    const canvas=document.querySelector('canvas'),ev={},callbacks=[];
    const store={['endless-realm.mini.'+sys+'.v1']:value,
        ['endless-realm.mini.'+sys+'.party.v1']:JSON.stringify({account:'77111'+seat,seat,room:'863527'})};
    if(mode==='lite')store['endless-realm.effects.'+sys]='2';
    const realRAF=requestAnimationFrame.bind(window),realTimeout=setTimeout.bind(window);
    let now=500000,poll,opened=false;
    Date.now=()=>now;
    window.requestAnimationFrame=f=>callbacks.push(f);
    window.setTimeout=(fn,ms,...args)=>{
        if(opened&&ms>=0&&ms<=50){poll=fn;return -7}
        return realTimeout(fn,ms,...args);
    };
    const groups=[],labels=[],calls={};
    const host=window[sys]={
        getSystemInfoSync:()=>info,
        createCanvas:()=>canvas,createImage:()=>new Image(),
        createOffscreenCanvas:({width,height})=>Object.assign(document.createElement('canvas'),{width,height}),
        getStorageSync:k=>store[k],setStorageSync:(k,v)=>store[k]=v,
        createInnerAudioContext:()=>({play(){},stop(){},destroy(){}}),
        getNetworkType:o=>o.success({networkType:'wifi'}),
        loadSubpackage:o=>{groups.push(o.name);o.success()},
        onMemoryWarning:cb=>(window.warnings??=[]).push(cb),
        request:o=>{
            if(o.data.op==='join')opened=true;
            if(!['join','move'].includes(o.data.op))throw Error('unexpected '+o.data.op);
            o.success({statusCode:200,data:window.current});
        }
    };
    for(const n of ['TouchStart','TouchEnd','TouchMove','TouchCancel','Hide','Show','WindowResize'])host['on'+n]=fn=>ev[n]=fn;
    const tap=(x,y)=>{
        const changedTouches=[{identifier:1,clientX:v.x+x*v.scale,clientY:v.y+y*v.scale}];
        ev.TouchStart({changedTouches});ev.TouchEnd({changedTouches});
    };
    function frame(){
        for(const fn of callbacks.splice(0))fn(now);
    }
    const wait=async()=>{for(let i=0;i<9;i++)await Promise.resolve()};
    window.ready=()=>callbacks.length>0;
    window.boot=async()=>{
        frame();tap(195,550);frame();tap(195,591);await wait();frame();await wait();
        return {opened,poll:!!poll,dims:[canvas.width,canvas.height],groups};
    };
    window.sample=async(i)=>{
        window.current=window.framesData[i];
        const begin=performance.now();
        if(!poll)throw Error('no party poll');
        const fn=poll;poll=null;fn();await wait();
        const update=performance.now();
        now+=50;
        frame();
        const end=performance.now();
        return [+(update-begin).toFixed(2),+(end-update).toFixed(2),+(end-begin).toFixed(2)];
    };
    window.bench=async(n,offset=0)=>{
        const rows=[];
        let last;
        for(let i=0;i<n;i++){
            const t=await new Promise(r=>realRAF(r));
            const row=await sample((offset+i)%window.framesData.length);
            rows.push([...row,last?+(t-last).toFixed(2):0]);last=t;
        }
        return {rows,groups,dims:[canvas.width,canvas.height]};
    };
    window.pace=async(duration,start)=>{
        const ctx=canvas.getContext('2d'), original=ctx.fillRect;
        let rendered=false, seq=start,prev,epoch,clock=0,next=0;
        const r=[], tick=start;
        ctx.fillRect=function(...args){rendered=true;return original.apply(this,args)};
        while(clock<duration){
            const t=await new Promise(r=>realRAF(r));
            epoch??=t;
            clock=t-epoch;
            now=2000000+start*10000+clock;
            const begin=performance.now();
            const n=Math.floor(clock/50);
            if(clock>=next){
                window.current=window.framesData[(start+n)%140];
                const fn=poll;poll=null;if (!fn) throw Error('lost poll');fn();await wait();next=(n+1)*50;
            }
            const update=performance.now();
            rendered=false;
            frame();
            if(rendered){
                const end=performance.now();
                r.push([update-begin,end-update,end-begin,prev?t-prev:0,clock,n]);prev=t;
            }
        }
        ctx.fillRect=original;
        return r;
    };
    window.probe=async(i)=>{
        const ctx=canvas.getContext('2d'),prev={};
        labels.length=0;const strokes=[];calls.terrain=0;calls.bodies=[];calls.lite=0;calls.base=0;
        for(const method of ['drawImage','strokeText','fillText','fillRect','stroke','fill','arc','save','restore','translate','rotate','scale','ellipse','createRadialGradient']){
            calls[method]=0;prev[method]=ctx[method];
            ctx[method]=function(...args){
                calls[method]++;
                if(method==='drawImage' && args[0] instanceof HTMLCanvasElement && args[0].width===480)calls.terrain++;
                if(method==='drawImage' && args[0]?.src?.endsWith('blade_lite.webp')){
                    calls.lite++;
                    if(args[3]===160&&args[4]===120)calls.bodies.push(args[1]/160+args[2]/120*4);
                }
                if(method==='drawImage' && args[0]?.src?.endsWith('hero_moves.webp'))calls.base++;
                if(method==='stroke' && ['#aa1818','#ffe699','#ffd364','#ae3135','#d62724','#b83d1d','#ffdb58','#ffdc65','#fff7cb','#ffffff'].includes(this.strokeStyle)) strokes.push([this.strokeStyle,this.lineWidth]);
                if(method==='fillText'){
                    const {x,y}=this.getTransform().transformPoint({x:args[1],y:args[2]});
                    labels.push([String(args[0]),Math.round((x/1.5-v.x)/v.scale),Math.round((y/1.5-v.y)/v.scale)]);
                }
                return prev[method].apply(this,args);
            };
        }
        await sample(i);
        for(const key in prev)ctx[key]=prev[key];
        return {calls:{...calls},labels:[...labels],groups:[...groups],strokes};
    };
}
function summary(rows){
    const a=rows.filter(r=>r[3]>0);
    assert(a.length,'no render');
    const percentile=(k,p)=>+a.map(r=>r[k]).sort((a,b)=>a-b)[Math.ceil(p*a.length)-1].toFixed(2);
    return {n:a.length,fps:+(1000*a.length/a.reduce((s,r)=>s+r[3],0)).toFixed(1),
        p50:percentile(3,.5),p95:percentile(3,.95),over:a.filter(r=>r[3]>33.5).length,slow:a.filter(r=>r[3]>50.5).length,
        draw:percentile(1,.5),draw95:percentile(1,.95),submit:percentile(2,.5)};
}

const errors=[], report=[],browser=await chromium.launch({channel:'msedge',headless:true,timeout:200000});
try{
 for(const sys of (process.env.SYSTEMS||'wx,tt').split(',')){
    const scene=sys==='wx'?'dense':'rage',seat=sys==='wx'?1:2;
    const data=JSON.parse(fs.readFileSync(input+scene+'.json'));
    const snap=data.map(x=>JSON.stringify({...x,ticket:'offline-jv02'}));
    const page=await browser.newPage({viewport:{width:720,height:640},hasTouch:true});
    page.setDefaultTimeout(220000);
    page.on('pageerror',e=>{errors.push(String(e));console.log('error',String(e))});
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const cpu=async()=> (await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='ThreadTime').value;
    // 每场单独提供包内相对路径。静态资源和画布同源，仅允许读本机该包下的图片。
    await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin!=='http://jv02.test')return route.abort();
        if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});
        const src=url.pathname.match(/^\/(0|1)\/((?:packs\/[a-z_]+\/)?assets\/[a-zA-Z0-9_.-]+\.webp)$/);
        if(src && src[1]==='1'&&process.env.NO_LITE&&src[2].endsWith('blade_lite.webp'))return route.abort();
        if(!src)return route.abort();
        const file=path.resolve((src[1]==='0'?base:target)+'build/mini/'+sys,src[2]);
        return fs.existsSync(file)?route.fulfill({path:file,contentType:'image/webp'}):route.abort();
    });
    await page.goto('http://jv02.test/');
    await page.evaluate(()=>{document.body.innerHTML='<iframe style="position:fixed;inset:0;border:0;width:360px;height:640px"></iframe><iframe style="position:fixed;left:360px;top:0;border:0;width:360px;height:640px"></iframe>'});
    const frames=page.mainFrame().childFrames();
    assert.equal(frames.length,2);
    for(const i of [0,1]){
        const f=frames[i],dir=(i?target:base)+'build/mini/'+sys+'/';
        await f.evaluate(url=>{document.head.innerHTML='<base href="'+url+'">'},'http://jv02.test/'+i+'/');
        await f.evaluate(install,{sys,v,info,seat,mode:'run',value:JSON.stringify({version:1,platform:sys,battle:data[0].battle})});
        await f.evaluate(x=>{window.current=x[0];window.framesData=x},snap);
        await f.addScriptTag({path:dir+'game.js'});
        await f.waitForFunction(()=>ready(),null,{polling:80});
        const st=await f.evaluate(()=>boot());
        console.log(sys,i,'room',st);
        assert(st.opened && st.poll);
        assert.deepEqual(st.dims,[540,960]);
        // 对照同一批插值前后的绘制，计时阶段不使用画布回读。
        if(i&&!process.env.NO_LITE)await f.waitForFunction(()=>performance.getEntriesByType('resource').some(a=>a.name.endsWith('/blade_lite.webp')&&a.responseEnd>0),null,{polling:65,timeout:60000});
        const points=await f.evaluate(async()=>{
            const records=[];
            for(let k=0;k<120;k++){
                if([12,14,36,69,103].includes(k)){
                    const q=await probe(k);
                    records.push({k,...q,shot:document.querySelector('canvas').toDataURL().split(',')[1]});
                }else await sample(k);
                if(k%6===0)await new Promise(r=>window.setTimeout(r,54));
            }
            return records;
        });
        for(const q of points){
           fs.writeFileSync(out+sys+'-'+i+'-'+q.k+'.png',Buffer.from(q.shot,'base64'));delete q.shot;
           assert.equal(q.calls.save,q.calls.restore);
           assert(q.calls.drawImage>35);assert(q.labels.some(([s])=>s.includes('号')));
        }
        fs.writeFileSync(out+sys+'-'+i+'-check.json',JSON.stringify(points));
        console.log(sys,i,'cells',points.map(q=>q.calls.bodies.join(',')).join('/'),'base',points.map(q=>q.calls.base));
        if(i && !process.env.NO_LITE){
               const cells=points.flatMap(q=>q.calls.bodies);
               assert(points.some(q=>q.calls.bodies.length===4),'missing 4 bodies');
               assert(cells.includes(9)&&cells.includes(10)&&cells.some(k=>k>=12&&k<=15)&&cells.some(k=>k>=16),'missing movement or slam');
           }
        if(i && process.env.NO_LITE)assert(points.every(q=>!q.calls.lite) && points.some(q=>q.calls.base>0));
    }
    for(const [ix,rate] of rates.entries()){
        if(process.env.PROBE_ONLY)break;
        await cdp.send('Emulation.setCPUThrottlingRate',{rate});
        const order=(ix+(sys==='wx'?0:1)+(Number(process.env.REVERSE)||0))%2?[1,0]:[0,1];
        for(const i of order){
            await frames[i].evaluate(d=>pace(500,d),ix*5);
            const warm=await cpu();
            const rows=await frames[i].evaluate(d=>pace(d[0],d[1]),[duration,ix*5]);
            const ms=(await cpu()-warm)*1000;
            const stats={...summary(rows),thread:+(ms/rows.length).toFixed(2)};
            console.log(sys,i,rate,JSON.stringify(stats));
            report.push({sys,i,rate,stats,rows});
            fs.writeFileSync(out+'timing.json',JSON.stringify(report));
        }
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
    }
    await frames[1].evaluate(()=>{for(const cb of window.warnings||[])cb()});
    const after=await frames[1].evaluate(async()=>{for(let i=0;i<3;i++)await sample(i);return probe(4)});
    assert(after.calls.drawImage>35);assert.equal(after.calls.lite,0);assert(after.calls.base>0);
    await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
