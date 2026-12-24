// 使用实际战斗和已穿戴装备，输出分职业样本，序号按新波重置。
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { createWaves, stepWaves } from '../shared/waves.ts';
const seeds=[0,17,51,206,2026,4294967295];
const builds = [
    ['剑士','light',12,0,0,[2,2,2,1,1,1,0,0,2]],
    ['御剑使','light',24,1,2,[4,4,4,3,2,2,0,1,3]],
    ['血怒战士','heavy',36,2,5,[5,5,5,4,4,4,1,3,4]],
    ['元素术士','cloth',24,1,2,[4,4,4,3,2,2,0,1,3]],
];
function setup(seed,profile,w) {
    const [job,armor,level,quality,plus,ranks] = builds[profile];
    const b = new Battle('剑士',seed);
    b.job=job;
    b.level=level;
    b.points=level-1;
    ranks.forEach((n,i)=>{ for (let j=0;j<n;j++) b.learn(i); });
    assert.equal(b.points,0);
    for(let slot=0;slot<8;slot++){
        const id=b.inventory.next++;
        b.inventory.worn[slot]=id;
        b.inventory.items.push({id,slot,set:slot%3,quality,level,plus,fail:0,
            armor:slot>0&&slot<5?armor:undefined,
            affix:['attack','defense','hp'][slot%3],amount:1,enchant:null});
    }
    b.inventory.revision++;
    b.inventory.auto={version:1,wear:0,salvage:0};
    b.hp=b.maxHealth;
    b.started=true;
    b.enemies=[];
    b.wave=w;
    b.waves=createWaves();
    stepWaves(b,0);
    return b;
}
function run(seed,profile,w,mode) {
    let state=seed;
    const random=Math.random;
    Math.random=()=> (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
    try {
        const b=setup(seed,profile,w);
        const s={poisoners:0,throws:0,stacks:0,attempts:0,hits:0,impact:0,healed:0,lowest:b.hp,hp:b.hp,kills:0,down:0,
            rangedHits:0,shooters:0,ranged:0,casts:0,peak:0,first:30,seconds:0,skillHeal:0,pickHeal:0};
        for(const [fn,key] of [['act','skillHeal'],['settle','pickHeal']]) {
            const original=b[fn];
            b[fn]=function(...params){
                const before=b.hp;
                original.apply(b,params);
                s[key]+=b.hp-before;
            };
        }
        const seen=new Set(), casts=new Set();
        const hit=b.takeHit;
        b.takeHit=function(d,e,ms){
            if(d>0) s.attempts++;
            const pre=b.hp;
            hit.call(b,d,e,ms);
            if(pre>b.hp){
                s.impact+=pre-b.hp;
                s.lowest=Math.min(s.lowest,b.hp);
                if(!s.hits) s.first=b.timer/1000;
                s.hits++;
                if(e?.ranged||e?.kind==='spark')s.rangedHits++;
            }
        };
        for(let t=0;t<600 && b.hp;t++){
            for(const e of b.enemies) {
                if(!seen.has(e.id)){
                    seen.add(e.id);
                    if(e.ranged)s.shooters++;if(e.toxic)s.poisoners++;
                    if(e.ranged||e.kind==='spark')s.ranged++;
                }
                if(e.cast)casts.add(e.cast);
            }
            const input=mode==='orbit'?{x:Math.cos(t*.12),y:Math.sin(t*.12)}
                :mode==='step'&&t%120<5?{x:Math.floor(t/120)%2?-1:1,y:0}:{x:0,y:0};
            b.step(50,input);
            s.throws=Math.max(s.throws,b.waves.bottleId??0);s.stacks=Math.max(s.stacks,b.toxin?.stacks??0);s.peak=Math.max(s.peak,b.enemies.length);
        }
        assert.equal(b.wave,w);
        assert.equal(b.maxHealth,s.hp);
        s.casts=casts.size;
        s.kills=b.kills;
        s.down=Number(!b.hp);
        s.healed=s.impact-s.hp+b.hp;
        assert.equal(s.healed,s.pickHeal+s.skillHeal);
        s.seconds=b.timer/1000;
        s.hp=b.hp;
        return s;
    } finally {Math.random=random;}
}

for(const [profile,wave] of [[0,6],[0,11],[1,16],[1,21],[2,21],[2,31],[2,61],[3,21],[3,31]])for(const mode of ['still','step','orbit']){
    const samples=seeds.map(seed=>run(seed,profile,wave,mode));
    const row={job:builds[profile][0],wave,mode};
    for(const k of ['hp','impact','healed','shooters','poisoners','throws','stacks','down']){
        const sum=samples.reduce((a,s)=>a+s[k],0);
        row[k]=k==='down'?sum:Math.round(sum*10/samples.length)/10;
    }
    console.log(JSON.stringify(row));
}
