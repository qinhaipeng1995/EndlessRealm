// 同一四人房快照逐席回放，两版各用独立画布。采样期间不做整屏读回。
import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const from=process.env.JV05_BASE||'../integration_16_0_35',to=process.env.JV05_TEST||'.';
const packets=process.env.JV05_ROOM||'build/jv05-room', dest=process.env.JV05_SHOTS||'build/jv05-check';
fs.mkdirSync(dest,{recursive:true});
const json=p=>JSON.parse(fs.readFileSync(p));
const source=p=>'data:image/webp;base64,'+fs.readFileSync(p).toString('base64');
const output=[],errors=[];
const browser=await chromium.launch({channel:'msedge',headless:true,timeout:120000});
try{
    const page=await browser.newPage({viewport:{width:390,height:693}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<style>body{margin:0}canvas{display:block;width:390px;height:693px;position:absolute;left:0;top:0}</style>');
    for(const [name,dir] of Object.entries({before:from,after:to})){
        const bundle=await build({stdin:{resolveDir:resolve(dir),contents:`
            import {Battle} from './shared/battle.ts';
            import {drawField} from './client/mini/field.ts';
            import {drawCombatCues} from './client/mini/combatCues.ts';
            ${name==='before'?'class PartyTerrain {}':"import {CrowdFloor as PartyTerrain} from './client/mini/crowdFloor.ts';"}
            window.${name}={Battle,drawField,drawCombatCues,PartyTerrain};`},bundle:true,minify:true,write:false});
        await page.addScriptTag({content:bundle.outputFiles[0].text});
    }
    await page.evaluate(()=>{
        const raf=()=>new Promise(r=>requestAnimationFrame(r));
        function setup(mode,scale,low){
            const {Battle,drawField,drawCombatCues,PartyTerrain}=window[mode];
            const canvas=document.body.appendChild(document.createElement('canvas'));
            canvas.width=Math.round(390*scale);canvas.height=Math.round(693*scale);
            const g=canvas.getContext('2d');
            const host={createOffscreenCanvas:({width,height})=>Object.assign(document.createElement('canvas'),{width,height})};
            const seats=Array.from({length:4},()=>({b:new Battle(),terrain:new PartyTerrain(host)}));
            const draw=(s,i,direct=false)=>{
                const seat=seats[i],b=Object.assign(seat.b,s.battle);
                const cache=direct?undefined:seat.terrain.atScale?.(scale);
                g.setTransform(scale,0,0,scale,0,0);
                g.save();g.beginPath();g.rect(0,0,390,693);g.clip();
                drawField(g,b,images,b.timer,s.peers,false,false,360,false,Infinity,undefined,cache);
                g.restore();drawCombatCues(g,b);
            };
            function inspect(s,i,direct=false){
                const prev={},counts={};
                for(const op of ['drawImage','fillRect','ellipse','beginPath','arc','scale','translate','rotate','save','restore','stroke']){
                    prev[op]=g[op];counts[op]=0;
                    g[op]=function(...args){counts[op]++;return prev[op].apply(this,args)};
                }
                draw(s,i,direct);
                Object.assign(g,prev);
                return {counts,rgba:g.getImageData(0,0,canvas.width,canvas.height).data};
            }
            return {mode,draw,inspect,canvas,gaps:[],cost:[],cold:[]};
        }
        const diff=(a,b)=>{
            let changed=0,err=0,alpha=0;
            for(let j=0;j<a.length;j+=4){
                let d=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2]);
                err+=d;
                if(d>48)changed++;
                if(a[j+3]!==b[j+3])alpha++;
            }
            return {mae:err/(a.length*.75),changed:changed*4/a.length,alpha};
        };
        window.trial=async({rows,k,n,low,loops})=>{
            document.querySelectorAll('canvas').forEach(x=>x.remove());
            const scale=low?540/390:2;
            const states=['before','after'].map(mode=>setup(mode,scale,low));
            if((k+(low?1:0))%2)states.reverse();
            for(const s of states){
                s.canvas.style.zIndex='2';
                let prev=await raf();
                for(let i=0;i<12;i++){
                    const t=performance.now();
                    s.draw(rows[i%rows.length][i%4],i%4);
                    const cpu=performance.now()-t,now=await raf();
                    s.cold.push([now-prev,cpu]);prev=now;
                }
                s.canvas.style.zIndex='0';
            }
            for(let round=0;round<loops;round++){
                for(const state of states){
                    state.canvas.style.zIndex='2';
                    let prev;
                    for(let j=-3;j<rows.length;j++){
                        const i=(round+Math.floor(Math.max(0,j)/8))%4;
                        const t=await raf();
                        const start=performance.now();
                        state.draw(rows[Math.max(0,j)][i],i);
                        if(j>=0){
                            state.gaps.push(t-prev);
                            state.cost.push(performance.now()-start);
                        }
                        prev=t;
                    }
                    state.canvas.style.zIndex='0';
                }
                states.reverse();
            }
            const best=rows.map((s,i)=>({i,num:s[0].battle.enemies.filter(e=>e.variant===k&&e.warning).length})).sort((a,b)=>b.num-a.num)[0];
            const frame=rows[best.i][0];
            const still=structuredClone(frame);
            for(const e of still.battle.enemies){delete e.warning;delete e.swing;delete e.followUp;}
            const scans={};
            const result=states.map(state=>{
                const original=state.inspect(still,0,true);
                const cached=state.inspect(still,0);
                scans[state.mode]=original.rgba;
                const sample=state.inspect(frame,0);
                const png=state.canvas.toDataURL().split(',')[1];
                return {mode:state.mode,k,n,low,gaps:state.gaps,cost:state.cost,cold:state.cold,
                    count:sample.counts,warnings:best.num,png,cache:diff(original.rgba,cached.rgba)};
            });
            return {result,delta:diff(scans.before,scans.after)};
        };
    });
    const quick=process.argv.includes('--quick');
    const rounds=Number(process.env.JV05_LOOPS||2);
    for(const low of [false,true]){
        const pack=to+'/build/mini/'+(low?'wx':'tt')+'/';
        const files={};
        for(const f of fs.readdirSync(pack+'assets'))if(f.endsWith('.webp'))files[f.slice(0,-5)]=source(pack+'assets/'+f);
        if(!low)for(const [key,{path,group}] of Object.entries(json(to+'/build/subpackages/qiniu/manifest.json')))if(group&&path.endsWith('.webp'))files[key]=source(pack+'packs/'+group+'/assets/'+path);
        await page.evaluate(async data=>{
            window.images={};
            await Promise.all(Object.entries(data).map(async([k,url])=>{const im=new Image();im.src=url;await im.decode();images[k]=im}));
        },files);
        for(const n of (quick?[260]:[260,130]))for(const k of [4,5]){
            const rows=json(packets+'/'+n+'-'+k+'.json');
            assert(rows.length>0&&rows.every(a=>a.length===4&&a.every(s=>s.peers.length===3)));
            const {result,delta}=await page.evaluate(raw=>window.trial(JSON.parse(raw)),JSON.stringify({rows,k,n,low,loops:rounds}));
            for(const s of result){
                const label=[low?'wx':'tt',n,k,s.mode].join('-');
                fs.writeFileSync(dest+'/'+label+'.png',Buffer.from(s.png,'base64'));
                delete s.png;s.body=delta;
                const q=(a,p)=>+a.slice().sort((a,b)=>a-b)[Math.ceil(p*a.length)-1].toFixed(2);
                console.log(label,'fps',+(1000*s.gaps.length/s.gaps.reduce((x,y)=>x+y)).toFixed(1),
                    'draw',q(s.cost,.5),q(s.cost,.95),'gap',q(s.gaps,.95),'slow',s.gaps.filter(t=>t>50.5).length,
                    'save',s.count.save,'body',delta.mae.toFixed(3),'tile',s.cache.mae.toFixed(3));
                output.push(s);
            }
            fs.writeFileSync(dest+'/timing.json',JSON.stringify(output));
            assert(delta.mae<1.5&&delta.alpha===0,'本体差异 '+JSON.stringify(delta));
            assert(result.every(s=>s.cache.mae<5&&s.cache.alpha===0),'地面出现缺口或异常色差');
        }
    }
    assert.deepEqual(errors,[]);
}finally{await browser.close()}
