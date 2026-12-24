// 在独立副本使用一次性四席房间，固定服务器时钟，实际通过 /party 发包。
import {test} from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {startPartyServer} from '../server/party.mjs';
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
test('两剑士两血怒，四席独立输入，同场接收移动攻击和技能快照',async t=>{
 t.mock.timers.enable({apis:['setInterval']});
 let now=12000;
 const db=root+'replay-'+Date.now()+'.sqlite';
 const sql=new DatabaseSync(db);
 sql.exec('CREATE TABLE rooms(scope TEXT PRIMARY KEY,snapshot TEXT NOT NULL)');
 const sessions=[['light','wx',8],['dense','wx',Math.min(56,WAVES.activeLimit)],['rage','tt',Math.min(56,WAVES.activeLimit)]];
 for(let i=0;i<sessions.length;i++)sql.prepare('INSERT INTO rooms VALUES(?,?)').run(sessions[i][1]+':'+(Number(room)+i),JSON.stringify(fixture(sessions[i][2])));
 sql.close();
 const host=await startPartyServer({now:()=>now,db});
 try{
 for(const [index,[name,platform,count]] of sessions.entries()){
   const last=[],tickets=[],results=[],stats=seats.map(()=>({moves:0,attacks:0,slam:0,skills:new Set()}));
   async function send(seat,msg){
     const r=await fetch(host.url+'/party',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({platform,seat,room:String(Number(room)+index),groundVersion:3,eliteVersion:ELITES.version,pools:1,ticket:tickets[seat],...msg})});
     const s=await r.json();assert.equal(r.status,200,s.error);tickets[seat]=s.ticket;return s;
   }
   await Promise.all(seats.map(i=>send(i,{op:'join',job:'剑士'})));
   let all=0,warn=0,peak=0,maximum=0,minimum=Infinity;
   for(let seq=0;seq<140;seq++){
     const frames=await Promise.all(seats.map(seat=>{
       const sign=(seat===2||seat===4?-1:1),a=seq/6+seat*.19;
       return send(seat,{op:'move',seq,x:sign*Math.cos(a),y:.68*sign*Math.sin(a),compact:true});
     }));
     const self=frames[name==='rage'?1:0];
     assert.equal(self.peers.length,3);
     assert(frames.every(s=>s.tick===self.tick));
     const b=self.battle;
     maximum=Math.max(maximum,b.enemies.length);minimum=Math.min(minimum,b.enemies.length);
     if(b.enemies.some(e=>e.warning||e.strike))warn++;
     peak=Math.max(peak,b.effects.length);
     if(frames.every(s=>s.battle.effects.some(f=>f.kind==='arc')&&s.battle.effects.some(f=>['moon','bolt','flame','fire'].includes(f.kind))))all++;
     for(const [i,s] of frames.entries()){
       const st=stats[i];
       const pos=s.battle.player;
       if(last[i]&&Math.hypot(pos.x-last[i].x,pos.y-last[i].y)>.1)st.moves++;
       last[i]=pos;
       for(const f of s.battle.effects){
         if(f.kind==='arc'){st.attacks++;if(f.stage===3)st.slam++}
         else if(!['hit','burst','hurt'].includes(f.kind))st.skills.add(f.kind);
       }
     }
     const {ticket,...snap}=self;
     results.push(snap);
     now+=50;t.mock.timers.tick(50);
   }
   for(const s of stats)s.skills=[...s.skills];
   console.log(name,{count,maximum,minimum,warn,peak,all},JSON.stringify(stats),results.at(-1).battle.player,results.at(-1).battle.hp);
   fs.writeFileSync(root+name+'.json',JSON.stringify(results));
   await Promise.all(seats.map(i=>send(i,{op:'leave'})));
   assert(stats.every(s=>s.moves>95&&s.attacks&&s.skills.includes('moon')&&s.skills.includes('bolt')));
   assert(all>0);
   assert(results.some(s=>s.peers.some(p=>p.heavyReady)));
 }
 }finally{await host.close()}
});
