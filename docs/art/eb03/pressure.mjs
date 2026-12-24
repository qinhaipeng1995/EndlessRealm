// EB03 R1 数值实验。Node 24，项目根执行 node docs/art/eb03/pressure.mjs
// 仅用本机归档，测试常数只在独立进程内替换。结果输出到 stdout。
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const focused=process.argv.includes('--focused');
const root = new URL('../../../build/integration_16_0_'+(focused?'6':'5')+'/', import.meta.url);
const load = name => import(new URL(name, root));
const seeds = [0, 17, 51, 206, 2026, 4294967295];
const stress = process.argv.includes('--stress');
const added = w => stress ? .03*Math.min(10,Math.max(0,w-5)) +
    .02*Math.min(15,Math.max(0,w-15)) + .01*Math.min(20,Math.max(0,w-30))
    : .02*Math.min(10,Math.max(0,w-10)) + .015*Math.min(10,Math.max(0,w-20)) +
    .01*Math.min(15,Math.max(0,w-30));
const cap = w => w < 11 ? 5 : w < 16 ? 6 : w < 21 ? 7 : !stress || w < 31 ? 8 : 9;
const stride = w => w < 6 ? 10 : w < 11 ? 8 : w < 16 ? 6 : !stress || w < 31 ? 5 : 4;
let attack = false, shooters = false, patched = false;
globalThis.eb03 = {
    extra: (w, e) => !attack || e.boss ? 0 : added(w)*(e.elite || e.variant ? .5 : 1),
    slots: w => shooters ? cap(w) : 5,
    gap: w => shooters ? stride(w) : w < 6 ? 10 : w < 11 ? 8 : 6,
};
const hook = registerHooks({
    load(url, context, next) {
        if (url !== new URL('shared/waves.ts',root).href) return next(url,context);
        let source = readFileSync(new URL(url),'utf8');
        for (const [from,to,n] of [
            ['+ 0.11 * Math.sqrt(e.depth)', '+ 0.11 * Math.sqrt(e.depth) + globalThis.eb03.extra(e.bornWave ?? a.wave,e)',1],
            ['RANGED.limit','globalThis.eb03.slots(w)',2],
            ['w < 6 ? 10 : w < 11 ? 8 : 6','globalThis.eb03.gap(w)',1],
        ]) {
            assert.equal(source.split(from).length-1,n);
            source = source.replaceAll(from,to);
        }
        if(focused) {
            const condition='id >= (s.nextShooter ?? 0)';
            assert.equal(source.split(condition).length,2);
            source=source.replace(condition,condition+" && (w < 11 || !globalThis.eb03.focus() || kind === 'jelly' || kind === 'sprinter')");
        }
        patched = true;
        return {shortCircuit:true,format:'module-typescript',source};
    },
});
globalThis.eb03.focus=()=>shooters;
const { Battle } = await load('shared/battle.ts');
const { createWaves, stepWaves } = await load('shared/waves.ts');
const { syncStat } = await load('shared/levelSync.ts');
hook.deregister();
assert(patched);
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
        const s={attempts:0,hits:0,impact:0,healed:0,lowest:b.hp,hp:b.hp,kills:0,down:0,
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
        b.takeHit=function(d,e){
            if(d>0) s.attempts++;
            const pre=b.hp;
            hit.call(b,d,e);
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
                    if(e.ranged)s.shooters++;
                    if(e.ranged||e.kind==='spark')s.ranged++;
                }
                if(e.cast)casts.add(e.cast);
            }
            const input=mode==='orbit'?{x:Math.cos(t*.12),y:Math.sin(t*.12)}
                :mode==='step'&&t%120<5?{x:Math.floor(t/120)%2?-1:1,y:0}:{x:0,y:0};
            b.step(50,input);
            s.peak=Math.max(s.peak,b.enemies.length);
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
function cases() {
    if(process.argv.includes('--full')) return [[0,6],[0,11],[1,11],[1,16],[1,21],[1,31],[2,21],[2,31],[2,46],[2,61],[3,16],[3,21],[3,31]];
    return [[0,6],[1,16],[1,21],[2,21],[2,31],[3,21]];
}
const results=[];
for(const [profile,w] of cases()) {
    const b=setup(2026,profile,w);
    const def=syncStat(b.stats.defense+12*b.extras[2],'defense',b.level,b.syncLevel);
    if (!process.argv.includes('--csv')) console.log(b.job,w,b.maxHealth,def,b.stats.attack,b.player);
    for (const mode of ['still','step','orbit']) {
        for (const plan of stress?['old','hit','both']:['old','hit','ranged','both']) {
            attack=plan==='hit'||plan==='both'; shooters=plan==='ranged'||plan==='both';
            const samples=seeds.map(seed=>run(seed,profile,w,mode));
            const mean=key=>Math.round(samples.reduce((n,s)=>n+s[key],0)/samples.length*10)/10;
            const row={profile,w,mode,plan,max:b.maxHealth,def, ...Object.fromEntries(Object.keys(samples[0]).map(k=>[k,mean(k)])),
                deaths:samples.filter(s=>s.down).length,clean:samples.filter(s=>s.hits===0).length};
            results.push(row);
            if(process.argv.includes('--csv')){
                if(results.length===1) console.log(Object.keys(row).join(','));
                console.log(Object.values(row).join(','));
            }
            if(process.argv.includes('--raw')) console.log(JSON.stringify({profile,w,mode,plan,samples}));
        }
    }
}
if(!process.argv.includes('--csv')) console.table(results.map(({down,seconds,first,peak,...rest})=>rest));
