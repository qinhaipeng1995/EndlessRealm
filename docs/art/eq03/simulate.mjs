// Node 24. 项目根目录运行 node docs/art/eq03/simulate.mjs。仅读归档，结果只输出到控制台。
import assert from 'node:assert/strict';
import './model.js';
const version=process.argv[2]??'3';
assert.ok(['3','4','5','6'].includes(version));
const source=path=>import('../../../build/integration_16_0_'+version+'/'+path+'.ts');
const {GEAR}=await source('configs/equipment');
const {RULES}=await source('configs/battle');
const {WAVES}=await source('configs/waves');
const {ELITES}=await source('configs/elites');
const {planGear}=await source('shared/autoGear');
const {bagSize,createGear,rollLoot,gearStats}=await source('shared/equipment');
const { weights, fixed, total, measure } = globalThis.EQ03;
const jobs = Object.keys(GEAR.mastery);
const types = Object.keys(GEAR.armor);
const hero = '御剑使', tank = '血怒战士';
assert.deepEqual(types, ['cloth', 'leather', 'light', 'heavy']);
assert.equal(RULES.speed, 158);
function mass(p) {
    if (!p) return 0;
    return fixed[p.slot] || weights[p.slot - 1][p.armor ? types.indexOf(p.armor) : 2];
}
const combinations = Array.from({ length: 256 }, (_, i) =>
    Array.from({length: 4}, (_, j) => (i >> (j * 2)) & 3));
for (const job of jobs) for (const parts of combinations) {
    for (let step = 0; step <= 6; step++) {
        const {speed, drag} = measure(total(parts), job, step);
        assert.ok(speed >= 145.36 && speed <= 205.4);
        assert.ok(drag >= 0 && drag <= 8);
        if (step > 0)
            assert.ok(Math.abs(speed - measure(total(parts), job, step-1).speed - 7.9) < 1e-8);
        parts.forEach((kind,i) => {
            const other = parts.slice();
            other[i] = Math.min(kind+1, 3);
            assert.ok(measure(total(other),job,step).speed <= speed);
        });
    }
}
assert.deepEqual([0,1,2,3].map(t => total(Array(4).fill(t))),[18,23,28,40]);
assert.equal(mass(), 0);
assert.equal(mass({slot:2}), 8);
for (const limit of [28,30,32,33,35]) {
    const all = combinations.map(p => measure(total(p), hero, 0, limit));
    console.log({limit, slowed:all.filter(x=>x.drag).length,
        slowerThan155:all.filter(x=>x.speed < 155).length, worst:all.at(-1)});
}

// 与 EQ01 occupancy 的 96 组种子、六职业及双开设置相同。每次只有一件抵达。
// 直接问归档的分配器。对单件结果做反事实记账，不修改任何游戏函数。
function sample(limit, reserve=-1) {
    const t={ limit, reserve, bag:0, swaps:0, endSlow:0, slower:0, ever:0, fullSets:0, stoppedFill:0,
        stoppedSwap:0, saved:0, empty:0, jewelry:0, worst:0 };
    for(let n=0;n<96;n++) {
        let seed=20261223+n;
        const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
        const job=jobs[n%jobs.length], s=createGear();
        s.auto={version:2,wear:1,salvage:2};
        const worn = slot => s.items.find(p=>p.id===s.worn[slot]);
        let weight=0, slow=false;
        const penalty = w => measure(w,job,0,limit || 32).drag;
        for(let i=0;i<40;i++) {
            let p;
            while (!p) p=rollLoot(s,23,false,random);
            const drop={piece:p,id:p.id,autoVersion:2,x:0,y:0,xp:0};
            const action=planGear(s,[drop],23,job).get(p.id)?.action;
            const next=weight-mass(worn(p.slot))+mass(p);
            const diff=penalty(next)-penalty(weight);
            if (action==='fill'||action==='upgrade') {
                const held = reserve<0 ? 0 : s.worn.reduce((sum,id,slot)=>
                    id || slot===p.slot ? sum : sum+(fixed[slot]||weights[slot-1][reserve]),0);
                const old = worn(p.slot);
                const minimum = old ? mass(old) : reserve<0 ? 0 : (fixed[p.slot]||weights[p.slot-1][reserve]);
                const usesReserve = held>0 && mass(p)>minimum && penalty(next+held)>0;
                if (limit && (diff>0 || usesReserve)) {
                    t[action==='fill'?'stoppedFill':'stoppedSwap']++;
                } else {
                    t.swaps+=+(action==='upgrade');
                    t.slower+=+(diff>0);
                    s.worn[p.slot]=p.id;
                    weight=next;
                }
            } else if (action==='salvage') {
                if (!limit || diff>=0) {s.stones++;s.revision++;continue;}
                t.saved++;
            }
            s.items.push(p);
            s.revision++;
            assert.equal(s.worn.reduce((sum,id,slot)=>sum+mass(worn(slot)),0),weight);
            slow ||= penalty(weight)>0;
            t.worst=Math.max(t.worst,penalty(weight));
        }
        t.fullSets+=+s.worn.every(Boolean);
        t.empty+=s.worn.filter(x=>!x).length;
        t.jewelry+=s.worn.slice(5).filter(x=>!x).length;
        t.bag+=bagSize(s);
        t.endSlow+=+(penalty(weight)>0);
        t.ever+=+slow;
    }
    if (!limit) {
        assert.equal(t.bag,2587);
        assert.equal(t.swaps,292);
    } else assert.equal(t.slower,0);
    return t;
}
const simulations=[sample(0),...[28,30,32,33].flatMap(x=>[-1,0,2].map(r=>sample(x,r)))];
console.table(simulations);
assert.deepEqual(simulations.map(t=>t.fullSets),[95,67,85,92,76,87,93,86,93,93,87,94,94]);
assert.equal(simulations[0].slower,48);
assert.equal(simulations[8].bag,2604);
assert.equal(simulations[8].jewelry,1);
// 横扫以 90° 扇形、132 半径为准。沿横向越过侧边 1，或达到半径 133。
const distances=Array.from({length:80},(_,i)=>37+i);
console.log('sweep lateral',Math.max(...distances.map(d=>Math.min(d+1,Math.sqrt(133**2-d**2)))));

