import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { dropTime, spawnDrops, spawnFirstSword, tickDrops } from '../shared/drops.ts';
import { BattleSpeed } from '../client/battleSpeed.ts';
import { drawSpeedBook } from '../client/speedBook.ts';
import { speedHit, speedChoice } from '../client/mini/speed.ts';
import { feedbackAge } from '../client/hurtCamera.ts';
import { MINI } from '../configs/mini.ts';

const local = () => Object.assign(new Battle('剑士', 51),{started:true});
const step = MINI.frameMs;
test('SP01 R2 书页选档覆盖插画、数字与时间，关闭和空隙取消', () => {
    for(const y of [126,155,193,209,234,248]){
        for(const x of [40,90,144])assert.equal(speedChoice(x,y),1);
        for(const x of [150,195,248])assert.equal(speedChoice(x,y),2);
        for(const x of [254,304,352])assert.equal(speedChoice(x,y),3);
        for(const x of [35,147,251,358])assert.equal(speedChoice(x,y),undefined);
    }
    for(const [x,y] of [[337,100],[297,32],[90,124],[160,250],[92,375]])assert.equal(speedChoice(x,y),undefined);
});
test('SP01 R2 可选图集加载失败时仍能辨认三档、用时与怪物同步加速提示', () => {
    for (const atlas of [undefined,{width:672,height:384}]) {
        const labels=[], slices=[];
        const g=new Proxy({
            createLinearGradient(){return {addColorStop(){}}},
            fillText(text){labels.push(text)},
            drawImage(...args){slices.push(args)}
        },{get:(target,key)=>target[key]??(()=>{})});
        drawSpeedBook(g,atlas);
        for(const text of ['战斗倍速','1×','2×','3×','约 30 秒','约 15 秒','约 10 秒'])assert(labels.includes(text));
        assert(labels.some(s=>s.includes('怪物也会加速')));
        assert.equal(slices.length,atlas?6:0);
        for(const [img,x,y,w,h] of slices)assert(x>=0 && y>=0 && x+w<=img.width && y+h<=img.height);
    }
});
test('SP01 3× 下地面装备保留 90 秒前台时间，首剑不消失', () => {
    const b = local(), clock = new BattleSpeed();
    spawnFirstSword(b.drops,b.inventory,425,270);
    spawnDrops(b.drops,b.inventory,3,true,430,270,0,()=>.5);
    const ground = () => Object.values(b.drops.cells).flatMap(Object.values);
    const normal = ground().find(it=>it.piece.id!==1);
    assert.equal(dropTime(b.drops,normal),90000);
    clock.select(b,3);
    const run = n=>{
        for(let i=0;i<n;i++)clock.run(b,step,(ms,lootMs)=>{
            tickDrops(b.drops,b.inventory,b.player,ms,b.level,b.job,lootMs);
        });
    };
    run(1800);
    assert.ok(Math.abs(dropTime(b.drops,normal)-60000)<1e-5);
    run(3599);
    assert.equal(ground().length,2);
    run(2);
    assert.deepEqual(ground().map(it=>it.piece.id),[1]);
});
test('SP01 切档、低帧与暂停不提前回收，实战传递独立拾取时间', () => {
    const b = local(), clock = new BattleSpeed();
    spawnFirstSword(b.drops,b.inventory,425,270);
    spawnDrops(b.drops,b.inventory,3,true,430,270,0,()=>.5);
    assert.equal(Object.values(b.drops.cells).flatMap(Object.values).filter(it=>it.expiresAt).length,1);
    const advance = (ms,lootMs)=>b.step(ms,{x:0,y:0},lootMs);
    for (const rate of [1,2,3]) {
        clock.select(b, rate);
        for(let i=0;i<60;i++)clock.run(b,step,advance);
        clock.open=true;
        clock.run(b,60000,advance);
    }
    assert.ok(Math.abs(b.drops.clockMs-3000)<1e-5);
    assert.ok(Math.abs(b.timer-6000)<1e-5);
    clock.select(b,3);
    for(let i=0;i<20;i++)clock.run(b,100,advance);
    assert.equal(clock.rate,2);
    assert.ok(Math.abs(b.drops.clockMs-5000)<1e-5);
});
for (const rate of [1,2,3]) {
    test('SP01 ' + rate + '× 对齐 60、30 和 45 帧，结算不跳步', () => {
        for (const fps of [60,30,45]) {
            const b = local(), clock = new BattleSpeed();
            clock.select(b, rate);
            let count = 0;
            for (let i=0; i<fps*10; i++) clock.run(b,1000/fps,dt=>{
                assert.equal(dt,step);
                count++;
            });
            assert.equal(count,600*rate);
            assert.equal(clock.rate,rate);
        }
    });
}
test('SP01 首领入场中止本帧余步，允许手动覆盖，跨区再次保护', () => {
    const b = local(), clock = new BattleSpeed();
    clock.select(b,3);
    let steps = 0;
    clock.run(b,1000/30,()=>{ steps++; b.waves.phase='boss'; });
    assert.equal(steps,1);
    assert.equal(clock.rate,1);
    assert.match(clock.tip,/首领/);
    clock.select(b,2);
    clock.run(b,step,()=>steps++);
    assert.equal(steps,3);
    assert.equal(clock.rate,2);
    b.front='other';
    clock.run(b,step,()=>steps++);
    assert.equal(steps,3);
    assert.equal(clock.rate,1);
});
test('SP01 选档、清余量、倒地与旧档互不污染', () => {
    const b = local(), clock = new BattleSpeed();
    const before = JSON.stringify(b);
    const fail = () => assert.fail('出现多余结算');
    clock.select(b,3);
    clock.open = true;
    clock.run(b,8000,fail);
    clock.select(b,2);
    clock.run(b,step*.4,fail);
    clock.suspend();
    clock.run(b,step*.4,fail);
    assert.equal(JSON.stringify(b),before);
    let n = 0;
    clock.run(b,50,()=>{n++; b.hp=0;});
    assert.equal(n,1);
    assert.equal(clock.rate,1);
    assert.equal(clock.tip,'');
    assert.equal(new BattleSpeed().rate,1);
});
test('SP01 单次卡顿限步，连续低速才降档，恢复后不自行升档', () => {
    const b = local(), clock = new BattleSpeed();
    clock.select(b,3);
    let n = 0;
    const run = dt => clock.run(b,dt,()=>n++);
    run(4000);
    assert.equal(n,6);
    run(step);
    assert.equal(n,9);
    assert.equal(clock.rate,3);
    for(let i=1;i<60;i++) run(step);
    for(let i=0;i<24;i++) run(1000/24);
    assert.equal(clock.rate,3);
    for(let i=0;i<24;i++) run(1000/24);
    assert.equal(clock.rate,2);
    assert.match(clock.tip,/3× → 2×/);
    for(let i=0;i<120;i++) run(step);
    assert.equal(clock.rate,2);
    for(let i=0;i<30;i++) run(1000/15);
    assert.equal(clock.rate,1);
});
test('SP01 触点与暂停、装备分离', () => {
    for(const x of [270,296,322]) assert.ok(speedHit(x,34));
    assert.ok(!speedHit(332,34) && !speedHit(320,70));
    assert.deepEqual([93,195,297].map(x=>speedChoice(x,180)),[1,2,3]);
    assert.equal(speedChoice(210,300),undefined);
});
test('SP01 3× 红闪按现实时间结束，暂停不重播', t => {
    t.mock.timers.enable({apis:['Date'],now:1000});
    const b = local();
    b.takeHit(5);
    assert.equal(feedbackAge(b,false,undefined,3),0);
    b.advanceActor(180,{x:0,y:0});
    t.mock.timers.tick(60);
    assert.equal(feedbackAge(b,false,undefined,3),60);
    t.mock.timers.tick(90);
    assert.equal(feedbackAge(b,false,undefined,3),Infinity);
    b.hurt=0;
    b.takeHit(5);
    assert.equal(feedbackAge(b,false,undefined,3),0);
    feedbackAge(b,true);
    assert.equal(feedbackAge(b,false,undefined,3),Infinity);
});
test('SP01 真实战斗回放，2× 与 3× 逐秒匹配 1×', () => {
    const random = Math.random;
    function replay(job,seed,rate) {
        Math.random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
        const b = new Battle(job), clock = new BattleSpeed(), samples = [];
        const directions = [{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}];
        clock.select(b,rate);
        for (let s=0;s<60;s++) {
            for (let frame=0;frame<60/rate;frame++) {
                clock.run(b,step,ms=>{
                    b.step(ms,directions[s%4]);
                    while (b.points) b.learn(b.offers[0]);
                });
            }
            assert.ok(b.hp);
            samples.push(JSON.stringify(b));
        }
        return samples;
    }
    try {
        for(const job of ['剑士','法师']) for(const seed of [0,17,51,206,2026,4294967295]){
            const base=replay(job,seed,1);
            for(const rate of [2,3]){
                const samples=replay(job,seed,rate);
                for(let i=0;i<60;i++) assert.ok(samples[i]===base[i],job+' '+seed+' '+rate+'× '+i);
            }
        }
    } finally {
        Math.random=random;
    }
});
