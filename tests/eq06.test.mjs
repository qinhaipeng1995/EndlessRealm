import test from 'node:test';
import { RULES } from '../configs/rules.ts';
RULES.drops.fieldGearCap = 10000;
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { createParty, addMember, tickParty, restoreParty } from '../shared/party.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { createGear, awardGear, bagSize } from '../shared/equipment.ts';
import { tickDrops, restoreDrops, visibleDrops, nearbyDrops, dropTime,
    bossDrops, spawnFirstSword, spawnDrops } from '../shared/drops.ts';
import { enterTraveler, splitTraveler } from '../server/traveler.mjs';
import { WorldMap } from '../client/mini/map.ts';
import { legacyDrop } from './fbFixtures.mjs';

const here = {x:195,y:345}, far = {x:330,y:345};
const json = v => JSON.parse(JSON.stringify(v));
function setup(b = new Battle('剑士',42)) {
    b.started = true;
    b.level = 12;
    b.inventory = createGear(true,true);
    b.inventory.auto = { version:2, wear:0, salvage:0 };
    return b;
}
function drop(b,p=far,xp=0) {
    const r = spawnDrops(b.drops,b.inventory,b.level,true,p.x,p.y,xp,()=>0,'king');
    return bossDrops(b.drops).get(r.pieceId);
}
const tick = (b,ms,p=here) => tickDrops(b.drops,b.inventory,p,ms,b.level,b.job);
const remaining = (b,d) => dropTime(b.drops,d);
const mark = d => ({type:'navigate',target:{x:d.x,y:d.y,dropId:d.id,pieceId:d.piece.id}});

