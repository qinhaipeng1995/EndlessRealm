import { test } from 'node:test';
import { Battle } from '../shared/battle.ts';
import assert from 'node:assert/strict';
import { createWorld, centerOf, regionAt } from '../shared/world.ts';
import { landmarkAt, collectLandmark } from '../shared/landmarks.ts';
test('中心不出现地标，相邻必有，外圈依种子生成且不越界', () => {
    const w = createWorld(102);
    assert.equal(landmarkAt(w, 0, 0), undefined);
    let total = 0;
    for (let x = -8; x <= 8; x++)
        for (let y = -8; y <= 8; y++) {
            const a = landmarkAt(w, x, y);
            if (Math.max(Math.abs(x), Math.abs(y)) === 1) assert.ok(a);
            assert.deepEqual(a, landmarkAt(createWorld(w.seed), x, y));
            if (!a) continue;
            total++;
            const { cx, cy } = regionAt(w, a);
            assert.deepEqual([cx, cy], [x, y]);
        }
    assert.ok(total > 8 && total < 288);
});
test('一次性宝箱、旧档兼容、世界隔离、到达自动清导航', () => {
    const w = createWorld(6),
        item = landmarkAt(w, -1, 0);
    w.waypoint = { x: item.x, y: item.y };
    assert.equal(collectLandmark(w, centerOf(0, 0)), undefined);
    assert.equal(collectLandmark(w, { x: item.x + 33, y: item.y }), undefined);
    const reward = collectLandmark(w, item);
    assert.ok(reward.gold > 0 && reward.stones > 0 && !reward.heal);
    assert.equal(w.waypoint, undefined);
    assert.equal(
        collectLandmark(JSON.parse(JSON.stringify(w)), item),
        undefined,
    );
    assert.ok(collectLandmark(createWorld(6), item));
});
test('满血不消耗治愈泉，缺血可用一次', () => {
    const w = createWorld(0),
        item = landmarkAt(w, 0, -1);
    assert.equal(collectLandmark(w, item, false), undefined);
    assert.ok(collectLandmark(w, item, true).heal > 0);
    assert.equal(collectLandmark(w, item), undefined);
});

test('找回遗物与开启地标同帧各有回执，物品不会重复发放', () => {
    const b = new Battle('剑士', 2026);
    b.started = true;
    const { x, y } = landmarkAt(b.world, -1, 0);
    const original = b.inventory.stones;
    b.player = { x, y };
    b.lost.next = 2;
    b.lost.chests.push({ id: 1, x, y, stones: 6, items: [] });
    b.step(20, { x: 0, y: 0 });
    const labels = b.effects
        .filter((e) => e.kind === 'loot')
        .map((e) => e.label);
    assert.equal(labels.length, 2);
    assert.match(labels[0], /找回.*强化石 × 6/);
    assert.match(labels[1], /金币.*强化石/);
    assert.equal(b.inventory.stones, original + 7);
    assert.equal(b.lost.chests.length, 0);
    b.step(20, { x: 0, y: 0 });
    assert.equal(b.inventory.stones, original + 7);
});
