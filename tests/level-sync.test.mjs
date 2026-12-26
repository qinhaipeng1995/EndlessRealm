import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { centerOf } from '../shared/world.ts';
import { createParty, addMember, tickParty } from '../shared/party.ts';
import { createGear } from '../shared/equipment.ts';
import { syncLevelAt, syncStat, teamBudget } from '../shared/levelSync.ts';

test('同步区按地形与波次开放成长，前十分钟常规等级不受压缩', () => {
    const start = centerOf(0, 0);
    for (const [wave, level] of [
        [2, 5],
        [4, 9],
        [7, 14],
        [9, 18],
        [11, 22],
        [13, 27],
        [15, 30],
        [17, 33],
        [19, 36],
        [22, 39],
    ]) {
        assert.equal(syncLevelAt(start, wave, level), null);
    }
    assert.equal(syncLevelAt(start, 1, 15), null);
    assert.equal(syncLevelAt(start, 1, 16), 15);
    assert.equal(syncLevelAt(centerOf(-2, 1), 1, 99), 23);
    assert.equal(syncLevelAt(centerOf(4, -4), 2, 99), 41);
    assert.equal(syncLevelAt(centerOf(1, -5), 1, 99), null);
    assert.equal(syncLevelAt(start, 44, 99), null);
    for (const stat of ['attack', 'defense']) {
        assert.equal(syncStat(20, stat, 80, 15), 20);
        assert.ok(syncStat(500, stat, 80, 15) > syncStat(120, stat, 80, 15));
        assert.ok(syncStat(500, stat, 80, 15) < syncStat(500, stat, 80, 23));
        assert.equal(syncStat(500, stat, 80, null), 500);
    }
});

test('剑气、元素与受击防御动态压缩，往返不会修改角色资产、生命上限和技能', () => {
    // 种子 11 的远区对照点穿过营地，另在 MAP01 覆盖安全圈。
    const b = new Battle('剑士',1);
    b.level = 80;
    b.inventory = createGear(true, true);
    b.ranks = [22, 0, 22];
    // 关闭火环进化回血，隔离本例的受伤计算。
    b.extras[1] = 0;
    b.extras[2] = 20;
    const snapshot = JSON.stringify({
        skills: b.skills,
        inventory: b.inventory,
        power: b.power,
        max: b.maxHealth,
    });
    const template = b.enemies[0];
    function sample(chunk) {
        b.clearCast(); // 跨区对照均从第一斩开始。
        b.player = centerOf(chunk, 0);
        const target = {
            ...template,
            ...b.player,
            x: b.player.x + 70,
            hp: 3000,
            max: 3000,
        };
        b.enemies = [target];
        b.fire = 0;
        b.pending = { id: target.id, left: 0, angle: 0 };
        b.effects = [];
        b.act();
        const hits = b.effects
            .filter((e) => e.kind === 'hit')
            .map((e) => e.amount);
        assert.equal(hits.length, 2);
        const before = b.hp;
        b.hurt = 0;
        b.takeHit(40);
        return { hits, loss: before - b.hp };
    }
    const inside = sample(0);
    const outside = sample(5);
    assert.equal(b.syncLevel, null);
    assert.equal(outside.hits[0], b.power);
    assert.equal(outside.hits[1], 30 + 22 * 14);
    assert.ok(inside.hits.every((v, i) => v < outside.hits[i]));
    assert.ok(inside.loss > outside.loss);
    const before = b.hp;
    assert.deepEqual(sample(0), inside);
    assert.equal(b.hp, before - inside.loss);
    assert.equal(b.level, 80);
    assert.equal(b.syncLevel, 15);
    assert.equal(
        JSON.stringify({
            skills: b.skills,
            inventory: b.inventory,
            power: b.power,
            max: b.maxHealth,
        }),
        snapshot,
    );
    assert.equal(
        Object.hasOwn(JSON.parse(JSON.stringify(b)), 'syncLevel'),
        false,
    );
});

const idle = { x: 0, y: 0 };
function group() {
    const p = createParty(58);
    const a = addMember(p, 1, '剑士'),
        b = addMember(p, 2, '法师'),
        novice = addMember(p, 3, '剑士');
    a.enemies.length = 1;
    const enemy = a.enemies[0];
    Object.assign(enemy, { x: 262, y: 345, hp: 42, max: 42, cooldown: 2000 });
    for (const veteran of [a, b]) {
        veteran.player = centerOf(0, 0);
        veteran.level = 75;
        veteran.ranks = [25, 25, 20];
    }
    novice.player = { x: 215, y: 345 };
    return { p, a, b, novice, enemy };
}

test('组队时多名高等级角色同帧连击共用额度，新手可出手且每人只领一次', () => {
    const { p, a, b, novice, enemy } = group();
    const inputs = { 1: idle, 2: idle, 3: idle };
    tickParty(p, 50, inputs);
    assert.equal(enemy.hp, 42 - teamBudget(42, false));
    assert.equal(a.inventory.kills, 0);
    assert.ok(novice.pending);
    tickParty(p, 150, inputs);
    assert.equal(novice.kills, 1);
    assert.equal(a.kills + b.kills, 0);
    for (const actor of [a, b, novice]) assert.equal(actor.inventory.kills, 1);
});

test('低等级同伴远离、倒地或离线时不额外限制爆发，首领按新逻辑步恢复额度', () => {
    for (const mode of ['离线', '倒地', '远离']) {
        const { p, novice, enemy } = group();
        const inputs = { 1: idle, 2: idle };
        if (mode !== '离线') inputs[3] = idle;
        if (mode === '倒地') {
            novice.hp = 0;
            novice.downMs = 5000;
        }
        if (mode === '远离') novice.player = centerOf(3, 3);
        tickParty(p, 50, inputs);
        assert.ok(enemy.hp <= 0);
    }
    const { p, a, b, enemy } = group();
    Object.assign(enemy, { kind: 'king', boss: true, max: 600, hp: 600 });
    for (let step = 1; step <= 2; step++) {
        a.fire = b.fire = 0;
        tickParty(p, 50, { 1: idle, 2: idle, 3: idle });
        assert.equal(enemy.hp, 600 - step * teamBudget(600, true));
    }
});
