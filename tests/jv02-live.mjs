import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import { chromium } from 'playwright-core';
import { splitTraveler } from '../server/traveler.mjs';
const area=process.argv.includes('--public')?'download-public/':'';
const { startPartyServer }=await import('../'+area+'server/party.mjs');
import {createParty,addMember} from '../shared/party.ts';
import {createGear} from '../shared/equipment.ts';
import {WAVES} from '../configs/waves.ts';
import {ELITES} from '../configs/elites.ts';

const seats=[1,2,3,4], room='628408';
const root='build/jv02-low/';
fs.mkdirSync(root,{recursive:true});
function fixture(count){
 const party=createParty(782);
 for(const id of seats){
   const b=addMember(party,id,'剑士');
   b.job=id%2?'剑士':'血怒战士';
   b.level=26;b.ranks=[5,5,5];b.extras=[5,0,0,0,3];b.shield=0;
   b.started=true;b.points=0;b.inventory=createGear(true,true);
   const p=b.inventory.items[0];p.set=id%3;p.quality=3;
   for(const slot of [1,2,3,4,5,6,7]){
     const it={...p,slot,id:b.inventory.next++,quality:3,level:18,plus:0,set:slot%3};
     b.inventory.items.push(it);b.inventory.worn[slot]=it.id;
   }
   b.hp=b.maxHealth;
   const [dx,dy]=[[0,0],[62,10],[-50,36],[24,64]][id-1];
   b.player={x:195+dx,y:345+dy};
 }
 const b=party.members[1];
 b.enemies.length=0;b.waves.serial=500;
 for(let j=0;j<count;j++){
   const r=j<5?103:138+(j%5)*47, a=j*2.39996;
   const x=195+Math.cos(a)*r,y=345+Math.sin(a)*r;
   const kind=['jelly','sprinter','shell','ram','jelly','jelly'][j%6];
   b.enemies.push({id:j+20,x,y,home:{x,y},bornWave:1,native:true,age:5100,arrival:0,kind,boss:false,elite:false,
     hp:3000,max:3000,flash:0,cooldown:20*(j%8),depth:0});
 }
 return party;
}
const database=root+'live-'+Date.now()+'.sqlite';
const setup=await startPartyServer({db:database});await setup.close();
const sql=new DatabaseSync(database);
const party=fixture(56), b=party.members[1];
for(const sys of ['wx','tt']){
 const key=sys+':'+room;
 sql.prepare('INSERT INTO arenas VALUES(?,?)').run(key,JSON.stringify({seed:party.seed,tick:0,front:b.front,resting:{},wave:b.wave,waves:b.waves,enemies:b.enemies,explored:b.world.explored,ground:b.world.ground}));
 for(const s of seats){
   const {hero,visit}=splitTraveler(party.members[s]),person=sys+':77111'+s+':剑士';
   sql.prepare('INSERT INTO travelers VALUES(?,?,?)').run(person,key,JSON.stringify(hero));
   sql.prepare('INSERT INTO visits VALUES(?,?,?,?)').run(person,key,JSON.stringify(visit),0);
 }
}
sql.close();
const host=await startPartyServer({db:database});
let browser;
function mount({sys,s,room,value}) {
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),ev={};
 const store={['endless-realm.mini.'+sys+'.v1']:value,
    ['endless-realm.mini.'+sys+'.party.v1']:JSON.stringify({account:'77111'+s,seat:s,room})};
 const out=window.stats={sys,s,packets:0,ok:0,run:0,arc:0,skills:0,peak:0,full:0,pair:0,body:0,slots:[],errors:[],times:[],slam:0};
 const h=window[sys]={
    getSystemInfoSync:()=>({windowWidth:360,windowHeight:640,pixelRatio:2,benchmarkLevel:6}),
    createCanvas:()=>canvas,createImage:()=>new Image(),
    createOffscreenCanvas:({width,height})=>Object.assign(document.createElement('canvas'),{width,height}),
    getStorageSync:k=>store[k],setStorageSync:(k,v)=>store[k]=v,
    createInnerAudioContext:()=>({play(){},stop(){},destroy(){}}),
    getNetworkType:o=>o.success({networkType:'wifi'}),
    loadSubpackage:o=>o.success(),onMemoryWarning:()=>{},
    request(o){
        const ac=new AbortController();
        void fetch('/party',{method:'POST',headers:o.header,body:JSON.stringify(o.data),signal:ac.signal}).then(async r=>{
           const data=await r.text();
           const json=JSON.parse(data);
           if(!r.ok)out.errors.push(json.error||r.status);
           if(o.data.op==='move'&&r.ok){
              out.packets++;
              const {battle:b,peers}=json;
              out.job=b.job;
              out.peak=Math.max(out.peak,b.enemies.length);
              if(peers.length===3){
                 out.full++;out.slots=peers.map(x=>x.job);
                 const moved=o.data.x||o.data.y;
                 const arc=b.effects.some(f=>f.kind==='arc');
                 const spell=b.effects.some(f=>['moon','bolt','ring'].includes(f.kind));
                 if(moved)out.run++;
                 if(arc)out.arc++;
                 if(spell)out.skills++;
                 if(arc&&spell&&moved&&b.enemies.length>=40)out.pair++;
                 if(b.effects.some(f=>f.kind==='arc'&&f.stage===3))out.slam++;
              }
           }
           o.success({data,statusCode:r.status});
        }).catch(e=>{out.errors.push(e.message);o.fail(e)});
        return {abort(){ac.abort()}};
    }
 };
 for(const n of ['TouchStart','TouchEnd','TouchMove','TouchCancel','Hide','Show','WindowResize'])h['on'+n]=fn=>ev[n]=fn;
 const touch=(n,x,y)=>ev['Touch'+n]({changedTouches:[{identifier:1,clientX:x*360/390,clientY:y*360/390}]});
 const tap=(x,y)=>{touch('Start',x,y);touch('End',x,y)};
 const draw=ctx.drawImage;
 let sprite;
 ctx.drawImage=function(img,...args){
     if(!sprite&&img.src?.endsWith('/blade_lite.webp'))sprite=img;
     if(sprite&&img===sprite&&args[2]===160&&args[3]===120)out.body++;
     return draw.call(this,img,...args)
 };
 const fill=ctx.fillRect;
 ctx.fillRect=function(...args){
    if(args[0]===0&&args[1]===0&&args[2]===360){
        out.ok++;
        if(out.full&&window.begin)out.times.push(performance.now());
    }
    return fill.apply(this,args)
 };
 window.join=()=>{tap(195,550);tap(195,591)};
 window.go=()=>{
    window.begin=performance.now();
    touch('Start',86,580);
    function move(){
        const t=(performance.now()-window.begin)/300+s*.19,sgn=s%2?1:-1;
        touch('Move',86+sgn*58*Math.cos(t),580+sgn*43*Math.sin(t));
        requestAnimationFrame(move);
    }
    move();
 };
}
try{
 browser=await chromium.launch({channel:'msedge',headless:true,timeout:200000});
 for(const sys of ['wx','tt']){
    const page=await browser.newPage({viewport:{width:1440,height:640},hasTouch:true});
    page.setDefaultTimeout(90000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const dir=area+'build/mini/'+sys+'/';
    await page.route('**/jv02/**',route=>{
        const path=new URL(route.request().url()).pathname;
        if(path==='/jv02/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><canvas style="width:360px;height:640px"></canvas></body>'});
        if(!/^\/jv02\/(?:packs\/[a-z_]+\/)?assets\/[a-zA-Z0-9_.-]+\.webp$/.test(path))return route.abort();
        return route.fulfill({path:dir+path.slice(6),contentType:'image/webp'});
    });
    await page.goto(host.url+'/jv02/');
    await page.evaluate(()=>{document.body.innerHTML='<iframe src="/jv02/" style="border:0;width:360px;height:640px"></iframe>'.repeat(4)});
    const frames=page.mainFrame().childFrames();assert.equal(frames.length,4);
    await Promise.all(frames.map(async(f,i)=>{
        await f.waitForSelector('canvas');
        await f.evaluate(mount,{sys,s:i+1,room,value:JSON.stringify({platform:sys,version:1,battle:party.members[i+1]})});
        await f.addScriptTag({path:dir+'game.js'});
        await f.waitForFunction(()=>stats.ok>=1&&performance.getEntriesByType('resource').length>=7,null,{timeout:65000});
    }));
    await page.waitForTimeout(480);
    const all=fn=>Promise.all(frames.map(f=>f.evaluate(fn)));
    await all(()=>join());
    await page.waitForTimeout(850);
    console.log('open',await all(()=>[stats.s,stats.ok,stats.job,stats.full,stats.errors[0]]));
    await all(()=>go());
    await page.waitForTimeout(5800);
    const result=await all(()=>stats);
    const key=root+(area?'pub-':'')+'live-'+sys;
    fs.writeFileSync(key+'.json',JSON.stringify(result,null,2));
    await page.screenshot({path:key+'.png'});
    console.log(sys,JSON.stringify(result.map(({times,...row})=>({...row,frames:times.length}))),errors);
    assert.deepEqual(errors,[]);
    for(const row of result){
        assert.equal(row.job,row.s%2?'剑士':'血怒战士');
        assert.equal(row.slots.length,3);
        assert(row.run>=10&&row.peak>=45&&row.body>0&&row.pair>0&&row.slam>0);
        assert.deepEqual(row.errors,[]);
    }
    await page.close();
 }
}finally{await browser?.close();await host.close()}
