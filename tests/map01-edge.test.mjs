import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { capture, playerFront, soloFront, frontKey } from '../shared/fronts.ts';
import { createParty, addMember, tickParty, restoreParty } from '../shared/party.ts';
import { baseAt, foot, safety, blockedLine } from '../shared/boundaries.ts';
import { centerOf } from '../shared/world.ts';
import { stepWaves } from '../shared/waves.ts';
import { createGear } from '../shared/equipment.ts';

const idle = { x: 0, y: 0 };
function edge() {
    const b = new Battle('剑士', 793);
    const e = b.enemies[0];
    Object.assign(b, { player: { x: 1165, y: 160 }, front: '0,0', started: true, enemies: [e] });
    Object.assign(e, { x: 1120, y: 160, hp: 9999, max: 9999, age: 3000, arrival: 0 });
    return { b, e };
}
test('MAP01 接缝 1291～1320 共 30 个整数位置，近战双方均能命中', () => {
    const rows = [];
    for (let y = 1291; y <= 1320; y++) {
        const { b, e } = edge();
        b.player = { x: 196, y };
        b.front = '';
        Object.assign(e, { x: 227, y });
        const start = b.hp;
        for (let i = 0; i < 30; i++) b.step(50, idle);
        rows.push([y, 9999 - e.hp, start - b.hp]);
        assert.equal(b.front, playerFront(b.player));
    }
    console.log('接缝 [y,造成,受到]', JSON.stringify(rows));
    assert.deepEqual(
        rows.filter(([, dealt, taken]) => !dealt || !taken),
        [],
    );
});
test('MAP01 过线不瞬移，飞弹毒池和前摇延续，回到出生区解锁，进营断追', () => {
    const { b, e } = edge();
    b.step(50, idle);
    assert.equal(e.chaseSeat, 0);
    e.warning = { x: 1165, y: 160, left: 3000, total: 3000, type: 'slam', radius: 60 };
    const x = e.x,
        hp = e.hp;
    const q = { x: 1130, y: 170, id: 1, from: { x, y: 160 }, left: 1800 };
    const shot = { x: 1120, y: 170, vx: 1, vy: 0, left: 1000, damage: 10, source: { ...e } };
    b.waves.pools = [q];
    b.waves.shots = [shot];
    b.player.x = 1172;
    soloFront(b);
    assert.ok(b.enemies.includes(e));
    assert.equal(e.hp, hp);
    assert.equal(e.x, x);
    assert.equal(e.pursuit.origin, '0,0');
    assert.ok(!b.resting['0,0'].enemies.includes(e));
    assert.ok(b.waves.pools.includes(q) && b.waves.shots.includes(shot));
    stepWaves(b, 50);
    assert.equal(q.left, 1750);
    assert.equal(shot.left, 950);
    assert.equal(e.warning.left, 2950);
    b.player.x = 1167;
    soloFront(b);
    assert.equal(e.pursuit, undefined);
    b.player.x = 1172;
    soloFront(b);
    assert.ok(e.pursuit);
    b.hp = 0;
    b.level = 45;
    assert.ok(b.revive());
    assert.ok(!Object.values(b.resting).some((f) => f.enemies.some((q) => q.pursuit)));
    assert.equal(b.inventory.kills, 0);
});
test('MAP01 东西南北和四角，距离、相邻圈、首领和每人六只上限', () => {
    for (const dx of [-1, 0, 1])
        for (const dy of [-1, 0, 1]) {
            if (!dx && !dy) continue;
            const { b, e } = edge();
            const x = !dx && dy === -1 ? 335 : 195;
            b.player = { x: x + dx * 979, y: 317 + dy * 979 };
            assert.ok(!safety(b));
            const old = { x: x + dx * 940, y: 317 + dy * 940 };
            b.enemies = Array.from({ length: 10 }, (_, i) => ({
                ...e,
                ...old,
                id: i + 1,
                chaseSeat: 0,
                boss: i === 0,
                elite: i === 2,
                x: old.x + (i === 1 ? 450 : 0),
            }));
            const originals = b.enemies.slice();
            soloFront(b);
            assert.equal(b.front, dx + ',' + dy);
            assert.equal(b.enemies.filter((q) => q.pursuit).length, 6);
            for (const m of originals) {
                assert.equal(+b.enemies.includes(m) + +b.resting['0,0'].enemies.includes(m), 1);
            }
            assert.ok(!b.enemies.includes(originals[0]) && !b.enemies.includes(originals[1]));
            assert.ok(b.enemies.includes(originals[2]));
            assert.equal(blockedLine(b.world, foot(b.player), originals[0]), true);
            b.player = { x: 195 + dx * 2930, y: 317 + dy * 2930 };
            Object.assign(originals[2], b.player);
            soloFront(b);
            assert.ok(!b.enemies.includes(originals[2]));
        }
});
test('MAP01 自然行走过东线，同一只怪实际走过边线，击杀只结算一次', () => {
    const { b, e } = edge();
    b.shield = 10000;
    b.step(50, idle);
    for (let i = 0; i < 56; i++) {
        b.step(50, i < 5 ? { x: 1, y: 0 } : i === 5 ? { x: -1, y: 0 } : idle);
        // 其余新刷敌人会抢走自动索敌，单测追兵沿路行走及互砍。
        b.enemies = b.enemies.filter((q) => q === e);
        b.waves.batch = 20;
    }
    assert.equal(b.front, '1,0');
    assert.ok(b.enemies.includes(e));
    assert.equal(frontKey(e), '1,0');
    assert.ok(e.hp < 9999);
    b.enemies = [e];
    const before = b.inventory.kills;
    e.hp = 1;
    b.strike(e, 10000);
    b.strike(e, 10000);
    assert.equal(b.inventory.kills, before + 1);
    assert.ok(!b.resting['0,0'].enemies.includes(e));
});
test('MAP01 四人房一人出界，重连后追兵只有一份，旁人不受追兵伤害', () => {
    const p = createParty(793);
    const g = [1, 2, 3, 4].map((i) => addMember(p, i, '剑士'));
    const [a, b, c, d] = g,
        e = a.enemies[0];
    a.enemies.splice(1);
    Object.assign(e, { x: 1120, y: 160, hp: 9999, max: 9999, age: 3000, arrival: 0 });
    for (const [i, m] of g.entries()) {
        m.player = { x: 1165, y: 160 + i * 60 };
        m.front = '0,0';
    }
    p.fronts[a.front] = capture(a);
    const inputs = { 1: idle, 2: idle, 3: idle, 4: idle };
    tickParty(p, 50, inputs);
    assert.equal(e.chaseSeat, 1);
    tickParty(p, 50, { ...inputs, 1: { x: 1, y: 0 } });
    assert.ok(a.enemies.includes(e));
    for (const m of [b, c, d]) assert.ok(!m.enemies.includes(e));
    const copy = restoreParty(JSON.parse(JSON.stringify(p)));
    const one = copy.members[1],
        two = copy.members[2];
    assert.equal(
        Object.values(copy.fronts)
            .flatMap((s) => s.enemies)
            .filter((q) => q.id === e.id).length,
        1,
    );
    const active = one.enemies.find((q) => q.id === e.id);
    assert.equal(active.pursuit.seat, 1);
    const hp = two.hp;
    two.takeHit(60, active, 50);
    assert.equal(two.hp, hp);
    tickParty(copy, 50, inputs);
    assert.equal(
        Object.values(copy.fronts)
            .flatMap((s) => s.enemies)
            .filter((q) => q.id === e.id).length,
        1,
    );
});
test('MAP01 同一只怪按各人真实等级入账，未参战者无收益', () => {
    const p = createParty(123);
    const a = addMember(p, 1, '剑士'),
        b = addMember(p, 2, '法师'),
        c = addMember(p, 3, '剑士');
    b.player = { x: 245, y: 345 };
    c.player = { x: 1000, y: 300 };
    a.level = 60;
    b.level = 3;
    c.level = 30;
    a.inventory = createGear(true, true);
    b.inventory = createGear(true, true);
    a.enemies.length = 1;
    const e = a.enemies[0];
    Object.assign(e, { x: 275, y: 346, hp: 1, max: 999, kind: 'jelly', arrival: 0, lootTier: 0 });
    a.pending = b.pending = { id: e.id, left: 0, angle: 0 };
    tickParty(p, 20, { 1: idle, 2: idle, 3: idle });
    assert.equal(a.kills + b.kills, 1);
    assert.deepEqual(
        [a, b, c].map((t) => t.inventory.gold),
        [2, 12, 0],
    );
    assert.deepEqual(
        [a, b, c].map((t) => t.inventory.kills),
        [1, 1, 0],
    );
    const loaded = restoreParty(JSON.parse(JSON.stringify(p)));
    assert.equal(loaded.members[1].inventory.mapCredit.gold, 40);
});
test('MAP01 种子 11 保留营地双向保护', () => {
    const b = new Battle('剑士', 11);
    b.player = centerOf(5, 0);
    const e = b.enemies[0];
    Object.assign(e, b.player, { x: b.player.x + 70, pursuit: { origin: '0,0', seat: 0 } });
    assert.ok(baseAt(b.world, foot(b.player)) || blockedLine(b.world, foot(b.player), e));
    const hp = e.hp;
    b.strike(e, 200);
    assert.equal(e.hp, hp);
    if (safety(b)) {
        const before = b.hp;
        b.takeHit(100, e, 20);
        assert.equal(b.hp, before);
    }
});
