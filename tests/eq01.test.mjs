import test from 'node:test';
import { RULES } from '../configs/rules.ts';
RULES.drops.fieldGearCap = 10000;
import assert from 'node:assert/strict';
import { example, settings, prepare, ring, scene } from './eq01-scenes.mjs';
import { Battle } from '../shared/battle.ts';
import { autoGear, bagSize, restoreGear } from '../shared/equipment.ts';
import { restoreDrops, nearbyDrops, spawnFirstSword, spawnDrops } from '../shared/drops.ts';
import { createParty, addMember, restoreParty, tickParty } from '../shared/party.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { applyGear } from '../client/mini/gearCommand.ts';
import { RecentGear } from '../client/recentGear.ts';
import { AutoOptions } from '../client/autoOptions.ts';

test('EQ01 默认值、等级门槛、首件武器与双职业', () => {
    for (const job of ['剑士', '法师']) {
        const b = new Battle(job);
        b.level = 2;
        assert.deepEqual(autoGear(b.inventory), {version:1,wear:1,salvage:0});
        assert.match(applyPartyAction(b, {type:'autoGear',key:'wear',version:1,enabled:false}), /3 级/);
        b.level = 3;
        spawnFirstSword(b.drops, b.inventory, b.player.x, b.player.y);
        b.settle(50,0);
        assert.equal(b.inventory.worn[0],1);
        assert.equal(bagSize(b.inventory),0);
        assert.equal(b.effects.at(-1).delta, '攻击 +12');
    }
});
test('EQ01 先补白戒指再换蓝，旧件保留，最后一件攻防取舍由玩家决定', () => {
    const b=example(), s=b.inventory, r=new RecentGear();
    settings(b,'salvage',true);
    const first=ring(b).piece;
    b.settle(50,0);
    assert.equal(s.worn[6], first.id);
    assert.equal(r.observe(b).id, first.id);
    assert.equal(r.delta,'攻击 +10');
    assert.equal(r.ids.size,0);
    assert.equal(r.open(b).focus, first.id);
    const upgrade=ring(b,{quality:2}).piece, hp=b.hp;
    b.settle(50,0);
    r.observe(b);
    assert.equal(r.delta,'攻击 +5');
    assert.equal(b.hp,hp);
    assert.equal(s.worn[6],upgrade.id);
    assert.ok(s.items.includes(first));
    const keep=ring(b,{affix:'defense'}).piece;
    b.settle(50,0);
    assert.equal(r.observe(b).id,keep.id);
    assert.equal(s.worn[6],upgrade.id);
    assert.deepEqual([...r.ids],[keep.id]);
    assert.equal(bagSize(s),2);
});
test('EQ01 锁定、降品质、破套、精通、强化保底、附魔、等级不足全部保护', () => {
    for (const [worn, change, extra] of [
        [{ locked:true },{ quality:5 }], [{level:3,quality:1},{level:23}],
        [{set:1,level:3},{quality:5}], [{slot:2,quality:3,armor:'light'},{slot:2,quality:5,armor:'heavy'},true],
        [{quality:3},{locked:true}], [{quality:3},{plus:1}], [{quality:3},{fail:2}],
        [{quality:3},{enchant:'attack'}], [{quality:3},{level:24}],
        [{quality:4,slot:1,armor:'heavy'},{slot:1,armor:'light'}],
    ]) {
        const b=example(), old=prepare(b,worn);
        if (extra) for(const slot of [1,3,4])prepare(b,{slot,armor:'light'});
        settings(b,'salvage',true);
        const p=ring(b,change).piece,before=b.inventory.stones;
        b.settle(50,0);
        assert.equal(b.inventory.worn[old.slot],old.id,JSON.stringify(change));
        assert.ok(b.inventory.items.includes(p),JSON.stringify(change));
        assert.equal(b.inventory.stones,before);
    }
});
test('EQ01 关闭穿戴后独立分解，启用前落地和重开前旧物保留，旧档缺标记不触发',()=>{
    const b=example(),s=b.inventory;
    prepare(b,{quality:4});
    const legacy=ring(b);delete legacy.autoVersion;
    const earlier=ring(b);
    settings(b,'salvage',true);
    const previous=ring(b);
    settings(b,'salvage',false);
    settings(b,'salvage',true);
    settings(b,'wear',false);
    const fresh=ring(b),green=ring(b,{quality:1}),empty=ring(b,{slot:5});
    const before=s.stones;
    b.drops=restoreDrops(b.drops,s);
    b.settle(50,0);
    assert.equal(s.stones,before+1);
    for (const it of [legacy,earlier,previous,green,empty])
        assert.ok(s.items.some(p=>p.id===it.piece.id));
    assert.equal(s.worn[5],0);
    assert.ok(!s.items.some(p=>p.id===fresh.piece.id));
    assert.deepEqual(restoreGear(s),s);
    assert.throws(()=>restoreGear({...s,auto:{version:1,wear:1,salvage:1}}));
});
test('EQ01 整批联合推荐保护两枚单独比较较弱但能一起激活攻击奖励的白装',()=>{
    const b=example(),s=b.inventory;
    // 两旧件不同套，单独替换攻击分别少 2 和 1 点，一起换获得套装攻击 +4。
    s.worn[0]=0;
    s.items[0].level=50;
    prepare(b,{quality:1,level:20,set:2});
    prepare(b,{quality:1,level:15,set:1,slot:5});
    settings(b,'salvage',true);
    const p=ring(b).piece,q=ring(b,{slot:5}).piece;
    const before=s.stones;
    b.settle(50,0);
    assert.equal(s.stones,before);
    assert.ok(s.items.includes(p)&&s.items.includes(q));
});
test('EQ01 满包可直接补空和分解，无法换下时留地，腾格再换，经验照收',()=>{
    const b=scene('full'),s=b.inventory,r=new RecentGear();
    settings(b,'salvage',true);
    const old=s.worn[6], p=ring(b,{slot:5}).piece;
    ring(b);ring(b);ring(b);
    spawnDrops(b.drops,s,23,false,b.player.x,b.player.y,4,()=>.8);
    const before=s.stones;
    b.settle(50,0);
    assert.equal(s.worn[5],p.id);
    assert.equal(s.worn[6],old);
    assert.equal(bagSize(s),40);
    assert.equal(s.stones,before+3);
    assert.equal(nearbyDrops(b.drops,b.player).length,1);
    assert.ok(b.effects.some(e=>e.kind==='pickup'&&e.amount===4));
    r.observe(b);
    assert.equal(r.stones,3);
    s.revision++;
    r.observe(b);
    assert.equal(r.stones,3);
    assert.equal(r.ids.size,0);
    for(let i=0;i<10;i++)b.settle(50,0);
    assert.equal(s.stones,before+3);
    s.items.splice(3,1);s.revision++;
    b.settle(50,0);
    assert.notEqual(s.worn[6],old);
    assert.equal(bagSize(s),40);
    assert.ok(s.items.some(it=>it.id===old));
    assert.equal(nearbyDrops(b.drops,b.player).length,0);
});
test('EQ01 同部位同品质取真实收益最高，最后一格不被低品质换装抢占',()=>{
    const b=example(),s=b.inventory;
    const low=ring(b,{quality:2}).piece,high=ring(b,{quality:2,amount:3}).piece;
    b.settle(50,0);
    assert.equal(s.worn[6],high.id);
    assert.ok(s.items.includes(low));
    for(let i=0;i<38;i++) prepare(b,{slot:4,quality:1},false);
    s.items[0].locked=true;
    const epic=ring(b,{slot:0,quality:5}).piece;
    ring(b,{quality:4});
    b.settle(50,0);
    assert.equal(s.worn[6],high.id);
    assert.ok(s.items.includes(epic));
    assert.equal(bagSize(s),40);
});
test('EQ01 确认、取消、保存失败、版本冲突、重复提交和余额上限',()=>{
    const b=example(),s=b.inventory,panel=new AutoOptions();
    assert.equal(panel.select('salvage',s),undefined);
    assert.ok(panel.confirm);
    panel.select('cancel',s);
    assert.equal(panel.confirm,undefined);
    panel.select('salvage',s);
    const c=panel.select('confirm',s);
    const before=JSON.stringify(s);
    assert.match(applyPartyAction(b,{...c,confirmed:false}),/确认/);
    assert.match(applyGear(b,c,()=>false),/失败/);
    assert.equal(JSON.stringify(b.inventory),before);
    assert.equal(applyPartyAction(b,c),'');
    assert.match(applyPartyAction(b,c),/变化/);
    assert.equal(s.auto.version,2);
    prepare(b,{quality:2});
    const p=ring(b).piece;
    s.stones=Number.MAX_SAFE_INTEGER;
    b.settle(50,0);
    assert.ok(s.items.includes(p));
    assert.equal(s.stones,Number.MAX_SAFE_INTEGER);
});
test('EQ01 四人队伍掉落只结算本人，重连不重复到账',()=>{
    const party=createParty(321);
    const inputs={};
    for(let i=1;i<=4;i++){
        const b=addMember(party,i,i%2?'剑士':'法师');
        b.level=23;b.shield=8000;
        b.inventory=example().inventory;
        inputs[i]={x:0,y:0};
    }
    const hero=party.members[1];
    prepare(hero,{quality:3});
    settings(hero,'salvage',true);
    ring(hero);ring(hero);
    const stones=hero.inventory.stones;
    tickParty(party,50,inputs);
    assert.equal(hero.inventory.stones,stones+2);
    assert.equal(party.members[2].inventory.auto,undefined);
    const restored=restoreParty(JSON.parse(JSON.stringify(party)));
    tickParty(restored,50,inputs);
    assert.equal(restored.members[1].inventory.stones,stones+2);
    assert.deepEqual(restored.members[1].inventory.auto,hero.inventory.auto);
});

