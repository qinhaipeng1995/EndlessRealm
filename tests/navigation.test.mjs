import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, centerOf } from '../shared/world.ts';
import { landmarkAt } from '../shared/landmarks.ts';
import {
    moveActor,
    safePoint,
    isWalkable,
    bridgeY,
    bridgeSlope,
    bridgeTarget,
    riverX,
    propAt,
    pathY,
} from '../shared/navigation.ts';

test('出生地、四向附近道路可用，溪水不可横穿，石桥和木桥连通两岸', () => {
    for (const seed of [0, 17, 206, 0xffffffff]) {
        const world = createWorld(seed);
        for (let i = -2; i <= 2; i++)
            for (let k = -3; k <= 3; k++) {
                const y = bridgeY(i, k),
                    x = riverX(seed, i, y),
                    slope = bridgeSlope(i, k);
                const a = { x: x - 64, y: y - slope * 64 };
                const b = { x: x + 64, y: y + slope * 64 };
                assert.ok(isWalkable(world, a) && isWalkable(world, b));
                assert.equal(pathY(x, k, seed), y);
                moveActor(world, a, 128, 128 * slope);
                assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6);
            }
        for (const y of [20, 350, 1000, -800]) {
            const x = riverX(seed, 0, y);
            assert.equal(isWalkable(world, { x, y }), false);
            const p = { x: x - 65, y };
            moveActor(world, p, 130, 0);
            assert.ok(isWalkable(world, p));
            assert.ok(p.x <= riverX(seed,0,p.y)-36);
        }
    }
});
test('负坐标地标、出生地和旧存档脱困，障碍物中心不可进入', () => {
    for (let seed = 0; seed < 12; seed++) {
        const w = createWorld(seed);
        for (let x = -10; x <= 10; x++)
            for (let y = -10; y <= 10; y++) {
                const item = landmarkAt(w, x, y);
                if (item)
                    assert.ok(
                        isWalkable(w, item),
                        JSON.stringify({ seed, item }),
                    );
                const p = propAt(w, x, y);
                if (!p?.radius) continue;
                assert.equal(isWalkable(w, p), false);
                const next = safePoint(w, p);
                assert.ok(isWalkable(w, next));
                assert.ok(Math.hypot(next.x - p.x, next.y - p.y) < 40);
            }
        assert.ok(isWalkable(w, centerOf(0, 0)));
        const p = { x: 30, y: 103 };
        moveActor(w, p, 0, 0);
        assert.ok(isWalkable(w, p));
        assert.deepEqual(safePoint(w, { x: NaN, y: 12 }), centerOf(0, 0));
    }
});
test('移动不穿入固体，斜向贴树可滑动，怪物可向桥口靠拢', () => {
    const w = createWorld(51);
    const p = { x: 5, y: 103 };
    moveActor(w, p, 14, 14);
    assert.ok(p.y > 112 && isWalkable(w, p));
    for (let i = 0; i < 200; i++) {
        moveActor(w, p, 17 * Math.cos(i * 0.01), 21 * Math.sin(i * 0.05));
        assert.ok(isWalkable(w, p));
    }
    const a = { x: 350, y: 345 },
        b = { x: 530, y: 345 };
    assert.notEqual(bridgeTarget(w, a, b), b);
    for (let i = 0; i < 500; i++) {
        const target = bridgeTarget(w, a, b);
        const d = Math.max(1, Math.hypot(a.x - target.x, a.y - target.y) / 4);
        moveActor(w, a, (target.x - a.x) / d, (target.y - a.y) / d);
        if (a.x === b.x && a.y === b.y) break;
    }
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 2);
});
test('从出生地洪泛验证多个种子的周边地标连通性', () => {
    const size = 235,
        half = (size - 1) / 2;
    for (const seed of [1, 17, 147, 2026]) {
        const world = createWorld(seed);
        const queue = [half + half * size],
            visited = new Uint8Array(size * size);
        visited[queue[0]] = 1;
        for (let k = 0; k < queue.length; k++) {
            const a = queue[k],
                x = a % size,
                y = Math.floor(a / size);
            for (const dest of [
                x > 0 ? a - 1 : -1,
                x < size - 1 ? a + 1 : -1,
                y > 0 ? a - size : -1,
                y < size - 1 ? a + size : -1,
            ]) {
                if (dest < 0 || visited[dest]) continue;
                const point = {
                    x: 195 + ((dest % size) - half) * 12,
                    y: 345 + (Math.floor(dest / size) - half) * 12,
                };
                if (isWalkable(world, point)) {
                    visited[dest] = 1;
                    queue.push(dest);
                }
            }
        }
        for (let x = -3; x <= 3; x++)
            for (let y = -3; y <= 3; y++) {
                const p = landmarkAt(world, x, y);
                if (!p) continue;
                const id =
                    half +
                    Math.round((p.x - 195) / 12) +
                    size * (half + Math.round((p.y - 345) / 12));
                assert.equal(visited[id], 1, JSON.stringify({ seed, p }));
            }
    }
});