// 单独测手动穿戴重甲后的普通掉落，避免从空身出发掩盖自动分解问题。
for(const job of [hero,tank]) {
    const s=createGear();
    s.auto={version:2,wear:1,salvage:2};
    for (let slot=0;slot<8;slot++) {
        const p={slot,id:s.next++,level:23,set:0,quality:3,plus:0,fail:0,affix:GEAR.main[slot],amount:2,enchant:null};
        if(slot>=1 && slot<=4) p.armor='heavy';
        s.items.push(p);s.worn[slot]=p.id;
    }
    let faster=0, atRisk=0;
    for (let slot=1;slot<=4;slot++) for(const armor of types.slice(0,3))
        for(let set=0;set<3;set++) for(const affix of GEAR.affixes) {
            const p={slot,id:9,level:23,set,quality:0,plus:0,fail:0,affix,amount:1,enchant:null,armor};
            if (measure(40-mass(s.items[slot])+mass(p),job).speed<=measure(40,job).speed) continue;
            faster++;
            atRisk+=+(planGear(s,[{piece:p,id:9,autoVersion:2,x:0,y:0,xp:0}],23,job).get(9)?.action==='salvage');
        }
    console.log({job, faster, atRisk});
}

// 交互稿示例。七件晨风，星砂上衣换青岚。仅替换甲种，取相同等级品质与词条。
function outfit(parts,job=hero,swap=false){
    const s=createGear();
    for(let slot=0;slot<8;slot++) {
        const p={slot,id:s.next++,level:23,set:slot===2?(swap?2:1):0,quality:3,plus:0,fail:0,
            affix:slot===2?'defense':'attack',amount:2,enchant:null};
        if (slot>=1 && slot<=4) p.armor=types[parts[slot-1]];
        s.items.push(p);s.worn[slot]=p.id;
    }
    const stats=gearStats(s,job);
    const weight=s.items.reduce((sum,p)=>sum+mass(p),0);
    assert.equal(weight,total(parts));
    return {job, parts:parts.join(''), ...measure(weight,job), ...stats,
        hit100:Math.round(10000/(100+stats.defense)), hpMax:RULES.introHP+stats.hp };
}
console.table([outfit([3,2,2,2]),outfit([3,3,2,2],hero,true),
    ...[hero,tank].flatMap(job=>types.map((_,i)=>outfit([i,i,i,i],job)))]);

const round=n=>+n.toFixed(2);
const warning = [
    ['狂暴震地',RULES.slam.warning,RULES.slam.radius+WAVES.rage.radiusBonus+1],
    ['精英疾冲',ELITES.moves.rush.warning,ELITES.moves.rush.radius+1],
    ['弧光横扫',1150,117],['雷环双向',1350,61],
];
for (const [name,ms,need] of warning) {
    console.log(name, ms, need);
    console.table([0,5,8,10,15,20].map(drag=>{
        const v=RULES.speed*(100-drag)/100;
        return {drag,v,travel250:round(v*(ms-250)/1000), slack250:round(v*(ms-250)/1000-need),
            slack350:round(v*(ms-350)/1000-need), latestMs:Math.floor(ms-1000*need/v)};
    }));
}
console.log('EQ03 calculations passed');
