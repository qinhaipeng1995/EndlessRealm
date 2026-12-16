import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    createWorld,
    explore,
    centerOf,
    regionAt,
    BIOMES,
} from '../shared/world.ts';

test('晨曦谷初屏与区块边界覆盖负数', () => {
    const w = createWorld(2);
    for (const x of [-1, 0, 1])
        for (const y of [-1, 0, 1]) {
            const r = regionAt(w, centerOf(x, y));
            assert.deepEqual([r.cx, r.cy, r.name], [x, y, '晨曦谷']);
        }
    for (const [x, y, cx, cy] of [
        [0, 150, 0, 0],
        [-0.1, 149, -1, -1],
        [-390, -240, -1, -1],
        [-390.1, -241, -2, -2],
        [390, 540, 1, 1],
    ]) {
        const r = regionAt(w, { x, y });
        assert.deepEqual([r.cx, r.cy], [cx, cy]);
    }
});
test('相同种子与坐标生成相同区域，远处危险递增，过渡区受种子影响', () => {
    const w = createWorld(19);
    const names = new Set(),
        variants = new Set();
    for (let i = 1; i <= 30; i++) {
        const p = centerOf(-i, 0);
        const r = regionAt(w, p);
        assert.deepEqual(r, regionAt(createWorld(19), p));
        assert.equal(r.danger, i);
        names.add(r.name);
        variants.add(regionAt(createWorld(i), centerOf(3, 0)).index);
    }
    assert.equal(names.size, BIOMES.length);
    assert.equal(variants.size, 2);
});
test('只开已到达区块，世界互不影响，存档保留导航与探索', () => {
    const a = createWorld(1),
        b = createWorld(1);
    assert.equal(explore(a, centerOf(0, 0)), false);
    assert.equal(explore(a, centerOf(-2, 7)), true);
    assert.equal(explore(a, centerOf(-2, 7)), false);
    a.waypoint = centerOf(-90, 20);
    assert.deepEqual(Object.keys(a.explored), ['0,0', '-2,7']);
    assert.deepEqual(Object.keys(b.explored), ['0,0']);
    assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
});
