import test from 'node:test';
import assert from 'node:assert/strict';
import { CrowdPace } from '../client/crowd.ts';
import { basis, place, restoreBasis } from '../client/mini/bladeBatch.ts';
import { costume } from '../client/costume.ts';
import { EffectBudget } from '../client/feedback.ts';
import { runPart } from '../client/runner.ts';

test('流畅档联机只合并密集的显示回调，60、90、120 Hz 下各画 30 帧且长帧不补画',()=>{
    for (const hz of [30,60,90,120]) {
        const beat=new CrowdPace();
        let seen=0;
        for(let i=0;i<10*hz;i++) if(beat.ready(Math.round(i*1000/hz),true)) seen++;
        assert.equal(seen,300);
        assert(beat.ready(11000,true));
        assert(!beat.ready(11001,true));
        assert(beat.ready(11002,false));
        assert(beat.ready(11003,true));
        assert(beat.ready(0,true));
        assert(beat.ready(NaN,true));
    }
});

function observer(batch) {
    let m=[-1.45,.04,.1,1.34,244,92];
    const stack=[], calls=[];
    function transform(a,b,c,d,x,y) {
        const [A,B,C,D,E,F]=m;
        m=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,E+A*x+C*y,F+B*x+D*y];
    }
    const record=(...args)=>calls.push([...m,...args].map(a=>typeof a==='number'?Math.round(a*1e6):a));
    const g={
        save(){stack.push(m)},restore(){m=stack.pop();assert(m)},
        translate(x,y){transform(1,0,0,1,x,y)},scale(x,y){transform(x,0,0,y,0,0)},
        rotate(r){const c=Math.cos(r),s=Math.sin(r);transform(c,s,-s,c,0,0)},
        getTransform:batch?()=>Object.fromEntries([...('abcdef')].map((k,i)=>[k,m[i]])):undefined,
        setTransform(...args){m=args},
        drawImage(img,...args){record('atlas',...args)},
        fillRect(...args){record('stone',this.fillStyle,...args)},
        beginPath(){},stroke(){},arc(...args){record('shine',...args)}
    };
    return {g,calls,stack,matrix:()=>m};
}
test('四席人群变换保持原始镜像、压缩与浮空，宿主缺接口时走原画法',()=>{
    assert.equal(basis({}),undefined);
    assert.equal(basis({getTransform(){throw Error()},setTransform(){}}),undefined);
    for(const face of [-1,1])for(const tilt of [-.38,0,.42]){
        const a=observer(true),b=observer(false),m=basis(a.g);
        place(a.g,m,8,65,tilt,face*1.4,.65);
        b.g.translate(8,65);b.g.rotate(tilt);b.g.scale(face*1.4,.65);
        for(const [i,x] of a.matrix().entries())assert(Math.abs(x-b.matrix()[i])<1e-9);
        restoreBasis(a.g,m);assert.deepEqual(a.matrix(),observer(true).matrix());
    }
});

test('剑士与血怒 12 步相、七种上身和三套混穿的八槽纹理与挂点逐次对齐',()=>{
    const sheet={width:324,height:324};
    for(const job of ['剑士','血怒战士'])for(let vest=0;vest<3;vest++){
        const look={sets:Array.from({length:8},(_,i)=>(i+vest)%3),qualities:[5,4,3,2,2,1,1,2],glow:12};
        for(let step=0;step<12;step++)for(let act=0;act<7;act++){
            const pose=runPart(false,0,act,step).anchors;
            const a=observer(true),b=observer(false);
            for(const r of [a,b]){
                costume(r.g,sheet,job,false,pose,look,610,step*39);
                assert.equal(r.stack.length,0);
                assert.deepEqual(r.matrix(),[-1.45,.04,.1,1.34,244,92]);
            }
            assert.deepEqual(a.calls,b.calls);
            assert(a.calls.length>=16);
        }
    }
});
test('联机只复用本次快照的合计，插值独立重置绘制预算，替换快照、单人结算读新值',()=>{
    const budget=new EffectBudget();
    const a={kind:'hit',targetId:3,sourceSkill:0,channel:'physical',amount:13,x:20,y:20,time:40};
    const b={...a,amount:18}, events=[a,b];
    for(let i=0;i<3;i++){
        budget.begin(true,events,false,Infinity,true);
        assert(budget.allow(a));assert(!budget.allow(b));assert.equal(budget.read(a).amount,31);
    }
    const c={...a,amount:7};
    budget.begin(true,[a,c],false,Infinity,true);assert.equal(budget.read(a).amount,20);
    b.amount=20;
    budget.begin(false,events);assert.equal(budget.read(a).amount,33);
    b.amount=30;
    budget.begin(false,events);assert.equal(budget.read(a).amount,43);
});

