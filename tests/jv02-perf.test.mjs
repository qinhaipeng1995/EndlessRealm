import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beginPlates, linkedStride, gait, plateShift} from '../client/motion.ts';
import {contactCues} from '../client/contact.ts';
import {drawImpact} from '../client/mini/impact.ts';
import {drawPeers} from '../client/mini/peers.ts';
import {drawVanguard} from '../client/vanguard.ts';
import {Battle} from '../shared/battle.ts';

function mock(){
 const calls={text:[],cells:[],rot:[],fills:[],shine:0};
 const g=new Proxy({
    drawImage(img,x,y,w,h){if(w===320&&h===240)calls.cells.push(x/320+y/60)},
    fillText(s,x,y){calls.text.push([s,x,y])},
    fillRect(...args){calls.fills.push(args)},
    rotate(a){calls.rot.push(a)},
    measureText(s){return {width:s.length*7}},
    createRadialGradient(){calls.shine++;return {addColorStop(){}}}
 },{get:(o,k)=>o[k]??(()=>{})});
 return {g,calls};
}
test('JV02 在线本人与队友使用相同位移时钟，50ms 快照之间仍推进，传送和倒地复位',()=>{
 for(const job of ['剑士','血怒战士']){
    const b=new Battle();b.job=job;b.timer=900;
    linkedStride(b,0);
    const first=gait(b);assert.equal(first.phase,0);
    b.player.x+=3;linkedStride(b,18);const phase=gait(b).phase;
    assert(phase>0);assert.equal(gait(b).phase,phase);
    b.player.x+=3;linkedStride(b,36);assert(gait(b).phase>phase);
    assert.equal(b.timer,900);
    b.player.x+=67;linkedStride(b,52);assert.equal(gait(b).phase,0);
    b.player.y+=2;linkedStride(b,68);assert(gait(b).weight>0);
    b.hp=0;linkedStride(b,86);assert.equal(gait(b).weight,0);
 }
});
test('JV02 联机不影响单人动作与法系动作',()=>{
 const b=new Battle('法师');b.timer=500;
 gait(b);b.player.x+=4;linkedStride(b,780);assert.equal(gait(b).phase,0);
 b.timer+=40;assert(gait(b).phase>0);
});
test('JV02 血怒队友只依据已确认蓄力举剑，旧快照和普通挥击兼容，落地不再叠加倾角',()=>{
 const b=new Battle(),atlas={vanguard:{width:1280,height:1776}};
 const p={player:{x:b.player.x+90,y:b.player.y},seat:2,hp:100,maxHealth:100,job:'血怒战士',ready:true,facing:1,moving:true};
 for(const [patch,cell] of [[{},16],[{heavyReady:true},9],[{ready:false,heavyReady:true,swing:{kind:'arc',stage:3,time:50,angle:0}},10]]){
   const {g,calls}=mock();drawPeers(g,b,[{...p,...patch}],atlas,true);
   assert.deepEqual(calls.cells,[cell]);assert(calls.rot.every(r=>r===0));
 }
});
test('JV02 邻近队友名牌不穿过本人头肩，远处保持不变',()=>{
 for(const dy of [-35,0,12,36,52,78,115]) for(const base of [-67,-51]){
   const center=dy+base+plateShift(20,dy,base,base===-51);
   assert(center<=-83||center>=20);
   assert.equal(plateShift(112,dy,base,true),0);
 }
});
test('JV02 三人贴身交错时名牌分别避开头肩、彼此与本人',()=>{
 for(const wide of [false,true]){
    const b={player:{x:0,y:0}};
    const peers=[-30,-12,1].map((y,x)=>({player:{x,y}}));
    const ys=[];
    beginPlates();
    for(const {player:{x,y}} of peers){
       const base=wide?-51:-67;
       const top=y+base+plateShift(x,y,base,wide,b,peers);
       assert(top<=-83);assert(ys.every(v=>Math.abs(top-v)>=25));
       ys.push(top);
    }
 }
});
test('JV02 47 个流血目标控制数字牌数量，保留层数和攻击预警，不改状态',()=>{
 const enemies=Array.from({length:47},(_,i)=>({x:40+(i%8)*42,y:231+Math.floor(i/8)*48,hp:1,kind:'jelly',wounds:[{ticks:2,left:200}]}));
 enemies[2].warning={type:'dash'};
 const b={player:{x:195,y:345},enemies},prior=JSON.stringify(b);
 const {g,calls}=mock();beginPlates();contactCues(g,b,[b,b,b]);
 assert(calls.text.length>0&&calls.text.length<=5);
 for(const [,x,y] of calls.text)assert(Math.abs(x-195)>45||y<275||y>369);
 assert(calls.fills.length>25);assert.equal(JSON.stringify(b),prior);
 const small=mock();contactCues(small.g,{...b,enemies:enemies.slice(0,4)});
 assert.equal(small.calls.text.length,4);assert(small.calls.text.some(([s])=>s.includes('秒')));
});
test('JV02 密集近战不在面部画火花和伤害字，远处与非密集时保留',()=>{
 const f={kind:'hit',x:195,y:346,angle:0,time:24,amount:86};
 const viewer={x:195,y:345};
 for(const [q,n] of [[viewer,0],[undefined,1],[{x:90,y:345},1]]){
   const {g,calls}=mock();drawImpact(g,f,true,15,true,0,q);
   assert.equal(calls.text.length,n);
 }
});
test('JV02 精简投影保留脚底和装备锚点，不再逐只创建径向渐变',()=>{
 const sheet={width:1280,height:1776};
 const a=mock(),b=mock();
 const f=g=>drawVanguard(g,sheet,'血怒战士',false,-1,{time:50,stage:3},false,false,false,1,g===b.g);
 assert.deepEqual(f(a.g),f(b.g));assert.equal(a.calls.shine,2);assert.equal(b.calls.shine,0);
});
test('JV02 纵向交错越过脚底时，编号不从脚下跳到另一人头顶',()=>{
 const shifts=[];
 const self={player:{x:0,y:0}};
 for(const y of [83,86,88,92,108]){
   beginPlates();
   const a={player:{x:0,y}},b={player:{x:-9,y:58}};
   shifts.push(plateShift(0,y,-67,false,self,[a,b]));
 }
 assert(shifts.every(d=>d===110));
});
