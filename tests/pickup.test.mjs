import {legacyDrop} from './fbFixtures.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { RecentGear } from '../client/pickup.ts';
import { createGear, awardGear, bagSize } from '../shared/equipment.ts';
import { nearbyDrops, tickDrops } from '../shared/drops.ts';
function setup() {
    const b = new Battle();
    b.level = 12;
    b.started = true;
    b.inventory = createGear(true, true);
    b.inventory.auto = { version: 2, wear: 0, salvage: 0 }; // 旧版拾取顺序与未读验证
    return b;
}
function drop(b, roll, x = 0) {
    legacyDrop(
        b.drops,
        b.inventory,
        12,
        true,
        b.player.x + x,
        b.player.y,
        1,
        () => roll,
    );
}
test('最后一格优先同一步抵达的史诗，其余留地且经验独立结算', () => {
    const b = setup(),
        s = b.inventory;
    for (let i = 0; i < 39; i++) awardGear(s, 12, true, () => 0);
    drop(b, 0);
    drop(b, 0.9999);
    const high = nearbyDrops(b.drops, b.player).find(
        (v) => v.piece?.quality === 5,
    ).piece;
    const r = tickDrops(b.drops, s, b.player, 50);
    assert.equal(bagSize(s), 40);
    assert.deepEqual(r.picked, [high.id]);
    assert.equal(r.xp, 2);
    assert.equal(nearbyDrops(b.drops, b.player)[0].piece.quality, 2);
    assert.match(r.labels.at(-1), /背包已满/);
});
test('较远的史诗不能占位，满包保留地面物且无虚假装备通知', () => {
    const b = setup(),
        s = b.inventory;
    for (let i = 0; i < 39; i++) awardGear(s, 12, true, () => 0);
    drop(b, 0.9999, 64);
    drop(b, 0);
    b.settle(50, 0);
    assert.equal(s.items.at(-1).quality, 2);
    assert.equal(
        nearbyDrops(b.drops, b.player).find((v) => v.piece).piece.quality,
        5,
    );
    assert.deepEqual(
        b.effects.filter((f) => f.pieceId).map((f) => f.pieceId),
        [s.items.at(-1).id],
    );
});
test('多件装备合并提示，先看史诗，再查看其余件，重连和换房不重播', () => {
    const b = setup(),
        tray = new RecentGear();
    drop(b, 0.9999);
    drop(b, 0);
    b.settle(50, 0);
    const before = JSON.stringify(b.inventory);
    assert.equal(tray.observe(b).quality, 5);
    assert.equal(tray.ids.size, 2);
    const first = tray.open(b);
    assert.equal(first.focus, 2);
    first.read(2);
    assert.equal(tray.open(b).focus, 3);
    assert.equal(JSON.stringify(b.inventory), before);
    b.inventory.revision++;
    b.effects = structuredClone(b.effects);
    assert.equal(tray.observe(b), undefined);
    assert.equal(tray.ids.size, 1);
    tray.observe(b, true);
    assert.equal(tray.ids.size, 0);
    assert.equal(tray.open(b), undefined);
    drop(b, 0);
    b.settle(50, 0);
    assert.equal(tray.observe(b).id, 4);
    b.hp = 0;
    tray.observe(b);
    assert.equal(tray.ids.size, 0);
});
