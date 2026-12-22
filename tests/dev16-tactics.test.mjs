import test from 'node:test';
import assert from 'node:assert/strict';
import { planPursuit } from '../shared/tactics.ts';
import { createWaves, stepWaves } from '../shared/waves.ts';
import { createWorld } from '../shared/world.ts';
import { createParty, addMember, tickParty } from '../shared/party.ts';

function pack(x = 0) {
    return Array.from({ length: 20 }, (_, i) => ({
        id: i + 1, x: x + 150, y: (i % 2 ? -1 : 1) * (60 + i * 8),
        hp: 10, max: 10, flash: 0, depth: 0, cooldown: 0,
        kind: i < 2 ? 'shell' : 'jelly',
    }));
}

test('同区三人按各自等级限额，离队不沿用旧目标', () => {
    const waves = {};
    const players = [0, 1000, 2000].map((x) => ({ x, y: 0 }));
    const enemies = players.flatMap((p) => pack(p.x));
    const levels = [9, 10, 30].map((level) => ({ level }));
    const update = () => planPursuit(waves, enemies, players, 50, undefined, levels);
    assert.equal(update().size, 0);
    let goals;
    for (let i = 0; i < 6; i++) {
        for (const p of players) p.x += 8;
        goals = update();
    }
    for (const [i, p] of players.entries()) {
        const count = (role) => [...goals.values()].filter(
            (g) => g.target === p && g.role === role,
        ).length;
        assert.equal(count('intercept'), i + 1);
        assert.equal(count('flank'), i + 1);
        assert.equal(count('block'), i ? 2 : 1);
    }
    players.pop();
    assert.equal(update().size, 0);
});

test('评估间隔内保持预判点，突然反向后修正，传送清空惯性', () => {
    const waves = {}, p = { x: 0, y: 0 };
    const enemies = [...pack(), ...pack(-300)];
    const update = () => planPursuit(waves, enemies, [p], 50);
    update();
    const run = (dx, steps) => {
        let goals;
        for (let i = 0; i < steps; i++) {
            p.x += dx;
            goals = update();
        }
        return [...goals.values()].find((g) => g.role === 'intercept');
    };
    const aim = run(8, 6);
    assert.ok(aim.x >= p.x + 96 && aim.x <= p.x + 192);
    assert.equal(run(-8, 5), aim);
    assert.ok(run(-8, 1).x < 0);
    assert.equal(run(100, 6), undefined);
});

test('预警、远程、首领、过桥、冻结、待入场与近身怪保持既有行为', () => {
    const waves = {}, p = { x: 0, y: 0 };
    const enemies = pack();
    const held = [
        { warning: {} }, { ranged: 'bean' }, { boss: true }, { via: {} },
        { freezeMs: 200 }, { arrival: 1 }, { x: 49, y: 0 }, { kind: 'spark' },
    ];
    held.forEach((entry, i) => Object.assign(enemies[i], entry));
    planPursuit(waves, enemies, [p], 50);
    p.x = 48;
    const goals = planPursuit(waves, enemies, [p], 300, undefined, undefined, 30);
    assert.ok(goals.size > 0);
    held.forEach((_, i) => assert.ok(!goals.has(enemies[i])));
    assert.equal(planPursuit(structuredClone(waves), enemies, [p], 50).size, 0);
});

test('首波直追，第二波绕向玩家前方，旧档不要求战术字段', () => {
    function walk(wave) {
        const arena = {
            wave, waves: { ...createWaves(), wave, batch: 1, left: 20000 },
            player: { x: 0, y: 0 }, level: 30,
            enemies: pack().slice(0, 4).map((e, i) => ({
                ...e, kind: 'jelly', y: i ? 100 + 60 * i : 45,
            })),
        };
        for (let i = 0; i < 6; i++) {
            arena.player.x += 8;
            stepWaves(arena, 50);
        }
        const e = arena.enemies[0], oldX = e.x;
        arena.player.x += 8;
        stepWaves(arena, 50);
        return e.x - oldX;
    }
    assert.ok(walk(1) < 0);
    assert.ok(walk(2) > 0);
});

test('玩家在河对岸时恢复正常过桥，不采用直线拦截点', () => {
    const waves = {}, p = { x: 578, y: 345 };
    const enemies = pack().map((e) => ({ ...e, x: 350, y: 345 }));
    const world = createWorld(51);
    planPursuit(waves, enemies, [p], 50, world);
    p.x -= 48;
    assert.equal(planPursuit(waves, enemies, [p], 300, world).size, 0);
});

test('真实同区队伍共用一份战术时钟，轮值玩家等级不影响另一人的限额', () => {
    const party = createParty(123);
    const a = addMember(party, 1, '剑士'), b = addMember(party, 2, '法师');
    a.wave = a.waves.wave = 2;
    a.waves.batch = 2;
    a.waves.left = 20000;
    a.level = 1;
    b.level = 30;
    b.player = { x: 120, y: 345 };
    a.player = { x: -350, y: 345 };
    a.enemies.splice(0, a.enemies.length, ...pack().slice(0, 4).map((e, i) => ({
        ...e, x: 270, y: 390 + i * 45, kind: 'jelly', max: 9999, hp: 9999,
    })));
    tickParty(party, 350, { 1: { x: 0, y: 0 }, 2: { x: 1, y: 0 } });
    assert.equal(a.waves, b.waves);
    assert.equal(a.waves.left, 19650);
    const goals = planPursuit(a.waves, a.enemies, [a.player, b.player], 0);
    assert.ok([...goals.values()].some((g) => g.target === b.player && g.role === 'intercept'));
});
