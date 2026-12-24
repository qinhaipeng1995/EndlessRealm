import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
mkdirSync('build/jv03',{recursive:true});
const js=(await build({stdin:{contents:`
    export * from './client/casters.ts';
    export {drawStarShot} from './client/mini/starArt.ts';
    export {drawPeerWear,drawDressed} from './client/mini/wear.ts';
    export {drawPeers} from './client/mini/peers.ts';
    export {Battle} from './shared/battle.ts';`,resolveDir:'.'},write:false,bundle:true,globalName:'art'})).outputFiles[0].text;
const browser=await chromium.launch({channel:'msedge'});
try{
    const page=await browser.newPage();
    const urls=['casters','casters_base'].map(n=>'data:image/webp;base64,'+readFileSync('client/assets/'+n+'.webp').toString('base64'));
    await page.addScriptTag({content:js});
    const result=await page.evaluate(async urls=>{
        const jobs=['法师','元素术士','星界召唤师'];
        const images=await Promise.all(urls.map(async url=>{const img=new Image();img.src=url;await img.decode();return img}));
        const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#dce9cf';g.fillRect(0,0,w,h);return g};
        const grid=sheet(1680,720),motion=sheet(1440,720),wear=sheet(1200,720),fx=sheet(1440,810),party=sheet(1170,420);
        const encode=g=>g.canvas.toDataURL().split(',')[1];
        let checked=0;
        for(const [r,job] of jobs.entries()){
            const b=new art.Battle('法师',782);
            b.job=job;b.level=24;b.started=true;b.player.x=0;b.player.y=0;b.facing=1;
            const shot=(reverse=false)=>({kind:'star',time:54,x:0,y:0,path:[{x:reverse?-116:122,y:-62}],castFacing:1,angle:0,amount:50,rank:1});
            const render=(g,x,y,w,img,col,t=-1,sets=null,frame=-1)=>{
                g.save();g.translate(x,y);g.scale(w/444,w/444);
                const a=art.drawCaster(g,img,job,!!sets,t,col<3?{...shot(col===1),time:col===2?180:36}:undefined,false,col===3?34:999,1,0,frame);
                if(!a||a.length!==20 || !a.every(Number.isFinite)) throw Error('anchors '+job);
                if(sets)art.drawPeerWear(g,{sets,qualities:sets.map(()=>4),glow:4},a,true);
                if(col<2){
                    const p=art.casterTip(job,shot(col===1),1,0);
                    if(Math.abs(p.x-(a[2]-222)*106/444)>.001||Math.abs(p.y-(a[3]-404)*106/444-28)>.001)throw Error('tip');
                }
                g.restore();checked++;
            };
            [7,4,5,6,0,1,3].forEach((c,i)=>render(grid,240*i,r*240,240,images[0],c,c<3?142:-1,null,c));
            for (let k=0;k<12;k++)for(let q=0;q<2;q++)render(motion,k*120,240*r+120*q,120,images[q],q?0:2,(k+.1)*86/3);
            for(let i=0;i<5;i++) render(wear,i*240,r*240,240,images[0],i,164,Array(8).fill(i%3),i<4?i:7);
            for(const [col,x] of [0,480,960].entries()){
                const f=shot(col===1);
                fx.save();fx.translate(x+240,r*270+207);fx.scale(1.59,1.59);
                fx.save();
                if(col!==2)art.drawStarShot(fx,b,f,54/480,false,undefined,true);
                fx.restore();
                render(fx,-53,-68.46,106,images[0],col,141);
                fx.restore();
            }
            for(const [i,img] of images.entries()){
                party.save();party.translate(r*390+195,122+i*210);
                const peer={player:{x:0,y:0},seat:r+1,hp:100,maxHealth:100,job,facing:1,swing:shot(true),moving:true,walk:{weight:1,phase:160,lag:0}};
                art.drawPeers(party,b,[peer],{mage:img});
                party.restore();
            }
        }
        return {checked,grid:encode(grid),motion:encode(motion),wear:encode(wear),fx:encode(fx),party:encode(party)};
    },urls);
    assert.equal(result.checked,117);
    for (const [k,v] of Object.entries(result))if(k!=='checked')writeFileSync('build/jv03/'+k+'.png',Buffer.from(v,'base64'));
    console.log('JV03',result.checked,'draws and 6 peers passed');
}finally{await browser.close()}
