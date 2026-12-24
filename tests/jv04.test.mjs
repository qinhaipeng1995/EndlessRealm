import test from 'node:test';
import assert from 'node:assert/strict';
import {jellyFrame,profile,hasPoses} from '../client/monsterArt.ts';
import {drawShooter,drawVolley} from '../client/ranged.ts';
import {poisonGround} from '../client/poisonArt.ts';
import {RANGED,VENOM} from '../configs/ranged.ts';
import {release} from '../shared/enemyProjectiles.ts';

const art = {width:560,height:336};
function trace(){
    const ids=[], lines=[], circles=[], ops=[];
    let depth=0;
    const g = new Proxy({
        save(){depth++}, restore(){depth--;assert(depth>=0)},
        stroke(){lines.push(this.strokeStyle)},
        ellipse(...args){circles.push(args)},
        drawImage(a,x,y,u,v,...out){
            assert.equal(a,art);
            assert.equal(u,112);
            assert.equal(v,u);
            assert.ok(out.every(Number.isFinite));
            ids.push((x+5*y)/u);
            ops.push(out);
        },
    },{get:(t,k)=>k in t?t[k]:(()=>{})});
    return {g,ids,lines,circles,ops,done(){assert.equal(depth,0)}};
}
const shooter=(ranged,tag={})=>({id:1,x:76,y:200,hp:32,max:32,cooldown:0,flash:0,ranged,...tag});
test('JV04 果冻和跳跳向上移动时露出背面，受击、区域外形及预警优先',()=>{
    const p={x:120,y:0}, e={kind:'jelly',x:140,y:90};
    assert.equal(jellyFrame(e,p),3);
    assert.equal(jellyFrame({...e,flash:165},p),1);
    assert.equal(jellyFrame({...e,y:15},p),2);
    assert.equal(jellyFrame({...e,x:10,y:-55},p),0);
    const rabbit={...e,kind:'sprinter'};
    assert.equal(profile(rabbit,p),9);
    for(const change of [{elite:true},{variant:1},{flash:5},{strike:{}},{warning:{}}])
        assert.equal(profile({...rabbit,...change},p),-1);
    assert.equal(profile({...e,kind:'ram',y:3},p),10);
});
test('JV04 两档图集识别与射手的起手、常态、受击和收招格',()=>{
    assert(hasPoses(art));
    assert(hasPoses({width:1200,height:720}));
    assert(!hasPoses({width:512,height:256}));
    const t=trace();
    for(const [ranged,tag] of [['bean',{}],['bat',{}],['bean',{toxic:true}],['bean',{cast:{left:500,angle:0}}],['bat',{cast:{left:405,angle:2}}],['bean',{toxic:true,bottle:{x:5}}],['bean',{toxic:true,cooldown:11000}],['bean',{flash:165}],['bat',{flash:165}]])
        drawShooter(t.g,shooter(ranged,tag),art,156,false,0);
    assert.deepEqual(t.ids,[0,1,2,3,4,5,6,7,8]);t.done();
});
for(const quiet of [false,true]){
    test('JV04 深色种子轮廓与三枚月牙，绘制不得写入弹道 quiet='+quiet,()=>{
        const t=trace(),shots=[];
        for(const kind of ['bean','bat'])release(shots,shooter(kind),.3,6);
        const b={waves:{shots},enemies:[]},save=JSON.stringify(b);
        drawVolley(t.g,b,undefined,quiet,art);
        assert.deepEqual(t.ids,[11,12,12,12]);
        assert(t.lines.includes('#fff9b7'));
        assert(t.circles.some(a=>a[2]>11&&a[2]<RANGED.hit));
        assert.equal(JSON.stringify(b),save);t.done();
    });
    test('JV04 锁定、投瓶、成池、消退不重复绘制瓶子 quiet='+quiet,()=>{
        const t=trace(),q={x:30,y:150,left:700,from:{x:76,y:200}};
        const e=shooter('bean',{toxic:true,bottle:q}),b={enemies:[e],waves:{pools:[]}};
        const draw=()=>{
            poisonGround(t.g,b,quiet,art);
            drawShooter(t.g,e,art,0,quiet,0);
            drawVolley(t.g,b,undefined,quiet,art);
            t.done();
        };
        draw();assert.deepEqual(t.ids,[5]);
        delete e.bottle;e.cooldown=11000;b.waves.pools=[q];
        q.left=VENOM.duration+200;draw();
        assert.deepEqual(t.ids.splice(0),[5,6,13]);
        q.left=VENOM.duration;draw();assert.deepEqual(t.ids.splice(0),[14,6]);
        assert(Math.abs(t.ops.at(-2)[2]*.94-2*VENOM.radius)<.01);
        q.left=0;e.cooldown=2300;draw();assert.deepEqual(t.ids,[2]);
    });
}
test('JV04 资源缺失时绿色种子仍有明暗双边',()=>{
    const t=trace(),shots=[];
    release(shots,shooter('bean'),0,8);
    drawVolley(t.g,{enemies:[],waves:{shots}},undefined,true);
    assert.equal(t.ids.length,0);
    assert(t.lines.includes('#fff9b7'));assert(t.circles.length>=3);
    t.done();
});
