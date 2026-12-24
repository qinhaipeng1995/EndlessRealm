import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../shared/battle.ts';
import {stepTeamWaves,stepWaves,visible,views,createWaves} from '../shared/waves.ts';
import {soloFront} from '../shared/fronts.ts';
import {isWalkable} from '../shared/navigation.ts';
import {createParty,addMember,tickParty,restoreParty} from '../shared/party.ts';

test('大视野内远怪持续追，折返或队友接近后重新计时', () => {
    const b = new Battle();
    b.world = undefined;
    b.enemies.length = 1;
    const e = b.enemies[0];
    Object.assign(e, { x: 1100, y: 0, age: 3000, arrival: 0 });
    const p = { x: 0, y: 0 };
    const q = { x: 0, y: 0 };
    function run(n) {
        for (let i = 0; i < n; i++) stepTeamWaves(b, 50, [p, q]);
    }
    views.set(p, { left: 200, right: 1250, top: 300, bottom: 300 });
    run(30);
    assert.ok(e.x < 1100 && e.x > 640);
    assert.equal(e.retire, undefined);
    views.delete(p);
    e.x = 1100;
    p.x=q.x=-700;
    run(32);
    p.x = e.x - 500;
    run(1);
    p.x = -700;
    run(32);
    q.x = e.x - 500;
    run(1);
    q.x = -700;
    run(34);
    assert.ok(b.enemies.includes(e));
    run(1);
    assert.ok(!b.enemies.includes(e));
    assert.equal(b.kills, 0);
});

test('首屏六只，带安全区双视野的普通增援不落水、不入镜',()=>{
    for(let seed=1;seed<=24;seed++){
        const b=new Battle('剑士',seed);
        assert.equal(b.enemies.length,6);
        assert.ok(b.enemies.every(e=>e.native && e.kind==='jelly'));
        const q={x:475,y:515};
        views.set(b.player,{top:470,bottom:485,left:245,right:240});
        b.enemies=[];
        b.waves.left=26000;
        stepTeamWaves(b,0,[b.player,q]);
        assert.ok(b.enemies.length);
        for(const e of b.enemies){
            assert.ok(isWalkable(b.world,e));
            assert.ok(!visible(q,e,100)&&!visible(b.player,e,100));
        }
    }
});
test('跨界四十次，预警和残血留在原区、待发攻击中断，卡住保留坐标连续性',()=>{
    const b=new Battle('剑士',91);
    b.front='0,0';
    const e=b.enemies[0];
    Object.assign(e,{x:1150,y:345,hp:1,stalled:2000,warning:{x:1150,y:345,left:3000,total:3000,type:'slam',radius:60}});
    b.pending={id:e.id,left:3000,angle:0};
    for(let i=0;i<40;i++){
        b.player.x=i%2?1168:1172;
        soloFront(b);
        stepWaves(b,50);
        assert.equal(e.warning.left,3000-Math.floor((i+1)/2)*50);
        assert.equal(e.hp,1);
        assert.equal(b.pending,undefined);
        assert.equal(b.enemies.includes(e),!!(i%2));
        assert.equal(Object.values(b.resting).some(f=>f.enemies.includes(e)),!(i%2));
    }
    delete e.warning;
    e.stalled=1900;
    e.x=980;
    e.y=393; // 避开东侧扩大后的营地边缘，单测追兵连续性。
    stepWaves(b,50);
    assert.ok(Math.abs(e.x-980)<12);
});
test('波末残血继续可击杀，远处屏外回收不结算，首领登场不伤人',()=>{
    const b=new Battle();
    b.waves.left=1;
    b.enemies.length=1;
    const e=b.enemies[0];
    Object.assign(e,{hp:1,x:230,y:345});
    stepWaves(b,50);
    assert.equal(b.enemies[0],e);
    assert.equal(b.waves.left,2000);
    e.x=1200;
    for(let i=0;i<50;i++)stepWaves(b,50);
    assert.ok(!b.enemies.includes(e));
    assert.equal(b.kills,0);
    b.enemies.length=0;b.wave=5;b.waves=createWaves();
    stepWaves(b,0);
    b.enemies.length=1;
    const boss=b.enemies[0];
    Object.assign(boss,b.player);
    for(let i=0;i<36;i++){
        assert.equal(stepWaves(b,50),0);
        assert.ok(!boss.warning);
    }
    stepWaves(b,50);
    assert.ok(boss.warning);
});
test('分队留守、往返与重连不重复持有同一怪物',()=>{
    let p=createParty(7);
    for(let i=1;i<=4;i++)addMember(p,i,'剑士');
    const z={x:0,y:0},inputs={1:z,2:z,3:z,4:z};
    tickParty(p,50,inputs);
    const e=p.members[1].enemies[0];
    e.retire=1800;
    p.members[1].player={x:2120,y:345};
    tickParty(p,50,inputs);
    assert.ok(p.members[2].enemies.includes(e));
    p=restoreParty(JSON.parse(JSON.stringify(p)));
    tickParty(p,50,inputs);
    const ids=Object.values(p.fronts).flatMap(f=>f.enemies.map(e=>e.id));
    assert.equal(ids.length,new Set(ids).size);
});
test('旧档相邻战区的重复编号只转换一次，切区清除待发攻击',()=>{
    const b=new Battle('剑士',91);
    b.front='1,0';
    b.player={x:1210,y:345};
    const e=b.enemies[0];
    Object.assign(e,{x:1180,y:345});
    const other=new Battle('法师',91);
    b.resting['0,0']={wave:1,waves:other.waves,enemies:other.enemies};
    const original=e.id;
    b.pending={id:original,left:250,angle:0};
    soloFront(b);
    const converted=e.id;
    assert.notEqual(converted,original);
    assert.equal(b.pending.id,converted);
    b.player.x=1160;
    soloFront(b);
    assert.equal(e.id,converted);
    assert.equal(b.pending,undefined);
    assert.ok(b.resting['1,0'].enemies.includes(e));
    assert.ok(!b.enemies.includes(e));
    assert.equal(new Set(b.enemies.map(x=>x.id)).size,b.enemies.length);
});
