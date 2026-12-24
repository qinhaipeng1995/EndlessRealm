import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { stepTeamWaves } from '../shared/waves.ts';
import { attackFront, attackGround } from '../client/attackFx.ts';
import { feedbackAge } from '../client/hurtCamera.ts';
import { eliteStrike } from '../client/eliteStrike.ts';
import { drawVolley } from '../client/ranged.ts';
import { loadImages } from '../client/mini/host.ts';
import { release, fly } from '../shared/enemyProjectiles.ts';
import { reaction } from '../client/actionPolish.ts';
const img = {width:504};
function recorder() {
    const tiles=[], stack=[], points=[];
    let strokes=0;
    const g=new Proxy({
        globalAlpha:1,
        save(){stack.push(this.globalAlpha);},
        restore(){assert.ok(stack.length);this.globalAlpha=stack.pop();},
        drawImage(sheet,x,y,w,h,...args){
            assert.equal(sheet,img);
            assert.deepEqual([w,h],[168,168]);
            assert.ok(args.every(Number.isFinite));
            tiles.push([x/168+3*y/168,...args.slice(2)]);
        },
        stroke(){strokes++;},
        translate(x,y){assert.ok(Number.isFinite(x+y));points.push([x,y]);},
    },{get(o,k){return k in o?o[k]:(...args)=>assert.ok(args.every(Number.isFinite));}});
    return {g,points,tiles,strokes:()=>strokes,done(){
        assert.equal(stack.length,0);
        assert.equal(g.globalAlpha,1);
    }};
}
function sample(b,quiet=false,ms=feedbackAge(b,false),sheet=img){
    const p=recorder();
    const old=JSON.stringify([b.enemies,b.effects,b.waves.shots]);
    attackGround(p.g,b,sheet,quiet);
    attackFront(p.g,b,sheet,quiet,ms);
    drawVolley(p.g,b,sheet,quiet);
    p.done();
    assert.equal(JSON.stringify([b.enemies,b.effects,b.waves.shots]),old);
    return p;
}
const which = (p,n)=>p.tiles.filter(t=>t[0]===n);
function field(kind='jelly'){
    const b=new Battle();
    b.started=true;b.shield=0;b.timer=8000;b.effects=[];
    b.waves.wave=b.wave=1;b.waves.batch=3;
    b.enemies=[{id:1,kind,x:164,y:345,hp:80,max:80,cooldown:3000,depth:0,age:6000,flash:0,elite:false,boss:false}];
    return b;
}
function settle(b,ms=1) {
    const src=[];
    const [amount]=stepTeamWaves({wave:1,waves:b.waves,player:b.player,enemies:b.enemies},ms,[b.player],src);
    b.takeHit(amount,src[0]);
}

