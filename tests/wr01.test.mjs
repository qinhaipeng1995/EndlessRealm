import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../shared/battle.ts';
import { createWaves, stepWaves } from '../shared/waves.ts';
import { baseAt, foot, safety, blockedLine, confine } from '../shared/boundaries.ts';
import { campAt, travel } from '../shared/camps.ts';
import { createParty, addMember, tickParty, restoreParty } from '../shared/party.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { localAction } from '../client/mini/visit.ts';
import { retreatTo } from '../shared/retry.ts';
import { MiniSave } from '../client/mini/save.ts';
import { FRONT_SIZE, frontKey, soloFront } from '../shared/fronts.ts';
import { drawProtectionEdges, drawProtection } from '../client/protection.ts';
import { campArt } from '../client/campArt.ts';
import { zoneEdge } from '../client/mini/adventureMap.ts';
import { scene } from './fbScenes.mjs';

const idle={x:0,y:0};
const outside={x:195,y:393};
const pass=(b,t)=>{for(let i=0;i<t;i+=50)b.step(50,idle)};
function wave(n) {
    const b=new Battle('剑士',793);
    Object.assign(b,{started:true,front:'0,0',player:{...outside},enemies:[],waves:createWaves(),wave:n});
    stepWaves(b,0);
    return b;
}
function restored(b,platform='wx'){
    let blob;
    const store = new MiniSave({ getStorageSync:()=>blob,setStorageSync:(k,x)=>{blob=x} },platform);
    store.load();
    assert(store.save(b));
    const out=store.load();
    assert(store.restored);
    return out;
}
test('WR01 B 出生区北、西跨区块接缝及四向圈沿可用，攻击不穿营',()=>{
    const b=wave(2),c=campAt(b.world,0,0);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const at=r=>({x:c.x+r*dx,y:c.y+r*dy});
        assert.equal(baseAt(b.world,at(112))?.key,c.key);
        assert(!baseAt(b.world,at(112.01)));
        const e=at(110);
        confine(b.world,e,b.player);
        assert(!baseAt(b.world,e));
    }
    assert(blockedLine(b.world,{x:-15,y:120},{x:-15,y:380}));
    b.player={x:c.x,y:c.y-112-28};
    b.takeHit(50);
    assert.equal(b.hp,b.maxHealth);
    b.player.y--;
    b.takeHit(50);
    assert.equal(b.hp,b.maxHealth-50);
});
test('WR01 普通波第28秒倒地，旧怪和弹道全部撤走，出营仅生成一批，不回滚成长',()=>{
    const b=wave(14);
    const before=b.waves.serial;
    Object.assign(b.waves,{left:2000,shots:[{}],pools:[{}],waiting:[{}],starts:{1:99},ground:[],renewal:{serial:8,retry:0,retired:[]}});
    b.hp=0;b.points=2;b.kills=39;
    const inv=structuredClone(b.inventory);
    assert(b.revive());
    assert(!b.revive());
    assert.equal(b.wave,14);
    assert.equal(b.waves.left,30000);
    assert.deepEqual(b.enemies,[]);
    assert(!b.waves.shots&&!b.waves.waiting&&!b.waves.pools&&!b.waves.starts);
    assert.equal(b.waves.renewal.serial,8);
    assert.equal(b.waves.serial,before);
    assert.equal(b.points,2);
    assert.equal(b.kills,39);
    assert.deepEqual(b.inventory,inv);
    pass(b,12000);
    assert.equal(b.shield,8000);
    assert.equal(b.enemies.length,0);
    b.player={...outside};
    b.step(50,idle);
    assert.equal(b.waves.left,29950);
    assert.equal(b.waves.batch,1);
    assert.equal(b.shield,7950);
    assert(b.enemies.length>0&&b.enemies.every(e=>e.id>before&&e.bornWave===14));
    const serial=b.waves.serial;
    b.step(50,idle);
    assert.equal(b.waves.serial,serial);
    pass(b,3900);
    assert.equal(b.wave,14);
});
test('WR01 回退只认正确目标，首次失败和越过首领均拒绝',()=>{
    for(const [n,to] of [[1,undefined],[2,1],[3,1],[4,2],[6,undefined],[11,undefined],[12,11],[13,11],[14,12],[16,undefined],[18,16]]){
        const b=wave(n);
        b.hp=0;
        assert.equal(retreatTo(b),undefined);
        assert(!b.revive(false,n-2));
        assert(b.revive());
        b.player={...outside};b.step(50,idle);
        b.hp=0;
        assert.equal(retreatTo(b),to);
        assert(!b.revive(false,0));
        if(to){
            assert.equal(applyPartyAction(b,{type:'revive',retreat:to}),'');
            assert.equal(b.wave,to);
            assert(!b.waves.retries);
            assert.equal(b.waves.phase,'fight');
            assert(!b.revive(false,to));
        }
    }
});
test('WR01 保存失败不污染原波、旧敌、宝箱、护盾和营地',()=>{
    const b=scene('death');
    b.waves.retries=1;
    b.waves.pools=[{id:17}];
    const json=JSON.stringify(b);
    for(const write of [()=>false,()=>{throw Error('quota')}]){
        assert.match(localAction(b,{type:'revive',retreat:1},write),/保存失败/);
        assert.equal(JSON.stringify(b),json);
    }
    assert.equal(localAction(b,{type:'revive',retreat:1},()=>true),'');
    assert.equal(b.wave,1);
    assert(b.world.waypoint);
});
test('WR01 已过波休整死亡保留剩余时间，下一波清空连续失败数',()=>{
    for(const n of [14,15]){
        const b=wave(n);
        b.waves.phase='rest';b.waves.left=450;b.waves.retries=2;
        b.hp=0;
        assert.equal(retreatTo(b),undefined);
        assert(b.revive());
        pass(b,12000);
        assert.equal(b.waves.left,450);
        assert(!b.enemies.length);
        b.player={...outside};
        pass(b,450);
        assert.equal(b.wave,n+1);
        assert(!b.waves.retries);
    }
});
test('WR01 首领残血、狂暴和编号保持，预警与跟随攻击清除，不重发精灵奖励',()=>{
    const b=wave(15), e=b.enemies.find(e=>e.boss);
    Object.assign(e,{hp:281,enraged:true,casts:3,warning:{},strike:{},swing:{},wounds:[{}]});
    b.hp=0;
    assert(!b.revive(false,13));
    assert(b.revive());
    assert.equal(b.enemies.length,1);
    const [q]=b.enemies;
    assert.deepEqual([q.id,q.hp,q.enraged,q.casts],[e.id,281,true,3]);
    assert(!q.warning&&!q.strike&&!q.swing&&!q.wounds);
    assert(!b.world.spirit);
    b.player={...outside};
    pass(b,100);
    assert.equal(b.wave,15);
    assert.equal(b.enemies[0].id,e.id);
});
test('WR01 原区回退不改落点战区，新旧档双端重读不重复生成',()=>{
    for (const pf of ['wx','tt']){
        const b=wave(14);
        b.waves.left=5432;
        const far={x:outside.x+FRONT_SIZE,y:outside.y};
        b.player=far;soloFront(b);
        b.wave=b.waves.wave=18;b.waves.retries=1;b.hp=0;
        assert(b.revive(true,16));
        assert.equal(b.wave,14);assert.equal(b.waves.left,5432);
        const copy=restored(b,pf);
        pass(copy,10000);
        assert.equal(copy.shield,8000);
        assert.equal(copy.resting[frontKey(far)].wave,16);
        copy.player=far;
        copy.step(50,idle);
        assert.equal(copy.wave,16);assert.equal(copy.waves.left,29950);
        assert(copy.enemies.every(e=>e.bornWave===16));
        const again=restored(copy,pf);
        assert(!again.waves.restart);
        assert.equal(again.shield,7950);
        const serial=again.waves.serial;
        again.step(50,idle);
        assert.equal(again.waves.serial,serial);
        assert.equal(again.resting['0,0'].waves.left,5432);
    }
});
test('WR01 保护只在首次出营前冻结，回营、传送及重读不会续期',()=>{
    const b=wave(6);
    b.hp=0;b.revive();
    const p={...b.player};
    pass(b,9500);
    b.player={...outside};pass(b,1000);
    b.player=p;pass(b,3000);
    assert.equal(b.shield,4000);
    const c=restored(b);
    pass(c,4000);
    assert.equal(c.shield,0);
    const t=wave(9);t.hp=0;t.revive();
    t.world.explored['2,0']=true;
    assert(travel(t,'2,0'));
    pass(t,500);
    assert.equal(t.shield,7500);
});
test('WR01 同区联机回营不允许回退，不改房间波次、敌人或计时',()=>{
    const p=createParty(793);
    const a=addMember(p,1,'剑士'),b=addMember(p,2,'法师');
    tickParty(p,50,{1:idle,2:idle});
    a.hp=0;
    const s=b.waves,en=b.enemies,t=s.left;
    assert(applyPartyAction(a,{type:'revive',retreat:1}));
    assert.equal(applyPartyAction(a,{type:'revive'}),'');
    assert.equal(a.waves,s);assert.equal(a.enemies,en);
    assert(!a.shieldCamp);
    tickParty(p,100,{1:idle,2:idle});
    assert.equal(b.waves.left,t-100);
    assert.equal(a.shield,7900);
    const r=restoreParty(JSON.parse(JSON.stringify(p)));
    r.members[1].hp=0;
    const count=r.members[2].enemies.length;
    r.members[1].revive();
    assert.equal(r.members[2].enemies.length,count);
});
test('WR01 营内等待期无大盾和头顶倒计时，营外按秒开始消耗',()=>{
    const b=wave(6);b.hp=0;b.revive();
    assert(safety(b)&&baseAt(b.world,foot(b.player)));
    drawProtectionEdges(null,b,false);
    drawProtection(null,b);
    b.player={...outside};
    pass(b,50);
    assert(!b.shieldCamp);
});
test('WR01 同一帧受致命一击，未到点的普通波重打，到点进入休整的波次保留',()=>{
    for(const left of [51,50]){
        const b=new Battle('剑士',2026);
        b.started=true;
        b.hp=1;
        b.attack=1200;
        b.waves.left=left;
        Object.assign(b.enemies[0],{
            x:221,y:345,
            swing:{angle:Math.PI,left:34,total:260,target:0},
        });
        b.step(50,idle);
        assert.equal(b.hp,0);
        assert.equal(b.wave,1);
        assert(b.revive());
        assert.equal(b.waves.phase,left===50?'rest':'fight');
        assert.equal(b.waves.left,left===50?2000:30000);
        assert.equal(b.waves.restart,left===50?undefined:true);
    }
});
test('WR01 只绘制一条营地边线，委托牌收起时帐篷不移动，人物绕后帐篷淡出',()=>{
    const b=wave(3),c=campAt(b.world,0,0);
    const atlas={width:512}, arcs=[], tiles=[], stack=[];
    const pen=new Proxy({
        globalAlpha:1,
        save(){stack.push(this.globalAlpha)},
        restore(){this.globalAlpha=stack.pop()},
        arc(x,y,r){arcs.push(r)},
        drawImage(image,sx,sy,sw,sh,x,y,w){tiles.push([w,x,y,this.globalAlpha])}
    },{get:(g,key)=>g[key]??(()=>{})});
    b.player={x:c.x,y:c.y-28};
    assert(campArt(pen,b,c,atlas));
    zoneEdge(pen,b);
    assert.deepEqual(arcs,[112]);
    assert.deepEqual(tiles.map(t=>t[0]),[154,78,48,62]);
    const tent=tiles[0];
    tiles.length=0;
    b.world.completed={[c.key]:true};
    b.player.y-=96;
    assert(campArt(pen,b,c,atlas));
    assert.deepEqual(tiles.map(t=>t[0]),[154,78,62]);
    assert.deepEqual(tiles[0],[...tent.slice(0,3),.26]);
    assert.equal(pen.globalAlpha,1);
});
