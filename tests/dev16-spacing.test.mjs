import test from 'node:test';
import assert from 'node:assert/strict';
import { spreadSwarm } from '../shared/swarm.ts';
import { WAVES } from '../configs/waves.ts';
import { createWorld } from '../shared/world.ts';
import { isWalkable } from '../shared/navigation.ts';

const jelly = (id, x, y) => ({ id, x, y, hp: 1, kind: 'jelly' });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('跨负坐标格按半径和避让，精英、首领优先于原怪种', () => {
    for (const [trait, radius] of [
        [{}, 14],
        [{ kind: 'ram' }, 17],
        [{ kind: 'sprinter' }, 15],
        [{ kind: 'shell' }, 22],
        [{ elite: true }, 25],
        [{ elite: true, boss: true }, 38],
    ]) {
        const a = { ...jelly(1, -76 - radius, -76), ...trait };
        const b = jelly(2, -76 + 12, -76);
        a.via = b.via = { x: -76, y: 0 };
        spreadSwarm([a, b], 50);
        assert.equal(gap(a, b), radius + 14);
        if (trait.boss) assert.equal(a.x, -76 - radius);
    }
});

test('远程蓄力不移位，三轮共用单步预算，死亡怪物不参与', () => {
    const a = { ...jelly(1, 0, 0), cast: { angle: 0, left: 400 } };
    const b = jelly(2, 0, 0);
    const c = { ...jelly(3, 0, 0), hp: 0 };
    for (let tick = 0; tick < 20; tick++) {
        const old = { ...b };
        spreadSwarm([a, b, c], 16);
        assert.ok(gap(b, old) <= WAVES.swarm.speed * 0.016 + 1e-8);
    }
    assert.equal(gap(a, c), 0);
    assert.ok(Math.abs(gap(a, b) - 44) < 1e-6);
});

test('开阔地果冻按可见宽度错开，窄桥保留原脚底半径', () => {
    const a = jelly(1, 0, 0), b = jelly(2, 28, 0);
    spreadSwarm([a, b], 50);
    // 侧向分流会令实际间距略大于轮廓直径。
    assert.ok(gap(a, b) >= 44 && gap(a, b) <= 47);
    assert.equal(WAVES.swarm.radius.jelly, 14);
});

test('多只怪寻同一座桥时保留过桥目标，脚底不进水', () => {
    const world = createWorld(42);
    const via = { x: 401, y: 43.1 };
    const group = Array.from({ length: 4 }, (_, i) => ({
        ...jelly(i, 331, 90), via,
    }));
    for (let tick = 0; tick < 40; tick++) {
        spreadSwarm(group, 50, world);
        assert.ok(group.every((e) => e.via === via && isWalkable(world, e)));
    }
    assert.ok(group.every((a) => group.every((b) => a === b || gap(a, b) >= 20)));
});

test('持续正面追击时，长纵队受挤压后向侧面分流', () => {
    const group = Array.from({ length: 18 }, (_, i) => jelly(i, 26 + i * 28, 0));
    for (let tick = 0; tick < 200; tick++) {
        for (const e of group) {
            const d = Math.max(Math.hypot(e.x, e.y), 26);
            const scale = Math.min(3.5, d - 26) / d;
            e.x -= e.x * scale;
            e.y -= e.y * scale;
        }
        spreadSwarm(group, 50);
    }
    assert.ok(group.some((e) => e.y > 28) && group.some((e) => e.y < -28));
    assert.ok(group.every((a) => group.every((b) => a === b || gap(a, b) >= 20)));
});