test('EB02 真实挥空与保护保留顶撞，只有有效扣血点亮一次，过时、暂停与首包不重播',()=>{
    for(const state of ['hit','miss','shield','stun','dead']) {
        const b=field(),e=b.enemies[0];
        e.swing={angle:0,target:0,left:1,total:260};
        if(state==='miss')b.player.x+=55;
        if(state==='shield')b.shield=8000;
        if(state==='stun'){delete e.swing;e.stun=180;}
        if(state==='dead')e.hp=0;
        settle(b);
        const p=sample(b);
        assert.equal(which(p,3).length,Number(!['stun','dead'].includes(state)));
        assert.equal(which(p,1).length,Number(state==='hit'));
        if(state!=='hit')continue;
        assert.equal(b.effects.at(-1).contact,'touch');
        assert.equal(which(p,1)[0][1],31);
        assert.equal(which(sample(b,true),1)[0][1],25);
        b.takeHit(12,e);
        assert.equal(b.effects.length,1);
        for(const age of [0,60,129,130,150,Infinity]) {
            const ms=feedbackAge(b,false,age);
            assert.equal(which(sample(b,false,ms),1).length,Number(age<130));
        }
        feedbackAge(b,true);
        b.effects=structuredClone(b.effects);
        assert.equal(which(sample(b),1).length,0);
        e.strike.left=0;
        assert.equal(sample(b).tiles.length,0);
    }
});
test('EB02 挥斩只移动画面、下一次蓄力让出、无图时保留旧线条',()=>{
    const b=field('guard'),e=b.enemies[0];
    e.x=155;
    e.swing={angle:0,target:0,left:1,total:260};
    const before=structuredClone(e);
    reaction(e,500,1,false,b.player);
    assert.deepEqual(e,before);
    settle(b);
    assert.equal(which(sample(b),0).length,1);
    assert.ok(sample(b,false,Infinity,null).strokes()>0);
    e.swing={angle:0,target:0,left:100,total:260};
    assert.equal(which(sample(b),0).length,0);
});
test('EB02 冲锋截停后在真实终点扬尘，双星和裂地逐点绘制，简化只减碎屑',()=>{
    const b=field('ram'),e=b.enemies[0];
    e.x=65;
    e.warning={type:'dash',x:195,y:345,left:200,total:850,radius:41};
    assert.equal(which(sample(b),4).length,1);
    settle(b,200);
    assert.ok(e.x<195 && e.x>65);
    assert.equal(e.strike.x,e.x);
    assert.equal(e.strike.heading,0);
    assert.ok(sample(b).points.some(([x,y])=>x===e.x && y===e.y));
    for(const [type,n,count] of [['shot',6,2],['fault',2,3],['slam',2,1]]){
        const b=field('shell'),e=b.enemies[0];
        const extras=[{x:121,y:409},{x:287,y:271}].slice(0,count-1);
        if(type==='shot'){e.elite=true;e.affix='twin';}
        e.warning={type,x:195,y:345,left:1,total:1200,radius:47,extras};
        if(type==='shot')assert.equal(which(sample(b),6).length,2);
        settle(b);
        const a=sample(b),q=sample(b,true);
        for(const {x,y} of [e.strike,...extras])
            assert.ok(q.points.some(([u,v])=>u===x&&v===y));
        assert.equal(which(q,n).length,n===6?2*count:count);
        assert.ok(q.strokes()<a.strokes());
        e.strike.left=241;
        assert.equal(which(sample(b),n).length,0);
    }
});
test('EB02 四人同帧震地、本人保护、重复帧和冰火地域特效各自独立',()=>{
    const party=Array.from({length:4},()=>field('shell'));
    const b=party[0],e=b.enemies[0];
    e.x=140;
    e.warning={type:'slam',x:166,y:345,left:1,total:900,radius:56};
    const src=[];
    const hp=stepTeamWaves({wave:1,waves:b.waves,player:b.player,enemies:b.enemies},1,party.map(b=>b.player),src);
    for(const [i,member] of party.entries()){
        if(i===3) member.shield=3000;
        member.takeHit(hp[i],src[i]);
        assert.equal(which(sample(member),1).length,Number(i!==3));
        assert.equal(which(sample(member,false,feedbackAge(member,false,Infinity)),1).length,0);
    }
    for (const [kind,variant,n] of [['spark',3,7],['jelly',4,8]]) {
        const b=field(kind),e=b.enemies[0];
        e.variant=variant;
        e.strike={type:'shot',x:195,y:345,left:170,radius:63};
        assert.ok(which(sample(b,true),n).length>=2);
    }
});
test('EB02 弹道按原三发和单发模拟，寿命结束不生成命中事件',()=>{
    for(const ranged of ['bat','bean']){
        const b=field(),e=b.enemies[0];
        e.x=56;e.ranged=ranged;
        const shots=b.waves.shots=[];
        release(shots,e,0,8);
        const p=sample(b);
        assert.equal(shots.length,ranged==='bat'?3:1);
        assert.equal(which(p,5).length,ranged==='bat'?3:0);
        fly(shots,[],1800,[0]);
        assert.equal(shots.length,0);
        assert.equal(which(sample(b),1).length,0);
        release(shots,e,0,8);
        const damage=[0],src=[];
        fly(shots,[b.player],800,damage,src);
        b.takeHit(damage[0],src[0]);
        assert.equal(b.effects[0].contact,ranged);
        assert.equal(which(sample(b),1).length,1);
    }
});
test('EB02 横扫与雷环只提供绘制，240 毫秒清空，缺基础图不中断开战', async()=>{
    for(const shape of [{kind:'ring',outer:140,inner:70},{kind:'sweep',outer:132,start:.785,end:2.356}]){
        for(const t of [-1,0,60,230,240]){
            const p=recorder();
            eliteStrike(p.g,img,{...shape,x:195,y:245},t);
            assert.equal(p.strokes()>0,t>=0&&t<240);
            p.done();
        }
    }
    const images=await loadImages({createImage(){return {set src(value) {
        if(value.endsWith('enemy_fx.webp'))this.onerror();else this.onload();
    }};}});
    assert.ok(images.flora);
    assert.equal(images.enemy_fx,undefined);
});
