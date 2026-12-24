import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import {
    frontKey,
    enemiesAt,
    reportFronts,
    freshFront,
} from '../shared/fronts.ts';
import {
    createParty,
    addMember,
    tickParty,
    restoreParty,
} from '../shared/party.ts';
import { stepWaves } from '../shared/waves.ts';
const zero = { x: 0, y: 0 };
const home = { x: 195, y: 345 },
    east = { x: 2145, y: 345 };
test('分区边缘按区块精确划分，负方向对称', () => {
    for (const [x, y, id] of [
        [-780, -630, '0,0'],
        [-781, -631, '-1,-1'],
        [1169, 1319, '0,0'],
        [1170, 1320, '1,1'],
    ])
        assert.equal(frontKey({ x, y }), id);
});
test('单人往返保留首领伤势和预警，清除跨区索敌且不会消耗背包', () => {
    const b = new Battle();
    b.started = true;
    b.world.seed = 93;
    b.wave = 5;
    b.enemies = [];
    stepWaves(b, 0);
    b.step(50, zero);
    const boss = b.enemies.find((e) => e.boss);
    boss.hp -= 23;
    boss.warning = {
        x: 182,
        y: 312,
        total: 1300,
        left: 870,
        radius: 72,
        type: 'slam',
    };
    const old = structuredClone(boss);
    b.pending = { id: boss.id, angle: 0, left: 250 };
    b.attack = 5000;
    const inv = structuredClone(b.inventory);
    b.player = { ...east };
    b.step(50, zero);
    assert.equal(b.wave, 1);
    assert.equal(b.pending, undefined);
    assert.equal(
        reportFronts(b.resting)['0,0'].health,
        Math.ceil((100 * old.hp) / old.max),
    );
    assert.deepEqual(
        enemiesAt(b, home).find((e) => e.boss),
        old,
    );
    const resume = Object.assign(new Battle(), JSON.parse(JSON.stringify(b)));
    resume.player = { ...home };
    resume.step(50, zero);
    const after = resume.enemies.find((e) => e.boss);
    assert.equal(after.hp, old.hp);
    assert.equal(after.warning.left, 820);
    assert.equal(resume.wave, 5);
    assert.equal(resume.resting['0,0'], undefined);
    assert.deepEqual(resume.inventory, inv);
});
test('旧席位档分散探索与边界会合，书写和恢复都只推进一次', () => {
    const p = createParty(93);
    const a = addMember(p, 1, '剑士'),
        b = addMember(p, 2, '法师');
    const pair = { 1: zero, 2: zero };
    tickParty(p, 100, pair);
    b.player = { ...east };
    tickParty(p, 250, pair);
    const q = restoreParty(JSON.parse(JSON.stringify(p)));
    const [x, y] = Object.values(q.members);
    assert.notEqual(x.enemies, y.enemies);
    assert.equal(y.waves.left - x.waves.left, 100);
    const pause = y.waves.left;
    x.player = { x: 1150, y: 345 };
    y.player = { x: 1190, y: 345 };
    tickParty(q, 50, pair);
    assert.notEqual(x.enemies, y.enemies);
    assert.equal(q.fronts['1,0'].waves.left,pause-50);
    y.player.x=1160;
    tickParty(q,50,pair);
    assert.equal(x.enemies,y.enemies);
    assert.equal(q.fronts['1,0'].waves.left,pause-50);
    y.player = { ...east };
    tickParty(q, 50, pair);
    assert.equal(y.waves.left, pause - 100);
    assert.notEqual(x.enemies, y.enemies);
});
test('外围首波增援有上限，波次和时长不跳级', () => {
    const b = new Battle();
    const [a, c, d, e] = ['0,0', '1,0', '-2,0', '0,8'].map((key) =>
        freshFront(b, key),
    );
    assert.ok(c.enemies.length > a.enemies.length);
    assert.ok(d.enemies.length > c.enemies.length);
    assert.equal(d.enemies.length, e.enemies.length);
    assert.equal(e.wave, 1);
    assert.equal(e.waves.left, a.waves.left);
});
