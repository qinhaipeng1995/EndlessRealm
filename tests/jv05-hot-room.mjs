import {createParty,addMember} from '../shared/party.ts';
import {frontKey} from '../shared/fronts.ts';
import {WAVES} from '../configs/waves.ts';
import {ELITES} from '../configs/elites.ts';
import {explore,regionAt} from '../shared/world.ts';
import {viewpoint} from './region-point.mjs';
import {startPartyServer} from '../server/party.mjs';
import {splitTraveler} from '../server/traveler.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {createGear} from '../shared/equipment.ts';
import {RULES} from '../configs/battle.ts';

const out=process.env.JV05_ROOM || 'build/jv05-room';
mkdirSync(out,{recursive:true});
const db=mkdtempSync(out+'/room-')+'/party.sqlite';
const initial=await startPartyServer({db});await initial.close();
const sql=new DatabaseSync(db);
const jobs=['御剑使','元素术士','血怒战士','星界召唤师'];
function setup(region,count,platform){
    const party=createParty(93);
    const players=jobs.map((job,index)=>{
        const seat=index+1;
        const base=index%2?'法师':'剑士';
        const b=addMember(party,seat,base);
        b.started=true;
        b.level=RULES.awakenAt;
        b.promote(job);
        assert.equal(b.job,job);
        
        const items=createGear(true,true);
        items.items=Array.from({length:8},(_,slot)=>({...items.items[0],id:slot+1,slot,
            set:index%3,quality:2+(index+slot)%4,plus:slot?0:[5,8,10,12][index]}));
        items.next=9; items.worn=items.items.map(v=>v.id); items.revision++;
        b.inventory=items;b.ranks=[3,3,5];
        b.hp=b.maxHealth;b.shield=0;b.timer=13200;b.awakened=6500;
        return {platform,seat,account:String(750000+seat+region*100+count*10),room:String(500000+region*1000+count),job:base};
    });
    const b=party.members[1], p=viewpoint(b.world,region),front=frontKey(p);
    assert.equal(regionAt(b.world,p).index,region);
    const place=platform+':'+players[0].room;
    for(const pl of players){
        const hero=party.members[pl.seat];
        const [x,y]=[[0,0],[-55,40],[58,12],[2,-72]][pl.seat-1];
        hero.player={x:p.x+x,y:p.y+y};
        explore(hero.world,hero.player);
        const parts=splitTraveler(hero),person=platform+':'+pl.account+':'+pl.job;
        sql.prepare('INSERT INTO travelers VALUES(?,?,?)').run(person,place,JSON.stringify(parts.hero));
        sql.prepare('INSERT INTO visits VALUES(?,?,?,?)').run(person,place,JSON.stringify(parts.visit),0);
    }
    const waves={...b.waves,zone:0,wave:28,phase:'fight',batch:99,left:29000,serial:count};
    const enemies=Array.from({length:count},(_,i)=>{
        const a=i*2.39996323;
        const r=32+Math.sqrt(i)*19;
        const x=p.x+Math.cos(a)*r*1.39, y=p.y+Math.sin(a)*r*1.57;
        const variant=i<12||i%2===0?region:0;
        return {id:i+1,x,y,home:{x,y},kind:variant?WAVES.regions[region].kind:['jelly','guard','shell','sprinter'][Math.floor(i/2)%4],
            ...(variant?{variant}:{}),hp:i%3===0?4900:9700,max:10000,age:6000,bornWave:28,
            flash:0,depth:region,cooldown:i<8?0:500+i%10*380,arrival:0,elite:false,boss:false};
    });
    sql.prepare('INSERT INTO arenas VALUES(?,?)').run(place,JSON.stringify({
        seed:93,tick:0,wave:28,enemies,front,waves,explored:b.world.explored
    }));
    return players;
}
const cases=[];
for(const n of [WAVES.waveLimit,WAVES.activeLimit])for(const k of [4,5])
    cases.push({k,n,team:setup(k,n,n===WAVES.waveLimit?'wx':'tt')});
sql.close();
const server=await startPartyServer({db});
const reports=[];
try{
    for(const {team,k,n} of cases){
        const post=async (m,op,data={})=>{
            const r=await fetch(server.url+'/party',{method:'POST',headers:{'content-type':'application/json'},
                body:JSON.stringify({...m,op,eliteVersion:ELITES.version,pools:1,groundVersion:3,...data})});
            const reply=await r.json();assert.equal(r.status,200,JSON.stringify(reply).slice(0,120));
            return reply;
        };
        await Promise.all(team.map(async m=>m.ticket=(await post(m,'join')).ticket));
        const packets=[],ticks=new Set(),rounds=[];
        let marks=0,same=0;
        for(let i=0;i<32;i++){
            const t=performance.now();
            const batch=await Promise.all(team.map((pl,j)=>post(pl,'move',{seq:i,compact:true,x:Math.cos(i*.17+j*.16)*.7,y:Math.sin(i*.17+j*.16)*.7})));
            rounds.push(performance.now()-t);
            for(const s of batch){
                assert.equal(s.peers.length,3);
                assert.equal(s.error,'');
                if(!i)assert.equal(regionAt(s.battle.world,s.battle.player).index,k);
                assert.equal(s.battle.front,batch[0].battle.front,'crossed front '+k);
                assert(s.battle.enemies.some(e=>e.variant===k),'missing region '+k);
                marks+=s.battle.enemies.filter(e=>e.warning||e.swing).length;
            }
            if(batch.every(s=>s.tick===batch[0].tick)){
                const key=s=>s.battle.enemies.map(e=>[e.id,e.hp,e.x,e.y,e.warning?.left]);
                for(const s of batch.slice(1))assert.deepEqual(key(s),key(batch[0]));
                same++;
            }
            ticks.add(batch[0].tick);
            packets.push(batch.map((s,i)=>({...s,ticket:'local-'+i})));
            await sleep(Math.max(0,55-(performance.now()-t)));
        }
        await Promise.all(team.map(m=>post(m,'leave')));
        const counts=packets.map(a=>a[0].battle.enemies.length);
        assert(ticks.size>2);assert(counts[0]>=n-3);
        const report={region:k,n,counts,ticks:ticks.size,same,marks,platform:team[0].platform,rounds};
        reports.push(report);
        writeFileSync(out+'/'+n+'-'+k+'.json',JSON.stringify(packets));
        console.log(k,n,counts,ticks.size,same,marks);
    }
    writeFileSync(out+'/rooms.json',JSON.stringify(reports,null,2));
}finally{await server.close()}
