import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { campAt, travel } from '../shared/camps.ts';
import { createWorld } from '../shared/world.ts';
import {
    playerOpen,
    movePlayer,
    bridgeSlope,
    riverX,
    bridgeY,
    safePlayer,
    propAt,
    safePoint,
    surface,
    deck,
} from '../shared/navigation.ts';
const seeds = [0, 17, 51, 206, 2026, 4294967295];
function walk(w, p, dx, dy, n) {
    assert.ok(playerOpen(w, p), JSON.stringify(p));
    for (let j = 0; j < n; j++) {
        const { x, y } = p;
        movePlayer(w, p, dx, dy);
        assert.ok(playerOpen(w, p));
        assert.ok(Math.hypot(x - p.x, y - p.y) <= Math.hypot(dx, dy) + 1e-7);
        const fy = p.y + 28;
        if (
            Math.abs(p.x - riverX(w.seed, 2 * Math.round((p.x - 390) / 2340), fy)) <
            35
        )
            assert.ok(deck(w.seed, p.x, fy));
    }
}
test('双向斜走、水平偏轴过桥，单步不超速', () => {
    for (const seed of seeds) {
        const w = createWorld(seed);
        for (const d of [-1, 1]) {
            for (const dy of [0, -1]) {
                const p = d === 1 ? { x: 250, y: 120 } : { x: 412, y: 60 };
                walk(w, p, 3 * d, dy * d, 60);
                assert.ok((p.x - 331) * d > 65, JSON.stringify(p));
            }
            for (let i = -2; i <= 2; i++)
                for (let k = -3; k <= 3; k++) {
                    const y = bridgeY(i, k),
                        x = riverX(seed, i, y),
                        s = bridgeSlope(i, k);
                    const p = { x: x - 64 * d, y: y - 28 - s * 64 * d };
                    walk(w, p, 2 * d, s * 2 * d, 64);
                    assert.ok(
                        Math.abs(p.x - x - 64 * d) < 0.001,
                        JSON.stringify({ seed, i, k, p }),
                    );
                }
        }
    }
});
test('旧花丛与空地、装饰中心、实体、掉落吸附距离和两岸', () => {
    for (const seed of seeds) {
        const w = createWorld(seed);
        for (const [x, y] of [
            [358, 561],
            [337, 516],
        ])
            assert.equal(surface(w, x, y), 0);
        for (let i = -16; i <= 16; i++)
            for (let j = -16; j <= 16; j++) {
                const a = propAt(w, i, j);
                if (a) assert.equal(surface(w, a.x, a.y) === 1, !!a.radius);
                const drop = safePoint(w, { x: i * 67, y: j * 78 });
                const q = safePlayer(w, drop);
                assert.ok(
                    playerOpen(w, q) &&
                        Math.hypot(q.x - drop.x, q.y - drop.y) < 72,
                );
            }
        for (const d of [-1, 1]) {
            const p = { x: riverX(seed, 0, 350) - 65 * d, y: 322 };
            walk(w, p, 3 * d, 0, 45);
            assert.ok((p.x - riverX(seed, 0, p.y + 28)) * d <= -36);
        }
    }
});
test('两职业连续跨区往返', () => {
    for (const job of ['剑士', '法师'])
        for (const seed of seeds) {
            const b = new Battle(job, seed);
            b.started = true;
            b.level = 10;
            b.player = campAt(b.world, 0, 0);
            for (const i of [2, -2, 0, 2, 0]) {
                const camp = campAt(b.world, i, 0);
                b.world.explored[camp.key] = true;
                assert.ok(travel(b, camp.key));
                assert.ok(playerOpen(b.world, b.player));
            }
        }
});
