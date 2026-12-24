import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
const orbit = b => ({ x: Math.cos(b.timer / 625), y: Math.sin(b.timer / 625) });
const idle = { x: 0, y: 0 };
test('果冻王锁定预警位置，走开免伤', () => {
    for (const dodge of [false, true]) {
        const b = new Battle();
        b.enemies.length = 1;
        Object.assign(b.enemies[0], { boss: true, x: 290, y: 110, hp: 500 });
        b.started = true;
        for (let i = 0; i < 26; i++) b.step(50, { x: dodge ? 1 : 0, y: 0 });
        assert.equal(b.hp, dodge ? 120 : 82);
    }
});
test('未输入不追击，首波六只，击杀得经验', () => {
    const b = new Battle();
    for (let i = 0; i < 500; i++) b.step(40, idle);
    assert.equal(b.timer, 0);
    assert.equal(b.enemies.length, 6);
    b.step(20, { x: 1, y: 0 });
    while (b.timer < 60000 && b.level === 1 && b.hp) b.step(40, orbit(b));
    assert.equal(b.level, 2);
    assert.equal(b.points, 1);
    b.learn(-1);
    b.learn(1);
    b.learn(2);
    assert.deepEqual(b.ranks, [0, 1, 0]);
});
test('升级和首领，反复穿戴不叠加，倒地保留成长', () => {
    const b = new Battle();
    // 此用例验证手动穿戴三次，默认自动补位由 eq01 覆盖。
    b.inventory.auto = { version: 2, wear: 0, salvage: 0 };
    b.step(20, { x: 1, y: 0 });
    for (let i = 0; i < 5000 && b.wave < 5; i++) {
        if (!b.hp) b.revive();
        b.step(40, orbit(b));
        if (b.points) b.learn(0);
    }
    assert.ok(b.enemies.some((e) => e.boss));
    assert.ok(b.gear);
    const power = b.power;
    b.wear();
    b.wear();
    b.wear();
    assert.equal(b.power, power + 12);
    b.hp = 0;
    const lv = b.level;
    b.revive();
    assert.equal(b.level, lv);
    assert.equal(b.power, power + 12);
    assert.equal(b.shield, 8000);
});
