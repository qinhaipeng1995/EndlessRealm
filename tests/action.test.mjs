import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Battle } from '../shared/battle.ts';
import { contact, Beat, reaction, view, gesture, shoulders } from '../client/actionPolish.ts';
import { runPart } from '../client/runner.ts';
import { gait } from '../client/motion.ts';

const rows = [];
for (const job of ['剑士','法师']) {
    const b = Battle.practice(job,2);
    const e = b.enemies[0];
    b.enemies = [e];
    e.hp = e.max = 99999;
    const beat = new Beat();
    for (let frame=1;frame<=180;frame++) {
        b.advanceActor(1000/60,{x:b.player.x>280 ? -1 : 1,y:0});
        e.x=b.player.x+70*b.facing;
        e.y=b.player.y;
        e.flash=Math.max(0,e.flash-1000/60);
        const hp=e.hp;
        b.act();
        const cue=beat.update(b);
        const walk=gait(b);
        const arc=b.effects.find(f=>f.kind==='arc'||f.kind==='star');
        if (!arc || arc.time>=260) continue;
        view.round=0;
        const old=contact(b,walk,arc);
        view.round=1;
        const next=contact(b,walk,arc);
        const pressure=reaction(e,b.timer,-1,false).squash;
        rows.push({job,frame,stage:arc.stage,age:Math.round(arc.time),damage:hp-e.hp,flash:e.flash,
            hit:b.effects.some(f=>f.kind==='hit'&&!f.time),cue,pressure,old,next});
        if (!arc.time) {
            assert(hp>e.hp && cue && e.flash===165 && rows.at(-1).hit);
            assert.equal(beat.update(b),'');
            assert(Math.abs(next.x)>0);
            assert(pressure>0);
        }
    }
}
for(const stage of [1,2,3]) {
    const group=rows.filter(x=>x.stage===stage);
    assert(group.length);
    for(const k of ['x','angle']) {
        const peak=field=>group.reduce((a,b)=>Math.abs(a[field][k])>=Math.abs(b[field][k])?a:b).age;
        console.log(stage,k,peak('old'),peak('next'));
        assert.equal(peak('next'),0);
    }
}
mkdirSync('build/action_polish', { recursive: true });
writeFileSync('build/action_polish/timing.json',JSON.stringify(rows,null,4));
for (const mage of [false,true]) {
    const b = Battle.practice(mage?'法师':'剑士',2);
    const walk = gait(b);
    walk.weight = 1;
    view.round = 4;
    const poses = new Set();
    for(let i=0;i<8;i++) {
        walk.phase = i*43;
        const pose = contact(b,walk);
        poses.add(pose.twist);
        const src = runPart(mage,0,6,i).anchors;
        const before = src.slice();
        const dst = shoulders(src,pose.twist,pose.drift);
        assert.deepEqual(src,before);
        assert.deepEqual(dst.slice(8,14),src.slice(8,14));
    }
    assert.equal(poses.size,8);
    view.round = 5;
    const arc={time:83,stage:1,angle:0,kind:mage?'star':'arc'};
    const silhouettes = b.branches.map(job=>{
        b.job=job;
        return gesture(b,arc,6);
    });
    assert.notEqual(...silhouettes);
    view.reduced=true;
    assert.equal(gesture(b,arc,6),6);
    assert.equal(contact(b,walk,arc).drift,0);
    view.reduced=false;
    const e=b.enemies[0];
    Object.assign(e,{x:210,y:0,flash:120,warning:undefined,boss:false});
    assert.equal(reaction(e,0,-1,true).offset,0);
    assert(reaction(e,50,-1,false).offset>0);
    e.x=-210;
    assert(reaction(e,100,1,false).offset<0);
}
