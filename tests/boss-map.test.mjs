import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldMap } from '../client/mini/map.ts';
import { Battle } from '../shared/battle.ts';
import { centerOf } from '../shared/world.ts';
import { createGear } from '../shared/equipment.ts';
import { createDrops, restoreDrops, tickDrops } from '../shared/drops.ts';

function sample() {
    const b = new Battle('剑士', 42);
    b.started = true;
    b.level = 10;
    b.inventory.next = 10;
    b.world.explored['-8,1'] = true;
    const raw = createDrops();
    const base = createGear(true).items[0];
    for (const [id, pos, boss, quality] of [
        [1, centerOf(-8, 1), 'queen', 4],
        [2, centerOf(11, 1), 'king', 5],
        [3, centerOf(-8, 1), undefined, 5],
        [4, { x: 300, y: 345 }, undefined, 4],
        [5, { x: 75, y: 345 }, 'elder', 5],
    ]) {
        const key = Math.floor(pos.x / 160) + ',' + Math.floor(pos.y / 160);
        (raw.cells[key] ??= {})[id] = {
            id,
            ...pos,
            boss,
            xp: 0,
            piece: { ...base, id: id + 4, quality },
        };
        raw.next++;
    }
    b.drops = restoreDrops(raw, b.inventory);
    return b;
}
test('首领掉落按装备编号居中，仅列出本人已探索区及附近普通装备', () => {
    const b = sample();
    const map = new WorldMap(b);
    assert.deepEqual(
        map.loot.map((d) => d.piece.id),
        [9, 5, 8],
    );
    assert.equal(map.focusBoss(b, 6), false);
    assert.equal(map.focusBoss(b, 8), false);
    assert.equal(map.focusBoss(b, 5), true);
    const { x, y } = centerOf(-8, 1);
    assert.deepEqual(map.project({ x, y }), { x: 195, y: 238 });
    assert.deepEqual(map.start(267, 632, b), { target: { x, y, dropId: 1, pieceId: 5 } });
    const labels = [];
    const pen = new Proxy(
        {
            fillText: (t) => labels.push(t),
            createLinearGradient: () => ({ addColorStop() {} }),
        },
        {
            get: (o, k) => o[k] ?? (() => {}),
        },
    );
    map.draw(pen, b);
    assert.ok(labels.some((s) => s.includes('星芒女王掉落')));
    b.drops = createDrops();
    assert.equal(map.start(267, 632, b), undefined);
    assert.equal(map.focusBoss(b, 5), false);
});
test('点击地图皇冠可选择装备，实际拾取后不能再导航到该物', () => {
    const b = sample(),
        map = new WorldMap(b);
    const pos = { x: 75, y: 345 };
    const { x, y } = map.project(pos);
    map.start(x, y - 21, b);
    map.end(x, y - 21, b);
    assert.equal(map.selectedDrop.piece.id, 9);
    assert.deepEqual(map.start(267, 632, b), { target: { ...pos, dropId: 5, pieceId: 9 } });
    tickDrops(b.drops, b.inventory, pos, 50);
    assert.equal(map.focusBoss(b, 9), false);
    assert.ok(map.focusBoss(b, 5));
});
