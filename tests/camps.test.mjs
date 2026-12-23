import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle, distance } from '../shared/battle.ts';
import { movePlayer, isWalkable } from '../shared/navigation.ts';
import { createWorld, explore } from '../shared/world.ts';
import { navigator } from '../shared/route.ts';
import {
    nearbyCamp,
    campAt,
    acceptPatrol,
    advancePatrol,
    patrolInfo,
    turnIn,
    travel,
    reviveSpot,
} from '../shared/camps.ts';
function setup(seed = 93) {
    const b = new Battle();
    b.world = createWorld(seed);
    b.started = true;
    b.level = 10;
    b.player = { x: 94, y: 241 };
    return b;
}
test('初始隐藏营地，探索解锁，营地和任务点可走', () => {
    const b = setup();
    b.level = 1;
    assert.equal(nearbyCamp(b), null);
    explore(b.world, { x: 440, y: 380 });
    assert.equal(nearbyCamp(b).key, '0,0');
    for (let n = 0; n < 8; n++) {
        const w = createWorld(n);
        for (let x = -17; x <= 17; x++)
            for (let y = -17; y <= 17; y++) {
                const c = campAt(w, x, y);
                if (!c) continue;
                assert.ok(isWalkable(w, c));
                assert.deepEqual(c, campAt(createWorld(n), x, y));
            }
    }
});
test('委托双向过桥，离开金圈不计数，保存重载和重复领取', () => {
    for (let seed = 0; seed < 12; seed++) {
        const b = setup(seed);
        const direction = navigator();
        assert.ok(acceptPatrol(b));
        assert.ok(!acceptPatrol(b));
        const walk = () => {
            const to = patrolInfo(b.world).target;
            for (let n = 0; n < 600 && distance(b.player, to) > 22; n++) {
                const t = direction(b.world, b.player, to),
                    d = Math.max(1, distance(b.player, t));
                movePlayer(
                    b.world,
                    b.player,
                    ((t.x - b.player.x) * 6) / d,
                    ((t.y - b.player.y) * 6) / d,
                );
                explore(b.world, b.player);
            }
            assert.ok(
                distance(b.player, to) < 23,
                JSON.stringify({ seed, p: b.player, to }),
            );
        };
        walk();
        advancePatrol(b, 0);
        walk();
        advancePatrol(b, 0);
        const q = patrolInfo(b.world);
        assert.equal(q.stage, 2);
        assert.equal(q.kills, 0);
        b.player.x = q.target.x + 186;
        advancePatrol(b, 100);
        assert.equal(b.world.patrol.kills, 0);
        b.player = q.target;
        advancePatrol(b, q.goal);
        assert.equal(turnIn(b), false);
        b.world = JSON.parse(JSON.stringify(b.world));
        walk();
        assert.ok(turnIn(b));
        assert.equal(b.inventory.gold, q.gold);
        assert.equal(b.inventory.cards[q.card], 1);
        assert.equal(b.inventory.stones, q.stones);
        assert.ok(!turnIn(b));
        assert.ok(!acceptPatrol(b));
    }
});
test('营地传送仅限已探索区域，首领封锁，快速往返不刷新保护', () => {
    const b = setup(),
        w = b.world;
    assert.equal(travel(b, '2,0'), false);
    explore(w, campAt(w, 2, 0));
    b.waves.phase = 'boss';
    assert.equal(travel(b, '2,0'), false);
    b.waves.phase = 'fight';
    assert.ok(travel(b, '2,0'));
    assert.equal(nearbyCamp(b).key, '2,0');
    b.shield = 350;
    assert.ok(travel(b, '0,0'));
    assert.equal(b.shield, 350);
});
test('复活优先排除敌人、远区及遗失箱，倒地不清空委托', () => {
    const b = setup(),
        w = b.world;
    const c = campAt(w, 2, 0);
    explore(w, c);
    b.enemies = [];
    assert.ok(acceptPatrol(b));
    assert.equal(reviveSpot(b, () => 0.999).x, c.x);
    b.level = 1;
    assert.notEqual(reviveSpot(b, () => 0.999).x, c.x);
    b.level = 10;
    b.lost.chests.push({ ...c, id: 1, items: [], stones: 3 });
    assert.notEqual(reviveSpot(b, () => 0.999).x, c.x);
    b.hp = 0;
    b.revive();
    assert.ok(w.patrol);
});
