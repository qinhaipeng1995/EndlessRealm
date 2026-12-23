import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    createParty,
    addMember,
    tickParty,
    restoreParty,
    TEAM,
} from '../shared/party.ts';
import { nearbyDrops } from '../shared/drops.ts';
import { createGear } from '../shared/equipment.ts';
const idle = { x: 0, y: 0 };
const pair = { 1: idle, 2: idle };
const helping = { 1: idle, 2: { ...idle, rescue: true } };
function setup() {
    const p = createParty(123),
        a = addMember(p, 1, '剑士'),
        b = addMember(p, 2, '法师');
    a.enemies.length = 1;
    Object.assign(a.enemies[0], {
        kind: 'jelly',
        x: 195,
        y: 346,
        hp: 999,
        max: 999,
        cooldown: 0,
    });
    b.player = { x: 245, y: 345 };
    return { a, b, p };
}
function down() {
    const { a, b, p } = setup();
    a.inventory.stones = 30;
    a.hp = 1;
    b.shield = 20000;
    Object.assign(a.enemies[0],{x:169,y:345,swing:{target:1,angle:0,left:50,total:260}});
    tickParty(p, 50, pair);
    assert.equal(a.hp, 0);
    assert.equal(a.downMs, TEAM.down);
    assert.equal(a.lost.chests.length, 0);
    a.enemies.length = 0;
    return { a, b, p };
}
test('四席、无输入冻结、单次推进与创建者离线', () => {
    const { a, b, p } = setup();
    addMember(p, 3, '剑士');
    addMember(p, 4, '法师');
    assert.throws(() => addMember(p, 5, '剑士'));
    assert.strictEqual(addMember(p, 1, '法师'), a);
    const before = JSON.stringify(p);
    tickParty(p, 50, {});
    assert.equal(JSON.stringify(p), before);
    const time = a.waves.left;
    tickParty(p, 50, { ...pair, 3: idle, 4: idle });
    assert.equal(a.waves.left, time - 50);
    b.player = { x: 500, y: 325 };
    tickParty(p, 50, { 2: idle });
    assert.equal(a.timer, 50);
    assert.equal(b.timer, 100);
    assert.equal(a.world.explored['1,0'], true);
    assert.equal(p.tick, 2);
    assert.equal(b.world.seed, p.seed);
});
test('近战只伤最近玩家，锁定范围命中所有圈内玩家', () => {
    const { a, b, p } = setup();
    const e = a.enemies[0];
    Object.assign(e, b.player,{x:b.player.x+26,swing:{target:2,angle:Math.PI,left:50,total:260}});
    tickParty(p, 50, pair);
    assert.ok(b.hp < b.maxHealth);
    assert.equal(a.hp, a.maxHealth);
    b.hurt = 0;
    const old = b.hp;
    e.warning = {
        x: a.player.x,
        y: a.player.y,
        left: 50,
        total: 1000,
        radius: 65,
        type: 'slam',
    };
    tickParty(p, 50, pair);
    assert.ok(a.hp < a.maxHealth && b.hp < old);
});
test('合作同击只击杀一次，掉落独立，拾取互不影响，远处成员无收益', () => {
    const { p, a, b } = setup();
    const c = addMember(p, 3, '法师');
    c.player = { x: 1000, y: 300 };
    a.level = b.level = c.level = 3;
    a.enemies[0].hp = 1;
    a.enemies[0].x = 275;
    a.pending = b.pending = { id: a.enemies[0].id, left: 0, angle: 0 };
    tickParty(p, 20, { ...pair, 3: idle });
    assert.equal(a.kills + b.kills, 1);
    assert.equal(a.enemies.length, 0);
    assert.strictEqual(a.enemies, b.enemies);
    assert.equal(a.inventory.kills, 1);
    assert.equal(b.inventory.kills, 1);
    assert.equal(c.inventory.kills, 0);
    assert.notStrictEqual(a.drops, b.drops);
    assert.equal(nearbyDrops(a.drops, a.player).length, 2);
    tickParty(p, 120, pair);
    assert.equal(a.inventory.items.length, 0);
    assert.equal(b.inventory.items.length, 1);
    assert.equal(b.xp, 1);
    a.player = { x: 275, y: 345 };
    tickParty(p, 150, pair);
    assert.equal(a.inventory.items.length, 1);
    assert.equal(a.xp, 1);
    assert.notStrictEqual(a.inventory.items[0], b.inventory.items[0]);
});
test('救援需持续 3 秒，松开或离开范围重计，跨存档不中断', () => {
    let { a, b, p } = down();
    a.revive();
    assert.equal(a.hp, 0);
    tickParty(p, 1000, helping);
    assert.equal(a.rescueMs, 1000);
    tickParty(p, 50, pair);
    assert.equal(a.rescueMs, 0);
    tickParty(p, 1000, helping);
    b.player.x = 410;
    tickParty(p, 50, helping);
    assert.equal(a.rescueMs, 0);
    b.player.x = 240;
    tickParty(p, 1800, helping);
    p = restoreParty(JSON.parse(JSON.stringify(p)));
    a = p.members[1];
    b = p.members[2];
    assert.strictEqual(a.enemies, b.enemies);
    assert.strictEqual(a.world.explored, b.world.explored);
    assert.equal(a.rescuerSeat, 2);
    tickParty(p, 1199, helping);
    assert.equal(a.hp, 0);
    tickParty(p, 1, helping);
    assert.equal(a.hp, a.maxHealth / 2);
    assert.equal(a.shield, TEAM.shield);
    assert.equal(a.inventory.stones, 30);
    assert.equal(a.lost.chests.length, 0);
});
test('超时扣除一次，重连不重复，独自作战时直接结算', () => {
    const { a, b, p } = down();
    tickParty(p, 14999, pair);
    assert.equal(a.inventory.stones, 30);
    tickParty(p, 1, pair);
    assert.equal(a.inventory.stones, 24);
    assert.equal(a.lost.chests.length, 1);
    const restored = restoreParty(JSON.parse(JSON.stringify(p)));
    tickParty(restored, 200, pair);
    assert.equal(restored.members[1].inventory.stones, 24);
    restored.members[1].revive();
    assert.ok(restored.members[1].hp);
    const solo = setup();
    solo.a.hp = 1;
    Object.assign(solo.a.enemies[0],{x:169,y:345,swing:{target:1,angle:0,left:20,total:260}});
    solo.a.inventory.stones = 30;
    tickParty(solo.p, 20, { 1: idle });
    assert.equal(solo.a.downMs, 0);
    assert.equal(solo.a.inventory.stones, 24);
});
test('拒绝重复资产、越界和错误种子', () => {
    const { p, a } = setup();
    a.inventory = createGear(true, true);
    a.inventory.items.push(a.inventory.items[0]);
    assert.throws(() => restoreParty(p));
    assert.throws(() => addMember(p, -1, '剑士'));
    assert.throws(() => createParty(NaN));
});
