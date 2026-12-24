// 隔离场景直调战场绘制，验证发行图集。故意不经过存档、房间或伤害模拟。
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { viewpoint } from './region-point.mjs';

const output=process.env.JV05_PROOF ?? 'build/jv05/frames';
mkdirSync(output,{recursive:true});
const world=new Battle().world;
world.seed=93;
const points=Array.from({length:6},(_,n)=>viewpoint(world,n+1));
const js=await build({
    stdin:{resolveDir:process.cwd(),contents:`
        import { Battle } from './shared/battle.ts';
        import { explore } from './shared/world.ts';
        import { drawField } from './client/mini/field.ts';
        import { WAVES } from './configs/waves.ts';
        window.frameTools={Battle,explore,drawField,WAVES};`},
    write:false, bundle:true, minify:true,
});
const browser=await chromium.launch({channel:'msedge',headless:true});
const src=(f)=>'data:image/webp;base64,'+readFileSync(resolve(f)).toString('base64');
const manifest=JSON.parse(readFileSync('build/subpackages/qiniu/manifest.json','utf8'));
const errors=[];
try {
    const p=await browser.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    await p.addScriptTag({content:js.outputFiles[0].text});
    for (const sys of ['wx','tt']) {
        const dir='build/mini/'+sys+'/';
        const base={},hd={};
        for(const f of readdirSync(dir+'assets'))if(f.endsWith('.webp'))base[f.slice(0,-5)]=src(dir+'assets/'+f);
        for(const [id,{path,group}] of Object.entries(manifest)){
            if(group && path.endsWith('.webp'))hd[id]=src(dir+'packs/'+group+'/assets/'+path);
        }
        for(const mode of ['hd','base']) {
            const assets=mode==='hd'?{...base,...hd}:base;
            const result=await p.evaluate(async ({assets,points,web})=>{
                const {Battle,explore,drawField,WAVES}=window.frameTools;
                const images={};
                async function decode(url){
                    const img=new Image();img.src=url;await img.decode();return img;
                }
                await Promise.all(Object.entries(assets).map(async ([k,v])=>images[k]=await decode(v)));
                const probe=document.createElement('canvas');
                function check(img){
                    const s=img.width/4;
                    if(s*7!==img.height)throw Error('图集比例错误');
                    probe.width=probe.height=s;
                    const g=probe.getContext('2d',{willReadFrequently:true});
                    const counts=[];
                    for(let i=0;i<28;i++){
                        g.clearRect(0,0,s,s);
                        g.drawImage(img,(i%4)*s,Math.floor(i/4)*s,s,s,0,0,s,s);
                        const px=g.getImageData(0,0,s,s).data;
                        let n=0;
                        for(let j=0;j<s*s;j++)if(px[4*j+3]>=96){
                            if(j%s===0 || j%s===s-1 || j<s || j>=s*(s-1))throw Error('贴边 '+s+' '+i);
                            n++;
                        }
                        if(n<s*s*.12)throw Error('空帧 '+i);
                        counts.push(n);
                    }
                    return counts;
                }
                const counts=check(images.region_forms);
                if(web)check(await decode(web));
                const canvas=document.createElement('canvas');
                canvas.width=390;canvas.height=844;
                // 连续读回 PNG 时始终走软件画布，避免浏览器在中途切换栅格化后端。
                const g=canvas.getContext('2d',{willReadFrequently:true});
                const draw=g.drawImage.bind(g);
                const frames=[],cells=[];
                g.drawImage=(image,...args)=>{
                    if(image===images.region_forms)cells.push([args[1]/args[3]+1,args[0]/args[2]]);
                    draw(image,...args);
                };
                const states=[
                    ['01a',1,111,335,100],['01b',1,133,379,100],
                    ['02a',2,93,365,61],['02b',2,107,378,72],
                    ['03a',3,78,339,100],['03b',3,59,320,100],
                    ['04a',4,243,441,100],['04b',4,284,457,100],
                    ['05a',5,60,349,100],['05b',5,84,390,100],['05c',5,91,396,100],
                    ['06a',6,94,349,64],['06b',6,115,366,46],
                ];
                for(const [id,n,x,y,hp] of states){
                    const b=new Battle();
                    const p=points[n-1];
                    b.world.seed=93;
                    b.player={...p};explore(b.world,b.player);
                    const e={x:p.x+x-195,y:p.y+y-422,id:1,hp,max:100,kind:WAVES.regions[n].kind,variant:n,cooldown:0,flash:0};
                    Object.assign(b,{job:'御剑使',started:true,level:23,shield:0,attack:3000,timer:2304,wave:8,enemies:[e]});
                    Object.assign(b.waves,{wave:8,phase:'fight',batch:9,left:24000,serial:1});
                    const shot=(x,y,radius,total,left)=>({x,y,radius,total,left,type:'shot'});
                    if(id==='02b')e.restored=true;
                    if(id==='03a')e.warning=shot(p.x-37,p.y-18,66,1300,585);
                    if(id==='03b')e.strike=shot(p.x-101,p.y-17,66,1300,168);
                    if(id==='04a')e.warning=shot(e.x,e.y,63,900,468);
                    if(id==='04b')e.strike=shot(e.x,e.y,63,900,168);
                    if(n===5){
                        e.followUp=id!=='05c';
                        if(id!=='05b'){
                            const x=p.x-(e.followUp?5:11), y=p.y+(e.followUp?-5:30);
                            e.warning={x,y,fromX:e.x,fromY:e.y,radius:42,type:'dash',total:800,left:e.followUp?504:424,heading:Math.atan2(y-e.y,x-e.x)};
                        }
                    }
                    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,390,844);g.translate(0,77);
                    drawField(g,b,images,id==='01a'?1700:id==='01b'?1860:2304);
                    frames.push([id,canvas.toDataURL().split(',')[1]]);
                }
                return {frames,cells,counts};
            },{assets,points,web:sys==='wx'&&mode==='hd'?src('client/assets/region_forms.webp'):null});
            assert.deepEqual(result.cells.map(x=>x[0]),[1,1,2,2,3,3,4,4,5,5,5,6,7]);
            assert.deepEqual(result.cells.slice(0,2),[[1,1],[1,0]]);
            for(const i of [4,6,8,10])assert.equal(result.cells[i][1],2);
            for(const [id,png] of result.frames)writeFileSync(output+'/'+sys+'-'+mode+'-'+id+'.png',Buffer.from(png,'base64'));
            console.log(sys,mode,'28 poses, 13 frames',result.cells.map(t=>t.join('.')).join(' '));
        }
    }
    for(const f of readdirSync(output).filter(f=>f.startsWith('wx-')&&f.endsWith('.png')))
        assert.ok(readFileSync(output+'/'+f).equals(readFileSync(output+'/'+f.replace('wx-','tt-'))),f);
    assert.deepEqual(errors,[]);
    console.log('JV05 26 paired frames identical');
} finally { await browser.close(); }