import { drawVanguard, vanguardReady } from '../client/vanguard.ts';
test('联机逐格轻量版与原稿的身体、原刃、落脚、左右攻防和挂点完全同位',()=>{
    const hd={width:1280,height:1776},small={width:640,height:888};
    assert(!vanguardReady({width:640,height:887},'剑士'));
    assert(!vanguardReady(small,'御剑使'));
    const cells=new Set();
    for(const job of ['剑士','血怒战士']) for(const face of [-1,1]) for(const armed of [false,true]){
        for(const phase of [-1,...Array.from({length:12},(_,i)=>i*40)]) {
            for(const [time,stage,pending,third,front] of [[500,0,false,false,true],[500],[10,1],[121,2],[118,2,true],[80,2,true,true],[69,3]]) {
                const render=img=>{
                    const list=[];
                    const mock=new Proxy({drawImage(source,x,y,w,h,...dest){
                        const s=1280/source.width;
                        assert(x>=0 && y>=0 && x+w<=source.width && y+h<=source.height);
                        if(w*s===320)cells.add(x*s/320+y*s/240*4);
                        list.push([x*s,y*s,w*s,h*s,...dest]);
                    }},{get:(t,k)=>t[k]??(()=>{})});
                    const pose=drawVanguard(mock,img,job,armed,phase,{time,stage},pending,third,front,face,true);
                    assert(pose);
                    assert(list.length>0);
                    return {list,pose};
                };
                assert.deepEqual(render(small),render(hd));
            }
        }
    }
    assert(!cells.has(1) && !cells.has(2));
    assert(cells.has(10)&&cells.has(9)&&cells.has(16)&&cells.has(14));
});

import { impactRise } from '../client/mini/field.ts';
test('同一帧重击行错开，隔帧清空，重合队友上方优先腾出脸和肩膀',()=>{
    const p={x:60,y:60}, team=[{player:{x:180,y:84}}];
    assert.equal(impactRise(180,55,p,team,true),36);
    assert.equal(impactRise(184,55,p,team),53);
    assert.equal(impactRise(340,55,p,team),0);
    assert.equal(impactRise(340,55,p,team),17);
    assert.equal(impactRise(340,55,p,team,true),0);
});

import { CrowdFloor } from '../client/mini/crowdFloor.ts';
import { drawPeerLabels } from '../client/mini/peers.ts';
test('近身交错只让开重复血条，低血线、倒地救援与远处席位始终保留',()=>{
    const labels=[];
    const g=new Proxy({fillText:s=>labels.push(String(s))},{get:(o,k)=>o[k]??(()=>{})});
    const b={player:{x:0,y:0},job:'剑士',enemies:Array(50).fill({})};
    const peers=[2,3,4].map(seat=>({seat,player:{x:0,y:10},hp:100,maxHealth:100}));
    drawPeerLabels(g,b,peers,true,true);
    assert.equal(labels.length,0);
    peers[0].hp=18;peers[1].hp=0;peers[2].player.x=180;
    drawPeerLabels(g,b,peers,true,true);
    assert(labels.includes('2号')&&labels.includes('待复活')&&labels.includes('4号'));
    beginPlates();
});
import { beginPlates } from '../client/motion.ts';
test('联机地表只分配一张，桥面换图、移出边距、切档、内存警告都不能残留旧图',()=>{
    const draw={save(){},restore(){},translate(){},scale(){},clearRect(){}};
    let n=0,painted=0;
    const floor=new CrowdFloor({createOffscreenCanvas(q){n++;return {...q,getContext:()=>draw}}});
    const frame={player:{x:0,y:0},world:{seed:53}},images={bridge:{}};
    function drawAt(active) {
        return floor.atScale(1.5).draw({drawImage(){}},frame,images,()=>painted++,active);
    }
    assert(drawAt(false));assert(drawAt(true));assert(drawAt(true));
    assert.equal(painted,2);
    images.bridge={};drawAt(true);assert.equal(painted,3);
    frame.player.x=35;drawAt(true);assert.equal(painted,3);
    frame.player.y=43;drawAt(true);assert.equal(painted,4);
    drawAt(false);assert.equal(painted,5);assert.equal(n,1);
    floor.drop();assert.equal(floor.tile,undefined);
    assert(drawAt(true));assert.equal(n,2);
    assert.equal(floor.atScale(2.2),undefined);
});
