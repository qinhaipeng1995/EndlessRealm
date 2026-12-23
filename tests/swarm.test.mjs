import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { spreadSwarm } from '../shared/swarm.ts';
import { stepTeamWaves } from '../shared/waves.ts';
import { isWalkable } from '../shared/navigation.ts';
import { WAVES } from '../configs/waves.ts';

test('完全重合的敌人按编号确定性分开，不改索敌顺序和存档回放', () => {
    const b = new Battle('剑士', 42);
    for (const e of b.enemies) Object.assign(e, { x: 195, y: 345 });
    const copy = JSON.parse(JSON.stringify(b.enemies)).reverse();
    const ids = b.enemies.map((e) => e.id);
    for (let i = 0; i < 35; i++) {
        spreadSwarm(b.enemies, 50, b.world);
        spreadSwarm(copy, 50, b.world);
    }
    assert.deepEqual(
        b.enemies.map((e) => e.id),
        ids,
    );
    assert.deepEqual(copy.reverse(), b.enemies);
    for (const e of b.enemies) {
        assert.ok(isWalkable(b.world, e));
        assert.ok(
            b.enemies.every(
                (q) => q === e || Math.hypot(q.x - e.x, q.y - e.y) > 20,
            ),
        );
    }
});
test('首领、桥头、预警和冲锋落点不漂移，空帧不挪动', () => {
    const b = new Battle();
    const [boss, bridge, mark, dash] = b.enemies;
    boss.boss = true;
    bridge.via = { x: 200, y: 300 };
    mark.warning = { type: 'shot' };
    dash.strike = { type: 'dash' };
    for (const e of b.enemies) Object.assign(e, { x: 200, y: 300 });
    spreadSwarm(b.enemies, 0);
    assert.ok(b.enemies.every((e) => e.x === 200 && e.y === 300));
    spreadSwarm(b.enemies, 50);
    for (const e of [boss, bridge, mark, dash])
        assert.deepEqual([e.x, e.y], [200, 300]);
    assert.ok(b.enemies.some((e) => Math.hypot(e.x - 200, e.y - 300) > 0.1));
    for (const e of b.enemies)
        assert.ok(
            Math.hypot(e.x - 200, e.y - 300) <= WAVES.swarm.speed * 0.05 + 1e-8,
        );
});
test('两名玩家附近各自接触判定，同帧取最大伤害，后续事件过期', () => {
    const b = new Battle('剑士', 42);
    const ally = { x: 310, y: 345 };
    b.enemies.length = 3;
    for (const [i, e] of b.enemies.entries())
        Object.assign(e, { x: i === 2 ? 337 : 222, y: 345, basic:950,swing:{target:i===2?1:0,angle:Math.PI,left:50,total:260} });
    assert.deepEqual(stepTeamWaves(b, 50, [b.player, ally]), [6, 6]);
    assert.deepEqual(
        b.enemies.map((e) => e.strike.x),
        [195, 195, 310],
    );
    ally.x = 300;
    assert.equal(b.enemies[2].strike.x, 310);
    for (let i = 0; i < 5; i++)
        assert.deepEqual(stepTeamWaves(b, 50, [b.player, ally]), [0, 0]);
    assert.ok(b.enemies.every((e) => !e.strike));
});
test('首领多点攻击可落空，残留画面沿用锁定坐标，重载不重复扣血', () => {
    const b = new Battle('剑士', 42);
    b.enemies.length = 1;
    const e = b.enemies[0];
    Object.assign(e, {
        x: 195,
        y: 195,
        kind: 'elder',
        boss: true,
        cooldown: 900,
        warning: {
            left: 20,
            total: 1450,
            x: 100,
            y: 220,
            radius: 47,
            type: 'fault',
            extras: [{ x: 280, y: 220 }],
        },
    });
    assert.deepEqual(stepTeamWaves(b, 20, [b.player]), [0]);
    assert.deepEqual(e.strike.extras, [{ x: 280, y: 220 }]);
    const next = JSON.parse(JSON.stringify(b));
    assert.deepEqual(stepTeamWaves(next, 50, [{ x: 280, y: 220 }]), [0]);
    assert.equal(next.enemies[0].strike.left, 190);
});

test('满编怪潮经多步分散仍在可走区域且独立战区互不影响', () => {
    const b = new Battle('剑士', 42);
    const crowd = Array.from({ length: WAVES.maxCount }, (_, id) => ({
        ...b.enemies[0],
        id: id + 1,
        x: b.player.x,
        y: b.player.y,
    }));
    const other = structuredClone(crowd);
    for (let i = 0; i < 60; i++) {
        spreadSwarm(crowd, 50, b.world);
        spreadSwarm(b.enemies, 50, b.world);
        spreadSwarm(other, 50, b.world);
    }
    assert.deepEqual(crowd, other);
    assert.ok(crowd.every((e) => isWalkable(b.world, e)));
    assert.ok(new Set(crowd.map((e) => [e.x, e.y].join())).size > 120);
});