test('装备在 89,999 毫秒仍在，满 90 秒移除，经验和一次性首剑保留', () => {
    const b = new Battle();
    b.level = 12;
    spawnFirstSword(b.drops,b.inventory,far.x,far.y);
    const d = drop(b,far,8);
    const before = json(b.inventory);
    for(const [delta,left] of [[74999,15001],[1,15000],[10000,5000],[4999,1]]) {
        tick(b,delta);
        assert.equal(remaining(b,d),left);
        assert.equal(bossDrops(b.drops).size,1);
    }
    assert.equal(tick(b,1).expired,1);
    tick(b,1_000_000);
    assert.deepEqual(json(b.inventory),before);
    assert.equal(bossDrops(b.drops).size,0);
    assert.deepEqual(nearbyDrops(b.drops,far,5).map(i=>i.piece?.id || i.xp),[1,8]);
});
test('仅成功事务可在截止时刻入包，晚一毫秒不再发奖', () => {
    for(const elapsed of [89999,90000,90001]) {
        const b = setup(), d = drop(b);
        tick(b,89950);
        const result = tick(b,elapsed-89950,far);
        assert.deepEqual(result.picked,elapsed<=90000?[d.piece.id]:[]);
        assert.equal(bagSize(b.inventory),Number(elapsed<=90000));
        assert.equal(bossDrops(b.drops).size,0);
        assert.equal(tick(b,1000,far).picked.length,0);
    }
});
test('满包缓存、走近和移出视野不续时，过期不自动分解', () => {
    const b = setup();
    for(let i=0;i<40;i++) awardGear(b.inventory,12,true,()=>0);
    const d = drop(b,here,9);
    const before = json(b.inventory);
    assert.equal(tick(b,50).xp,9);
    tick(b,50);
    tick(b,89899,far);
    assert.equal(remaining(b,d),1);
    assert.equal(tick(b,1).expired,1);
    assert.deepEqual(json(b.inventory),before);
    assert.deepEqual(b.drops.cells,{});
    assert.equal(tick(b,50).labels.length,0);
});
test('同格不同批次、跨格吸附和读档乱序仍按各自截止时间清理', () => {
    const b=setup();
    const a=drop(b,{x:319,y:345});
    tick(b,500);
    const c=drop(b,far);
    tick(b,20,{x:365,y:345});
    assert.ok(a.x>320);
    const s=json(b.drops);
    s.cells=Object.fromEntries(Object.entries(s.cells).reverse());
    b.drops=restoreDrops(s,b.inventory);
    assert.equal(tick(b,89480).expired,1);
    assert.deepEqual([...bossDrops(b.drops).keys()],[c.piece.id]);
    assert.equal(tick(b,500).expired,1);
    assert.deepEqual(b.drops.cells,{});
});
test('旧存档史诗获得一次宽限，保存、快照和重载不刷新，非法时钟拒绝', () => {
    const b=setup();
    legacyDrop(b.drops,b.inventory,12,true,far.x,far.y,0,()=>0.9999,'king');
    const d = [...bossDrops(b.drops).values()][0];
    assert.equal(d.piece.quality,5);
    delete d.expiresAt;
    b.drops=restoreDrops(json(b.drops),b.inventory);
    tick(b,78001);
    const snapshot = visibleDrops(b.drops,here,b.world);
    assert.equal(dropTime(snapshot,bossDrops(snapshot).get(d.piece.id)),11999);
    b.drops=restoreDrops(json(b.drops),b.inventory);
    for(const bad of [null,-1,'500',Infinity,9999999]) {
        const s=json(b.drops);
        Object.values(Object.values(s.cells)[0])[0].expiresAt=bad;
        assert.throws(()=>restoreDrops(s,b.inventory));
    }
    assert.throws(()=>restoreDrops({...b.drops,clockMs:-1},b.inventory));
    assert.equal(tick(b,11999).expired,1);
    assert.equal(bossDrops(restoreDrops(json(b.drops),b.inventory)).size,0);
});
test('最晚一刻自动补位成功，同步关闭本件指引', () => {
    const b=setup();
    b.inventory.worn[0]=0;
    b.inventory.auto={version:2,wear:2,salvage:0};
    const d=drop(b);
    assert.equal(applyPartyAction(b,mark(d)),'');
    tick(b,89950);
    b.player={...far};
    b.settle(50,0);
    assert.equal(b.inventory.worn[0],d.piece.id);
    assert.equal(b.world.waypoint,undefined);
    assert.equal(b.inventory.items.filter(i=>i.id===d.piece.id).length,1);
});
test('地图过期移除皇冠、旧点击无效，保留相同坐标的其他物品与手动目的地', () => {
    const b=setup(), d=drop(b);
    const map=new WorldMap(b);
    assert.ok(map.focusBoss(b,d.piece.id));
    tick(b,100);
    const next=drop(b);
    assert.equal(applyPartyAction(b,mark(next)),'');
    b.settle(89900,0);
    assert.equal(b.world.waypoint.pieceId,next.piece.id);
    assert.ok(applyPartyAction(b,mark(d)));
    assert.equal(map.start(267,632,b),undefined);
    assert.equal(map.focusBoss(b,d.piece.id),false);
    assert.equal(applyPartyAction(b,{type:'navigate',target:far}),'');
    const goal=json(b.world.waypoint);
    b.settle(100,0);
    assert.deepEqual(b.world.waypoint,goal);
});
test('有效时间可与战斗倍速分离，其他世界与重连不重置', () => {
    const b=setup(enterTraveler(createParty(42),1,'剑士'));
    const d=drop(b);
    for(let i=0;i<3;i++)b.settle(50,0,50/3);
    assert.equal(remaining(b,d),89950);
    tick(b,89000);
    const {hero,visit}=json(splitTraveler(b));
    const other=enterTraveler(createParty(72),1,'剑士',hero);
    tick(other,100000);
    const back=enterTraveler(createParty(42),1,'剑士',json(splitTraveler(other)).hero,visit);
    assert.equal(remaining(back,bossDrops(back.drops).get(d.piece.id)),950);
    assert.equal(tick(back,950).expired,1);
});
test('四人同位置各自掉落，离线席位冻结，复连继续剩余时间', () => {
    const room=createParty(42);
    for (let i=1;i<=4;i++) {
        const b=setup(addMember(room,i,'剑士'));
        drop(b);
        tick(b,89950);
    }
    const idle={x:0,y:0};
    tickParty(room,50,{1:idle,2:idle,3:idle});
    const back=restoreParty(json(room));
    assert.deepEqual([1,2,3,4].map(i=>bossDrops(back.members[i].drops).size),[0,0,0,1]);
    tickParty(back,50,{4:idle});
    assert.equal(bossDrops(back.members[4].drops).size,0);
});
test('每帧不遍历屏外网格，快照只带可见装备与已探索首领掉落',()=>{
    const b=setup();
    for(let i=0;i<500;i++)drop(b,{x:2000+i*160,y:430});
    tick(b,1);
    const cells=b.drops.cells;
    b.drops.cells=new Proxy(cells,{ownKeys(){throw Error('全图扫描')}});
    tick(b,89998);
    assert.equal(tick(b,1).expired,500);
    assert.deepEqual(cells,{});
});

