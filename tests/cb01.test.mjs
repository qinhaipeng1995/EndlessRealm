import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { stepWaves } from '../shared/waves.ts';
import { walk, directHit, body } from '../shared/contact.ts';
import { createParty, addMember, tickParty, restoreParty } from '../shared/party.ts';
const idle = { x: 0, y: 0 };
function arena(kind = 'jelly') {
    const b = new Battle('剑士', 2026);
    b.started = true;
    b.attack = 99999;
    b.enemies.length = 1;
    Object.assign(b.enemies[0], {
        x: 225,
        y: 345,
        kind,
        hp: 500,
        max: 500,
        native: false,
        arrival: 0,
    });
    return b;
}
function tick(b, ms) {
    let hit = 0;
    while (ms > 0) {
        hit += stepWaves(b, Math.min(ms, 10));
        ms -= 10;
    }
    return hit;
}
test('CB01 窄缝 57 挡住、58 相切、59 通过，单步 140 不穿透', () => {
    for (const gap of [57, 58, 59]) {
        const b = arena('ram'),
            e = b.enemies[0];
        e.x = 255;
        e.y = 345 - gap / 2;
        b.enemies.push({ ...e, id: 2, y: 345 + gap / 2 });
        walk(b, 140, 0, 50);
        assert.equal(b.player.x > 255, gap >= 58);
        for (const o of b.enemies)
            assert.ok(Math.hypot(b.player.x - o.x, b.player.y - o.y) >= body(o) + 12 - 1e-5);
    }
});
test('CB01 正面挡住，斜向滑开，死亡即放行', () => {
    const b = arena();
    walk(b, 100, 0, 50);
    assert.equal(b.player.x, 199);
    walk(b, 15, 30, 50);
    assert.ok(b.player.y > 360);
    b.enemies[0].hp = 0;
    walk(b, 75, 0, 50);
    assert.ok(b.player.x > 250);
});
test('CB01 直接普攻硬直免疫与霸体，流血只结算一次击杀', () => {
    const b = arena(),
        e = b.enemies[0];
    tick(b, 10);
    assert.ok(e.swing);
    directHit(e, 0, 24);
    assert.equal(e.stun, 180);
    assert.ok(!e.swing);
    tick(b, 180);
    directHit(e, 0, 24);
    assert.equal(e.stun, 0);
    e.warning = { type: 'slam', x: e.x, y: e.y, total: 900, left: 900, radius: 56 };
    e.resist = 0;
    directHit(e, 0, 24);
    assert.equal(e.stun, 0);
    assert.equal(e.wounds[0].amount, 2);
    b.tickWounds(999);
    assert.equal(e.hp, 500);
    b.tickWounds(1);
    assert.equal(e.hp, 498);
    e.hp = 2;
    b.tickWounds(2000);
    b.tickWounds(3000);
    assert.equal(b.kills, 1);
    assert.equal(b.enemies.length, 0);
});
test('CB01 三击剑杖直伤均挂流血，技能不递归', () => {
    for (const job of ['剑士', '法师']) {
        const b = arena();
        b.job = job;
        const e = b.enemies[0];
        e.x = 250;
        for (let i = 0; i < 3; i++) {
            b.attack = 0;
            b.act();
            b.advanceActor(115, idle);
            b.act();
        }
        assert.equal(e.wounds?.length, 1);
        b.tickWounds(3000);
        assert.equal(e.wounds, undefined);
        assert.equal(e.cuts[0], 0);
    }
});
test('CB01 起手不扣血，可躲开，技能冷却期补普攻', () => {
    for (const dodge of [true, false]) {
        const b = arena('ram'),
            e = b.enemies[0];
        e.cooldown = 2000;
        assert.equal(tick(b, 10), 0);
        assert.ok(e.swing);
        if (dodge) b.player.y += 70;
        assert.equal(tick(b, 250), 0);
        assert.equal(tick(b, 10), dodge ? 0 : 9);
    }
});
test('CB01 旧波按原时钟，新波启用加速，首领休整不缩短', () => {
    for (const legacy of [true, false]) {
        const b = arena();
        if (legacy) delete b.waves.combatVersion;
        b.enemies.length = 0;
        tick(b, 2750);
        assert.equal(b.enemies.length, legacy ? 0 : 4);
        b.waves.left = 10;
        tick(b, 10);
        assert.equal(b.waves.left, legacy ? 4000 : 2000);
        tick(b, b.waves.left);
        assert.equal(b.waves.combatVersion, 1);
        b.wave = b.waves.wave = 5;
        b.waves.phase = 'boss';
        b.enemies.length = 0;
        tick(b, 10);
        assert.equal(b.waves.left, 4000);
    }
});
test('CB01 四席两层各自封顶，重连保留跳伤时间和击杀归属', () => {
    let p = createParty(2026);
    const input = {};
    for (let i = 1; i <= 4; i++) {
        const b = addMember(p, i, '剑士');
        input[i] = idle;
        b.attack = 99999;
    }
    tickParty(p, 50, input);
    const e = p.members[1].enemies[0];
    e.hp = 2;
    for (let i = 1; i <= 4; i++) for (let j = 0; j < 9; j++) directHit(e, i, 24);
    assert.equal(e.wounds.length, 8);
    tickParty(p, 950, input);
    p = restoreParty(JSON.parse(JSON.stringify(p)));
    tickParty(p, 50, input);
    assert.deepEqual(
        Object.values(p.members).map((b) => b.kills),
        [1, 0, 0, 0],
    );
});

import { MiniSave } from '../client/mini/save.ts';
test('CB01 旧档可继续，新档支持 60 帧分数毫秒流血', () => {
    const b = arena();
    const raw = JSON.parse(JSON.stringify(b));
    for (const k of ['combatSeat', 'stuckMs', 'pushMs', 'staggerMs', 'guardMs']) delete raw[k];
    delete raw.waves.combatVersion;
    const read = (battle) =>
        new MiniSave(
            { getStorageSync: () => JSON.stringify({ version: 1, platform: 'wx', battle }) },
            'wx',
        ).load();
    assert.equal(read(raw).enemies[0].hp, 500);
    for (let i = 0; i < 3; i++) directHit(b.enemies[0], 0, 24);
    b.tickWounds(1000 / 60);
    assert.equal(read(b).enemies[0].wounds[0].left, 1000 - 1000 / 60);
});
test('CB01 围困才推挤，首领不动，普通怪留出空间', () => {
    const b = arena(),
        sample = b.enemies[0];
    b.enemies = Array.from({ length: 5 }, (_, i) => ({
        ...sample,
        id: i + 1,
        x: 195 + 26 * Math.cos((i * 2 * Math.PI) / 5),
        y: 345 + 26 * Math.sin((i * 2 * Math.PI) / 5),
    }));
    for (let i = 0; i < 12; i++) walk(b, 6, 0, 50);
    assert.equal(b.pushMs, 3000);
    assert.equal(b.enemies[0].x, 249);
    walk(b, 8, 0, 50);
    assert.ok(b.player.x > 195);
    const boss = arena('king');
    Object.assign(boss.enemies[0], { boss: true, x: 245 });
    for (let i = 0; i < 20; i++) walk(boss, 6, 0, 50);
    assert.equal(boss.enemies[0].x, 245);
});
