import assert from 'node:assert/strict';
import test from 'node:test';
import {Battle} from '../shared/battle.ts';
import {createWorld} from '../shared/world.ts';
import {createWaves,stepWaves,stepTeamWaves} from '../shared/waves.ts';
import {freshToxin,agePools,dose,canLob,lockBottle,observe} from '../shared/poison.ts';
import {shooterGap,shooterSlots,waveBonus} from '../configs/ranged.ts';
import {FOOT,riverX,bridgeY} from '../shared/navigation.ts';
import {addMember,createParty,restoreParty,tickParty} from '../shared/party.ts';
import {MiniSave} from '../client/mini/save.ts';

const zero={x:0,y:0},p={x:195,y:393},out={x:242,y:393};
const pool=(left=6000)=>({x:p.x,y:p.y+FOOT,id:1,from:{x:82,y:365},left});
function scene(b=new Battle('剑士',2026)){
    b.started=true;b.attack=30000;
    b.player={...p};
    b.wave=b.waves.wave=21;
    b.waves.batch=100;
    b.waves.left=27000;
    b.enemies=[{id:1,kind:'jelly',age:5000,bornWave:21,depth:0,x:82,y:365,hp:120,max:120,
        flash:0,ranged:'bean',toxic:true,cooldown:0}];
    return b;
}
function run(b,n){
    while(n-->0)b.takeHit(stepWaves(b,50),undefined,50);
}
test('按出生波增加攻势，原十波与后期额外倍率上限，远程分档',()=>{
    assert.deepEqual([1,10,11,20,30,45,99].map(w=>Math.round(waveBonus(w)*100)),[0,0,2,20,35,50,50]);
    assert.deepEqual([3,10,11,16,21,61].map(shooterSlots),[5,5,6,7,8,8]);
    assert.deepEqual([3,6,11,16].map(shooterGap),[10,8,6,5]);
    for(const w of [6,11,16,21,31]){
        const b=scene();
        b.enemies=[];b.waves=createWaves();b.wave=w;
        stepWaves(b,0);
        const seen=new Set();
        for(let i=0;i<480;i++){
            for(const e of b.enemies)if(e.toxic){
                assert.equal(e.ranged,'bean');assert(!e.elite&&!e.variant);seen.add(e.id);
            }
            assert(b.enemies.filter(e=>e.hp>0&&e.toxic).length<=1);
            stepWaves(b,50);
        }
        assert.equal(seen.size>0,w>=16,'wave '+w);
    }
});
test('投毒固定脚底，800ms 抬手、550ms 飞行，完整六跳和离池衰退',()=>{
    const b=scene(), hp=b.hp;
    run(b,1);assert.equal(b.enemies[0].bottle?.left,800);
    run(b,16);assert.equal(b.waves.pools[0].left,6550);
    b.enemies[0].hp=0;
    run(b,11+19);assert.equal(b.hp,hp);
    run(b,1);assert.equal(b.toxin.stacks,1);
    run(b,100);assert.equal(b.toxin.stacks,5);
    assert.equal(b.waves.pools[0].left,0);
    assert(!b.effects.some(f=>f.kind==='hurt'));
    const end=b.hp;run(b,20);assert.equal(b.hp,end);assert.equal(b.toxin.stacks,4);
    run(b,80);assert.equal(b.toxin.stacks,0);
});
test('同一瓶离手前打断，离手后固定，无追踪，无强制命中',()=>{
    const b=scene();run(b,8);b.enemies[0].stun=180;run(b,13);
    assert(!b.enemies[0].bottle&&!b.waves.pools?.length);
    const a=scene();run(a,17);a.player={...out};run(a,132);
    assert.equal(a.hp,a.maxHealth);assert.equal(a.toxin.stacks,0);
});
test('双池并集 999/1000ms、反复踩边、末秒和防御上限',()=>{
    for(const [hp,def,loss] of [[248,61,29],[379,137,36]]){
        const t=freshToxin(p),s={pools:[pool(),pool()]};
        const tick=(dt,pt=p)=>{agePools(s,dt);return dose(t,pt,s.pools,dt,hp,def)};
        assert.equal(tick(999),0);assert.equal(t.stacks,0);
        let total=tick(1);
        assert.equal(t.stacks,1);
        for(let i=0;i<100;i++)total+=tick(50);
        assert.equal(t.stacks,5);assert.equal(total,loss);
        assert.equal(tick(50),0);
    }
    const t=freshToxin(p);
    dose(t,p,[pool(5500)],500,248,61);dose(t,out,[pool()],999,248,61);
    assert.equal(dose(t,p,[pool(4000)],500,248,61),1);
    dose(t,out,[],1000,248,61);assert.equal(t.stacks,0);
});
test('同帧只取实伤较大值，毒伤单独不触发硬直，回复按分数累计，保护清零',()=>{
    const b=scene();
    b.toxin={...freshToxin(p),stacks:5,inside:950};
    b.waves.pools=[pool(3000)];
    const hp=b.hp;
    b.takeHit(1,undefined,50);
    assert.equal(hp-b.hp,Math.round(b.maxHealth*.04*200/(200+b.armor)));
    assert(b.hurt>0);assert.equal(b.staggerMs,0);
    assert.equal(b.recovery(1)+b.recovery(1),1);
    b.shield=100;b.takeHit(90,undefined,50);assert.equal(b.toxin,null);
    b.shield=0;b.hp=1;b.toxin={...freshToxin(p),stacks:4,inside:950};
    b.takeHit(0,undefined,50);
    assert.equal(b.hp,0);assert.equal(b.defeat.layers,5);assert.equal(b.defeat.move,'poison');assert.equal(b.toxin,null);
});
test('桥面、救援位、预警重合和无路可退时不投；久站优先、同区错开',()=>{
    const world=createWorld(2026),y=bridgeY(0,1);
    assert(!canLob(world,{x:riverX(world.seed,0,y),y:y-FOOT},[]));
    assert(!canLob(world,p,[],[p]));
    assert(!canLob(world,p,[{warning:{...p,radius:50}}]));
    assert(!canLob(undefined,p,[{...p,kind:'shell',hp:10}]));
    const b=scene(),e=b.enemies[0],other={x:132,y:393};
    const team=[{},{}];observe(team[0],p,2400);observe(team[1],other,50);
    assert(lockBottle(e,b.waves,[e],b.world,[p,other],team,()=>true,[]));
    assert.equal(e.bottle.x,p.x);assert.equal(team[0].toxin.lock,12000);
    assert(!lockBottle({...e},b.waves,[e],b.world,[p,other],team,()=>true,[]));
});
test('四人同区只推进一次，快照还原后续算，旧端降级后没有隐形伤害',()=>{
    const team=createParty(2026),b=scene(addMember(team,1,'剑士')),input={1:zero};
    for(let i=2;i<=4;i++){
        const o=addMember(team,i,'法师');o.shield=5000;o.attack=30000;input[i]=zero;
    }
    b.toxin=freshToxin(p);b.waves.pools=[pool()];b.enemies[0].cooldown=10000;
    tickParty(team,950,input);
    assert.equal(b.waves.pools[0].left,5050);
    const restored=restoreParty(JSON.parse(JSON.stringify(team)));
    tickParty(restored,50,input);
    const v=restored.members[1];
    assert.equal(v.waves.pools[0].left,5000);assert.equal(v.toxin.stacks,1);
    assert.equal(restored.members[2].toxin,null);
    tickParty(restored,50,input,false);
    assert.equal(v.toxin,null);assert(!v.waves.pools);assert(!v.enemies.some(e=>e.toxic));
});
test('小游戏旧档、飞行中和毒层记录回读，异常毒层不覆盖原档',()=>{
    for(const mode of ['old','flight','poison','broken']){
        const b=scene();
        if(mode==='old')delete b.toxin;
        else run(b,mode==='flight'?20:53);
        if(mode==='broken')b.toxin.stacks=45;
        const raw=JSON.stringify({version:1,platform:'wx',battle:b});
        const save=new MiniSave({getStorageSync:()=>raw,setStorageSync(){assert.fail()}},'wx');
        const v=save.load();
        assert.equal(save.restored,mode!=='broken');
        if(mode==='broken')assert.equal(save.writable,false);
        if(mode==='flight')assert.equal(v.waves.pools[0].left,6400);
        if(mode==='poison')assert.equal(v.toxin.stacks,1);
    }
});
