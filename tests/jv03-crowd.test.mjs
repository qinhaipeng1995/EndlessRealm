import test from 'node:test';
import assert from 'node:assert/strict';
import {cachedUpper,setupCasterWear} from '../client/mini/casterWear.ts';

import { CrowdPace } from '../client/crowd.ts';
import { CASTERS } from '../client/casterAnchors.ts';
import { gait, samplePartyStride } from '../client/motion.ts';
test('JV03 快照间本机步态按插值位置推进，同一帧重复取杖头不重复迈步，断开后还原',()=>{
    const b={timer:1000,player:{x:0,y:0},hp:10,facing:1};
    samplePartyStride(b,0);gait(b);
    b.player.x=4;samplePartyStride(b,33);
    const a=gait(b).phase;
    assert(a>0);assert.equal(gait(b).phase,a);
    b.player.x=8;samplePartyStride(b,66);
    assert(gait(b).phase>a);assert.equal(b.timer,1000);
    samplePartyStride(b,99);b.player.x=500;assert.equal(gait(b).phase,0);
    samplePartyStride(b);assert.equal(gait(b).time,1000);
});
test('JV03 四人法系持杖列能由职业和两端坐标唯一确定',()=>{
    for(let row=0;row<3;row++){
        const keys=CASTERS.slice(row*8,row*8+8).map(s=>s.slice(0,4));
        assert.equal(new Set(keys).size,8);
    }
});
test('JV03 复用静态装具，换装、强化、甲种、职业和图集变更后重绘，半透明与内存告警回退',()=>{
    let made=0,painted=0,images=0;
    const host={createOffscreenCanvas(opts){
        made++;
        const canvas={...opts,getContext:()=>new Proxy({canvas},{get:(o,k)=>o[k]??(()=>{})})};
        return canvas;
    }};
    const g={globalAlpha:1,drawImage(){images++}},coords=[4,5,6,7];
    const look={sets:[1,2,2,2,1,0,0,0],qualities:[1,2],armor:[],glow:5};
    let sheet={width:324,height:324};
    const draw=()=>cachedUpper(g,sheet,'法师',coords,look,()=>painted++);
    setupCasterWear({},true);assert(!draw());
    setupCasterWear(host,true);
    assert(draw());coords[11]=370;assert(draw());
    look.sets[0]=0;assert(draw());
    look.qualities[1]=5;assert(draw());
    look.armor[1]='cloth';assert(draw());
    look.glow=12;assert(draw());
    sheet={...sheet};assert(draw());
    assert.deepEqual([made,painted,images],[1,6,7]);
    g.globalAlpha=.66;assert(!draw());g.globalAlpha=1;
    for(let i=0;i<18;i++){coords[0]=i+30;assert(draw())}
    coords[0]=4;assert(draw());assert.equal(painted,25);
    assert.equal(made,1);setupCasterWear(host,false);assert(!draw());
    setupCasterWear({createOffscreenCanvas(){throw Error()}},true);assert(!draw());
});
test('JV03 60/90/120 Hz 不追帧，重连、退出密集画面和时钟回退立即交帧',()=>{
    for(const hz of [60,90,120]){
        const beat=new CrowdPace();
        let count=0;
        for(let i=0;i<hz*4;i++)if(beat.ready(i*1000/hz,true))count++;
        assert.equal(count,120);
        assert(beat.ready(5400,true));assert(!beat.ready(5401,true));
        assert(beat.ready(5402,false));assert(beat.ready(5403,true));assert(beat.ready(10,true));
    }
});

