import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLost, onDeath, recover, restoreLost } from '../shared/lost.ts';
import { createDrops, spawnDrops } from '../shared/drops.ts';
import {
    createGear,
    bagSize,
    rollLoot,
    transact,
} from '../shared/equipment.ts';

const origin = { x: 0, y: 0 };
const far = { x: 312, y: 415 };
function supply(s, n) {
    for (let i = 0; i < n; i++) s.items.push(rollLoot(s, 10, true, () => 0.2));
}
function assets(s, l) {
    return {
        items: [...s.items, ...l.chests.flatMap((c) => c.items)]
            .map((p) => JSON.stringify(p))
            .sort(),
        stones: s.stones + l.chests.reduce((n, c) => n + c.stones, 0),
        gold: s.gold,
        worn: [...s.worn],
    };
}
test('死亡只扣除符合条件的背包物品，重连不会重复扣除或找回', () => {
    const s = createGear(true, false),
        l = createLost();
    supply(s, 11);
    transact(s, 10, s.revision, 2, 'toggle');
    s.stones = 99;
    const before = assets(s, l);
    const message = onDeath(l, s, origin, () => 0);
    assert.equal(l.chests[0].items.length, 3);
    assert.equal(l.chests[0].stones, 19);
    assert.ok(s.items.some((p) => p.id === 1));
    assert.ok(s.items.some((p) => p.id === 2));
    assert.deepEqual(assets(s, l), before);
    const restored = restoreLost(
        JSON.parse(JSON.stringify(l)),
        s,
        createDrops(),
    );
    assert.equal(onDeath(restored, s, origin), message);
    assert.equal(restored.chests.length, 1);
    assert.equal(recover(restored, s, far), undefined);
    assert.ok(recover(restored, s, origin));
    assert.equal(recover(restored, s, origin), undefined);
    assert.deepEqual(assets(s, restored), before);
    assert.equal(restored.chests.length, 0);
});
test('多次死亡只保留最近三箱，最早内容合并至最新箱', () => {
    const s = createGear(true, true),
        l = createLost();
    supply(s, 40);
    const before = assets(s, l);
    for (let i = 0; i < 4; i++) {
        onDeath(l, s, { x: -100 * i, y: 0 });
        recover(l, s, far);
    }
    assert.deepEqual(
        l.chests.map((c) => c.id),
        [2, 3, 4],
    );
    assert.equal(l.chests[2].x, -300);
    assert.deepEqual(assets(s, l), before);
    for (let i = 1; i <= 3; i++) recover(l, s, { x: -100 * i, y: 0 });
    assert.equal(l.chests.length, 0);
    assert.deepEqual(assets(s, l), before);
});
test('满包允许返还石头，余件可分批找回且不重复', () => {
    const s = createGear(true, true),
        l = createLost();
    supply(s, 40);
    onDeath(l, s, origin);
    supply(s, 12);
    const before = assets(s, l);
    assert.match(recover(l, s, origin), /其余/);
    assert.equal(l.chests[0].stones, 0);
    assert.equal(recover(l, s, origin), undefined);
    assert.deepEqual(assets(s, l), before);
    const available = s.items.find((p) => p.id !== 1);
    transact(s, 10, s.revision, available.id, 'salvage');
    const next = assets(s, l);
    assert.ok(recover(l, s, origin));
    assert.equal(l.chests[0].items.length, 11);
    assert.equal(bagSize(s), 40);
    assert.deepEqual(assets(s, l), next);
});
test('兼容旧档，拒绝装备跨背包、地面、宝箱复制和无效位置', () => {
    const s = createGear(true, true),
        l = createLost(),
        d = createDrops();
    assert.deepEqual(restoreLost(undefined, s, d), l);
    onDeath(l, s, origin);
    assert.equal(l.chests.length, 0);
    recover(l, s, far);
    supply(s, 10);
    // 本用例需要一件落地成品。随机到神器及以上会转为装备胚，无法构造重复编号。
    spawnDrops(d, s, 10, true, 0, 0, 1, () => 0);
    onDeath(l, s, origin);
    const c = l.chests[0];
    c.items.push(s.items[2]);
    assert.throws(() => restoreLost(l, s, d));
    c.items.pop();
    c.items.push(Object.values(d.cells['0,0']).find((i) => i.piece).piece);
    assert.throws(() => restoreLost(l, s, d));
    c.items.pop();
    c.x = NaN;
    assert.throws(() => restoreLost(l, s, d));
});
