import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Battle} from '../shared/battle.ts';
import {stepWaves,stepTeamWaves} from '../shared/waves.ts';
import {release,fly} from '../shared/enemyProjectiles.ts';
import {createParty,addMember,restoreParty,tickParty} from '../shared/party.ts';

function arena(type='bean') {
    const b=new Battle();
    b.world=undefined;
    b.enemies.length=1;
    b.player={x:150,y:0};
    Object.assign(b.enemies[0],{ranged:type,x:0,y:0});
    return b;
}
test('普通轮换保留首两波，远程名额遇到近卫或精英时顺延',()=>{
    for(const wave of [2,3,4,6,7,8,9,11,21]){
        const b=new Battle();
        b.wave=wave;
        b.enemies=[];
        stepWaves(b,0);
        const shooters=b.enemies.filter(e=>e.ranged);
        assert.equal(shooters[0]?.ranged,wave<3?undefined:wave<6?'bean':'bat');
        assert.ok(shooters.length<=5 && shooters.every(e=>!e.elite && !e.variant));
    }
});
test('离屏只追不射，预警锁方向，移动躲开，波末保留飞行弹',()=>{
    const b=arena();
    b.player.x=205;
    stepWaves(b,50);
    assert.ok(!b.enemies[0].cast);
    b.player.x=150;
    stepWaves(b,50);
    assert.equal(b.enemies[0].cast.angle,0);
    b.player.y=70;
    for(let i=0;i<32;i++)assert.equal(stepWaves(b,50),0);
    assert.equal(b.waves.shots[0].y,0);
    const shot=b.waves.shots[0], life=shot.left;
    b.waves.left=1;
    stepWaves(b,50);
    assert.equal(b.waves.shots[0],shot);
    assert.equal(shot.left,life-50);
});
test('直线高速穿越只命中最近一人，离场后仍有伤害来源',()=>{
    const b=arena(), shots=[];
    release(shots,b.enemies[0],0,8);
    b.waves.shots=shots;
    b.enemies=[];
    const sources=[];
    assert.deepEqual(stepTeamWaves(b,1000,[b.player,{x:80,y:0}],sources),[0,8]);
    assert.equal(sources[1].ranged,'bean');
    assert.equal(shots.length,0);
});
test('三条月牙留出走位空隙，弹道上限与过期清理',()=>{
    const b=arena('bat'), shots=[];
    for(let i=0;i<9;i++)release(shots,b.enemies[0],0,6);
    assert.equal(shots.length,18);
    assert.ok(shots[0].vy<0 && shots[1].vy===0 && shots[2].vy>0);
    const hits=[0];
    fly(shots,[{x:145,y:28}],2000,hits);
    assert.equal(hits[0],0);
    assert.equal(shots.length,0);
});
test('同屏最多两只新怪蓄力，四人重连后弹道只前进一次',()=>{
    const b=arena();
    for(let i=1;i<5;i++)b.enemies.push({...b.enemies[0],id:100+i});
    stepWaves(b,50);
    assert.equal(b.enemies.filter(e=>e.cast).length,2);
    let party=createParty(7);
    const inputs={};
    for(let i=1;i<=4;i++){addMember(party,i,'剑士');inputs[i]={x:0,y:0};}
    tickParty(party,50,inputs);
    const a=party.members[1];
    const e={...a.enemies[0],ranged:'bat',x:a.player.x-135,y:a.player.y+48};
    release(a.waves.shots??=[],e,0,6);
    party=restoreParty(JSON.parse(JSON.stringify(party)));
    tickParty(party,50,inputs);
    for(const m of Object.values(party.members)){
        assert.equal(m.waves.shots.length,3);
        assert.equal(m.waves.shots[1].left,1600);
    }
});
