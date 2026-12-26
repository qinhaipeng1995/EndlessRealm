import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { regionAt, explore, createWorld, centerOf } from '../shared/world.ts';
import { reviveCamp, campLanding, campAt, nearbyCamp } from '../shared/camps.ts';
import { landmarkAt } from '../shared/landmarks.ts';
import { playerOpen, surface } from '../shared/navigation.ts';
import { baseAt, foot } from '../shared/boundaries.ts';
import { playerFront } from '../shared/fronts.ts';
import { createParty, addMember, restoreParty } from '../shared/party.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { localAction } from '../client/mini/visit.ts';
import { createGear, rollLoot, restoreGear } from '../shared/equipment.ts';
import { spawnDrops, nearbyDrops } from '../shared/drops.ts';
import { MAP_PROGRESS as C, mapTier, rewardRate } from '../configs/mapProgress.ts';

const idle = { x: 0, y: 0 };
const area = (b) => regionAt(b.world, b.player).index;
function low(level = 20, left = 5500) {
    const b = new Battle('剑士', 793);
    b.started = true;
    b.level = level;
    b.front = '0,0';
    b.shield = 50000;
    b.enemies = [];
    b.waves.batch = 20;
    b.waves.left = left;
    return b;
}
function advance(b, n, rate = 1, commit) {
    for (let i = 0; i < n; i++) b.step(50, idle, 50, rate, commit);
}
test('MAP01 六门槛前后、满级，手选出生点和绑定不被自动覆盖', () => {
    for (const [i, level] of C.levels.entries()) {
        assert.equal(mapTier(level), i);
        if (i) assert.equal(mapTier(level - 1), i - 1);
        const b = low(level),
            c = campAt(b.world, 2, 0);
        explore(b.world, c);
        b.world.boundCamp = c.key;
        b.hp = 0;
        assert.ok(b.revive());
        assert.equal(area(b), i);
        assert.equal(b.shield, 8000);
        assert.equal(b.world.boundCamp, c.key);
        assert.ok(nearbyCamp(b));
        b.hp = 0;
        assert.ok(b.revive(false, undefined, true));
        assert.equal(nearbyCamp(b).key, c.key);
        b.hp = 0;
        assert.ok(b.revive(true));
        assert.equal(area(b), 0);
    }
    assert.equal(mapTier(100), 6);
});
test('MAP01 固定入口覆盖 2048 个种子 × 七档，预览不代开，安全且至少一条出营路线', () => {
    const b = low();
    for (let seed = 1; seed <= 2048; seed++) {
        b.world = createWorld(seed);
        const before = JSON.stringify(b.world);
        for (const [tier, level] of C.levels.entries()) {
            b.level = level;
            const c = reviveCamp(b),
                q = campLanding(b, c);
            const at = seed + '/' + tier;
            assert.equal(regionAt(b.world, q).index, tier, at);
            assert.equal(regionAt(b.world, foot(q)).index, tier, at);
            assert.equal(baseAt(b.world, foot(q))?.key, c.key, at);
            assert.ok(playerOpen(b.world, q), at);
            assert.equal(surface(b.world, q.x, foot(q).y), 0, at);
            const mark = landmarkAt(b.world, c.cx, c.cy);
            if (mark) assert.ok(Math.hypot(q.x - mark.x, q.y - mark.y) > 32, at);
            let exit = false;
            for (let j = 0; j < 12 && !exit; j++)
                for (let d = 8; d <= 224; d += 8) {
                    const p = {
                        x: q.x + d * Math.cos((j * Math.PI) / 6),
                        y: q.y + d * Math.sin((j * Math.PI) / 6),
                    };
                    if (!playerOpen(b.world, p)) break;
                    if (!baseAt(b.world, foot(p))) {
                        exit = true;
                        break;
                    }
                }
            assert.ok(exit, at);
            assert.deepEqual(reviveCamp(b), c);
        }
        assert.equal(JSON.stringify(b.world), before);
    }
});
test('MAP01 1/2/3 倍速波尾给足五秒，过档只迁移一次，保留旧区和未领物品', () => {
    for (const rate of [1, 2, 3]) {
        const b = low(100, 5500 * rate);
        let writes = 0;
        const commit = () =>
            assert.equal(
                localAction(b, { type: 'advanceMap' }, () => ++writes === 1),
                '',
            );
        advance(b, 10 * rate, rate, commit);
        assert.equal(b.route.left, 5000);
        advance(b, 100 * rate - 1, rate, commit);
        assert.equal(area(b), 0);
        advance(b, 1, rate, commit);
        assert.equal(area(b), 6);
        assert.ok(nearbyCamp(b));
        assert.equal(b.resting['0,0'].waves.phase, 'rest');
        assert.equal(b.wave, 1);
        assert.equal(Object.keys(b.world.explored).length, 2);
        assert.equal(writes, 1);
        assert.ok(applyPartyAction(b, { type: 'advanceMap' }));
    }
});
test('MAP01 延迟只能用一次，写盘失败和延迟后重读均不误传送', () => {
    const b = low();
    advance(b, 15);
    const cmd = { type: 'postpone' };
    assert.match(
        localAction(b, cmd, () => false),
        /保存失败/,
    );
    assert.equal(b.route.delayed, undefined);
    assert.equal(
        localAction(b, cmd, () => true),
        '',
    );
    const resumed = Object.assign(new Battle(), JSON.parse(JSON.stringify(b)));
    advance(resumed, 95);
    assert.equal(area(resumed), 0);
    resumed.wave++;
    Object.assign(resumed.waves, { wave: resumed.wave, phase: 'fight', left: 5500 });
    advance(resumed, 14);
    assert.ok(localAction(resumed, cmd, () => true));
    advance(resumed, 96);
    assert.equal(area(resumed), 2);
    const fail = low();
    advance(fail, 110, 1, () =>
        assert.match(
            localAction(fail, { type: 'advanceMap' }, () => false),
            /保存失败/,
        ),
    );
    assert.equal(area(fail), 0);
    assert.deepEqual(fail.resting, {});
    assert.equal(Object.keys(fail.world.explored).length, 1);
});
test('MAP01 过晚跨档、选卡、追踪遗失箱、首领战、营地、同区和越级不强拉', () => {
    for (const mode of ['late', 'strip', 'lost', 'boss', 'camp', 'same', 'higher']) {
        const b = low(20, mode === 'late' ? 3500 : 5500);
        if (mode === 'lost') {
            b.lost.chests.push({ x: 1550, y: 410 });
            b.world.waypoint = { x: 1550, y: 410 };
        }
        if (mode === 'boss') {
            b.waves.phase = 'boss';
            const e = new Battle().enemies[0];
            b.enemies = [{ ...e, boss: true, kind: 'king', hp: 100000, max: 100000 }];
        }
        if (mode === 'camp') b.player = { x: 94, y: 213 };
        if (mode === 'same') b.level = 8;
        if (mode === 'higher') {
            b.level = 10;
            b.player = centerOf(4, 0);
            b.front = playerFront(b.player);
        }
        const before = area(b);
        advance(b, 110, mode === 'strip' ? 0 : 1);
        assert.equal(area(b), before, mode);
        assert.equal(b.route?.left, undefined, mode);
    }
});
test('MAP01 金币、经验、强化石按个人档差累计，存取余量，掉率边界及保底', () => {
    for (const [gap, rate] of C.returns.entries()) {
        assert.equal(rewardRate(80, 6 - gap), rate);
        const b = low();
        let s = createGear(true, true);
        for (let k = 0; k < 100; k++) {
            spawnDrops(b.drops, s, 20, false, 190, 345, 7, () => 0.9, undefined, rate);
            if (k === 26) s = restoreGear(JSON.parse(JSON.stringify(s)));
        }
        assert.equal(s.gold, 12 * rate);
        assert.equal(s.stones, rate / 5);
        assert.equal(s.kills, 100);
        assert.equal(
            nearbyDrops(b.drops, b.player).reduce((n, p) => n + p.xp, 0),
            7 * rate,
        );
        for (const sign of [-1, 1]) {
            const p = createGear(true, true);
            let i = 0;
            const roll = () => (++i === 2 ? ((550 * rate) / 100 + sign * 0.01) / 10000 : 0.5);
            assert.equal(!!rollLoot(p, 12, false, roll, rate), sign < 0);
            const card = createGear(true, true);
            rollLoot(card, 12, false, () => ((120 * rate) / 100 + sign * 0.01) / 10000, rate);
            assert.equal(
                Object.values(card.cards).reduce((a, c) => a + c, 0),
                +(sign < 0),
            );
        }
    }
    assert.equal(rewardRate(100, 0), 20);
    assert.equal(rewardRate(1, 6), 100);
    assert.ok(rollLoot(createGear(), 5, false, () => 0.99, 20));
    const s = createGear(true, true);
    assert.ok(rollLoot(s, 8, true, () => 0.5, 20));
    assert.equal(s.gold, 120);
    assert.equal(s.stones, 5);
    assert.throws(() => restoreGear({ ...s, mapCredit: { stone: 500, gold: 0, xp: 0 } }));
});
test('MAP01 出生区决定掉落，精英跨界仍封顶，当前等级不会被改写', () => {
    const b = low(80);
    b.inventory = createGear(true, true);
    b.player = centerOf(12, 0);
    const rng = Math.random;
    try {
        Math.random = () => 0;
        b.rewardAt({ ...new Battle().enemies[0], elite: true, lootTier: 0 }, b.player);
    } finally {
        Math.random = rng;
    }
    assert.equal(b.inventory.gold, 2);
    const piece = nearbyDrops(b.drops, b.player).find((p) => p.piece)?.piece;
    assert.equal(piece?.level, 9);
    assert.equal(b.level, 80);
});
test('MAP01 混级房不自动拉人，在营地确认后才同行，过期或重复请求无效', () => {
    const p = createParty(793);
    const a = addMember(p, 1, '剑士'),
        b = addMember(p, 2, '法师');
    a.level = 60;
    b.level = 10;
    const camp = { x: 94, y: 213 };
    a.player = { ...camp };
    b.player = { ...camp };
    const cmd = { type: 'march' };
    assert.ok(applyPartyAction(b, cmd, 1000, a));
    assert.equal(applyPartyAction(a, cmd, 1000, a), '');
    assert.equal(area(a), 5);
    assert.equal(area(b), 0);
    const yes = { ...cmd, invite: a.rally.until };
    assert.ok(applyPartyAction(b, yes, a.rally.until, a));
    assert.ok(applyPartyAction(b, { ...cmd, invite: 10 }, 1001, a));
    assert.equal(applyPartyAction(b, yes, 1002, a), '');
    assert.equal(area(b), 5);
    assert.ok(applyPartyAction(b, yes, 1003, a));
    b.hp = 0;
    assert.equal(applyPartyAction(b, { type: 'revive' }), '');
    assert.equal(area(b), 1);
    const restored = restoreParty(JSON.parse(JSON.stringify(p)));
    assert.equal(area(restored.members[1]), 5);
    assert.equal(area(restored.members[2]), 1);
});
