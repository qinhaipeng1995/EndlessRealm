import assert from 'node:assert/strict';
import test from 'node:test';
import {showDamage} from '../client/monsterArt.ts';
import {drawVolley,flyingShots} from '../client/ranged.ts';
import {warningFront} from '../client/crowd.ts';
import {VENOM} from '../configs/ranged.ts';
import {poisonGround,poisonTimer} from '../client/poisonArt.ts';
import {release} from '../shared/enemyProjectiles.ts';
import {CrowdSprites} from '../client/mini/crowdSprites.ts';

test('JV04-30 成群静止姿势按图集与朝向复用，位移、换图与清理会立即反映',()=>{
    const reads=[],sheet={width:888},repaint={width:888};
    const g={drawImage:(...args)=>reads.push(args.slice(1))};
    let alloc=0,paints=0;
    const cache=new CrowdSprites({createOffscreenCanvas:({width,height})=>{
        alloc++;return {width,height,getContext:()=>recorder().ctx};
    }});
    function draw(x,idx=0,img=sheet){return cache.draw(g,img,idx,x,43,()=>paints++)}
    assert(draw(36));assert(draw(88));
    assert.deepEqual([reads[0][4],reads[1][4],paints],[0,52,1]);
    assert(draw(0,17));assert(!draw(0,18));assert.deepEqual(reads[2].slice(0,4),[540,200,108,100]);
    assert(draw(0,0,repaint));assert.deepEqual([alloc,paints],[1,3]);
    cache.drop();assert(draw(0));assert.deepEqual([alloc,paints],[2,4]);
    const missing=new CrowdSprites({createOffscreenCanvas(){throw Error()}});
    assert(!missing.draw(g,sheet,0,0,0,()=>assert.fail()));
});

function recorder(){
    const events=[];
    let depth=0;
    const ctx=new Proxy({
        save(){depth++},restore(){assert(--depth>=0)},
        drawImage(img,x,y,w){events.push((x+5*y)/w)},
        stroke(){events.push(this.strokeStyle)},
        arc(x,y,r,start,end){events.push([x,y,r,start,end])}
    },{get:(g,k)=>k in g?g[k]:(()=>{})});
    return {ctx,events,check(){assert.equal(depth,0)}};
}
test('JV04-30 读秒随玩家视角避让两侧按钮、底边与裁剪线，保留池心',()=>{
    const p={x:195,y:345};
    assert.deepEqual(poisonTimer(270,423,p),{x:270,y:482});
    assert.deepEqual(poisonTimer(293,445,p),{x:293,y:386});
    assert.deepEqual(poisonTimer(17,445,p),{x:50,y:386});
    assert.deepEqual(poisonTimer(190,670,p),{x:190,y:611});
    assert.deepEqual(poisonTimer(391,255,p),{x:340,y:314});
});
test('JV04-30 怪潮保留濒死、贴身、出招及所有射手的血条',()=>{
    const p={x:0,y:0},e={x:130,y:0,hp:90,max:100};
    assert(showDamage(e,p,false));assert(!showDamage(e,p,true));
    for(const t of [{hp:30},{x:80},{warning:{}},{strike:{}},{swing:{}},{ranged:'bat'},{ranged:'bean',toxic:true},{elite:true},{variant:3}])assert(showDamage({...e,...t},p,true));
});
test('JV04-30 毒池按真实半径补边，消失后移除，飞行中的毒瓶不当成毒池',()=>{
    for(const left of [0,-1,1,4500,6000,6400]){
        const q={id:1,x:100,y:211,left,from:{x:20,y:99}};
        const {ctx,events,check}=recorder();
        drawVolley(ctx,{enemies:[],waves:{pools:[q]}},undefined,true,{width:560,height:336});
        const active=left>0&&left<=VENOM.duration;
        assert.equal(events.includes('#ffceff'),active);
        if(active)assert(events.some(e=>e[0]===q.x&&e[1]===q.y&&e[2]===VENOM.radius));
        assert.equal(events.includes(13),left>6000);check();
    }
});
test('JV04-30 在途敌弹晚于预警边缘，只画一次，原始战斗数据不变',()=>{
    const b={enemies:[],waves:{pools:[],shots:[]}},p={x:0,y:0};
    for(const ranged of ['bean','bat'])release(b.waves.shots,{x:45,y:0,ranged},0,5);
    const before=JSON.stringify(b);
    const {ctx,events,check}=recorder(), art={width:560,height:336};
    drawVolley(ctx,b,undefined,true,art,true);
    const danger={hp:10,x:0,y:0,warning:{type:'slam',x:8,y:0,radius:41,left:410,total:620}};
    warningFront(ctx,{player:p,enemies:[danger]},50,true);
    assert(events.length>0);assert(!events.includes(11));assert(!events.includes(12));
    flyingShots(ctx,b,undefined,true,art);
    assert.deepEqual(events.filter(i=>typeof i==='number'),[11,12,12,12]);
    assert.equal(JSON.stringify(b),before);check();
});

for(const quiet of [false,true]) test('R2 毒池按服务器时钟流动、冒泡、消散且保持有效半径 '+quiet,()=>{
    const art={width:560,height:336},q={id:1,x:79,y:123,left:0,from:{x:5,y:47}};
    const b={enemies:[],player:{x:0,y:0},waves:{pools:[q]}};
    function frame(ms,atlas=art){
        q.left=ms;
        const data=JSON.stringify(b);
        const {ctx,check,events}=recorder(),dots=[],spin=[],scale=[];
        ctx.ellipse=(...p)=>dots.push(p);
        ctx.createRadialGradient=undefined;
        ctx.rotate=a=>spin.push(a);ctx.scale=x=>scale.push(x);
        poisonGround(ctx,b,quiet,atlas);
        check();assert.equal(JSON.stringify(b),data);
        return {events,dots,spin,scale};
    }
    assert.equal(frame(6001).events.length,0);
    assert.equal(frame(0).events.length,0);
    const a=frame(4880),z=frame(250);
    assert.deepEqual(a.events.filter(t=>typeof t==='number'),[14]);
    assert.deepEqual(a,frame(4880));
    assert.notDeepEqual(a.dots,frame(3100).dots);
    assert.notDeepEqual(a.spin,frame(3100).spin);
    assert(!a.scale.length&&z.scale[0]<1&&z.scale[0]>0);
    assert(frame(3000,null).dots.length>=4);
    for(let t=1;t<=6000;t+=33)for(const [x,y,u,v] of frame(t).dots)
        assert(u>=0&&v>=0&&Math.hypot(x,y)+Math.max(u,v)<=VENOM.radius);
});
