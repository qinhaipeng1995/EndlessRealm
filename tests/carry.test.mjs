import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { stepWaves, stepTeamWaves } from '../shared/waves.ts';
import { WAVES as C } from '../configs/waves.ts';
import { createParty, addMember, restoreParty, tickParty } from '../shared/party.ts';

function setup(size, wave = 1) {
    const b = new Battle('剑士', 18);
    b.world = undefined;
    b.wave = b.waves.wave = wave;
    b.waves.left = 50;
    const sample = b.enemies[0];
    b.enemies = Array.from({length:size}, (_, i) => ({
        ...sample, id:i+1, hp:1, x: b.player.x + 170, y:b.player.y, bornWave:wave,
    }));
    b.waves.serial = size;
    return b;
}
function next(b) {
    stepWaves(b,50);
    assert.equal(b.waves.phase,'rest');
    for (let i=0; i<(b.wave%5?2000:C.restMs); i+=50) stepWaves(b,50);
}
test('旧档残血怪取消撤退，间隔照常近身攻击，换波不回满也不发奖',()=>{
    const b=setup(1);
    const e=b.enemies[0];
    delete e.bornWave;
    e.retire=1800;
    stepWaves(b,50);
    assert.equal(e.retire,undefined);
    let hits=0;
    for(let i=0;i<100;i++) hits+=stepWaves(b,50);
    assert.ok(hits>0 && e.x < b.player.x+50);
    assert.equal(b.wave,2);
    assert.equal(b.enemies.filter(x=>x===e).length,1);
    assert.equal(e.hp,1);
    assert.equal(b.kills,0);
});
test('清场和留下130只，第二波开场及首批增援数量一致',()=>{
    const a=setup(0), b=setup(130);
    next(a); next(b);
    for(const n of [0,3600]){
        for(let t=0;t<n;t+=50){stepWaves(a,50);stepWaves(b,50);}
        assert.equal(b.enemies.filter(e=>e.bornWave===2).length,a.enemies.length);
        assert.equal(b.enemies.length,130+a.enemies.length);
        assert.ok(a.enemies.length >= (n ? 11 : 7));
    }
});
test('两波满编仍准时出首领，等待队列跨读档保号补位',()=>{
    const b=setup(260,4);
    next(b);
    assert.equal(b.enemies.length,261);
    assert.equal(b.enemies.filter(e=>e.boss).length,1);
    const p=JSON.parse(JSON.stringify(b));
    const expected=p.waves.waiting[0].id;
    p.enemies.splice(0,2);
    stepWaves(p,50);
    assert.equal(p.enemies.filter(e=>e.id===expected).length,1);
    assert.equal(p.enemies.length,260);
    p.enemies=p.enemies.filter(e=>!e.boss);
    next(p);
    assert.equal(p.wave,6);
    assert.equal(p.enemies.filter(e=>e.id===expected).length,1);
});
test('间隔中保留蝙蝠蓄力和锁向，下一波不清掉飞行弹',()=>{
    const b=setup(1);
    const e=b.enemies[0];
    e.ranged='bat';
    e.cast={left:100,angle:0};
    stepWaves(b,50);
    assert.equal(e.cast.left,50);
    stepWaves(b,50);
    assert.equal(b.waves.shots.length,3);
    b.waves.left=50;
    stepTeamWaves(b,50,[b.player]);
    assert.equal(b.wave,2);
    assert.equal(b.waves.shots.length,3);
});
test('四人间隔中重连，老怪唯一，新波按原四人配额创建一次',()=>{
    let p=createParty(17);
    const inputs={};
    for(let i=1;i<=4;i++){addMember(p,i,'剑士');inputs[i]={x:0,y:0};}
    tickParty(p,50,inputs);
    const b=p.members[1];
    b.waves.left=50;
    const id=b.enemies[0].id;
    for(const e of b.enemies) e.hp=e.max=99999;
    tickParty(p,50,inputs);
    p=restoreParty(JSON.parse(JSON.stringify(p)));
    for(let t=0;t<2000;t+=50)tickParty(p,50,inputs);
    for(const m of Object.values(p.members)){
        assert.equal(m.wave,2);
        assert.equal(m.enemies.filter(e=>e.id===id).length,1);
        assert.equal(m.enemies.filter(e=>e.bornWave===2).length,Math.round(7*(1+3*C.party.amount)));
    }
});
