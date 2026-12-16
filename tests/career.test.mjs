import { Battle } from '../shared/battle.ts';
import { jobName, jobIcon } from '../shared/equipment.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
test('法师远程星弹在命中处溅射，剑士同距离无法斩击', () => {
    for (const job of ['法师', '剑士']) {
        const b = new Battle(job);
        b.started = true;
        b.enemies = b.enemies.slice(0, 2);
        b.enemies.forEach((e, i) =>
            Object.assign(e, { x: 372, y: 345 + i * 20, hp: 100, max: 100 }),
        );
        for (let i = 0; i < 4; i++) b.step(40, { x: 0, y: 0 });
        assert.equal(
            b.enemies.filter((e) => e.hp < 100).length,
            job === '法师' ? 2 : 0,
        );
    }
});
test('跨职业转职无效，星灵觉醒结束从三只恢复为一只', () => {
    const b = new Battle('法师');
    b.level = 30;
    b.energy = 100;
    b.promote('御剑使');
    b.awaken();
    assert.equal(b.energy, 100);
    b.promote('星界召唤师');
    b.promote('元素术士');
    b.awaken();
    assert.equal(b.pets, 3);
    assert.equal(b.energy, 0);
    b.started = true;
    b.shield = 9000;
    for (let i = 0; i < 132; i++) b.step(50, { x: 0, y: 0 });
    assert.equal(b.pets, 1);
    assert.equal(jobIcon(0, b.job), 'staff');
    assert.equal(jobName('晨风剑', b.job), '晨风星杖');
});
test('暂存点数顺序稳定，卡片三选一，满级被动停止出现', () => {
    const b = new Battle();
    b.level = 55;
    b.points = 54;
    assert.deepEqual(b.offers, [0, 1, 2]);
    const all = new Set();
    while (b.points) {
        const cards = b.offers;
        assert.equal(new Set(cards).size, 3);
        cards.forEach((i) => all.add(i));
        b.learn(cards[2]);
    }
    assert.equal(all.size, 9);
    assert.equal(b.extras[3], 6);
    assert.equal(b.extras[4], 8);
    assert.equal(b.hp, b.maxHealth);
});
test('月轮进化和元素觉醒触发独立特效', () => {
    const b = new Battle('法师');
    b.level = 30;
    b.promote('元素术士');
    b.energy = 100;
    b.awaken();
    b.points = 5;
    while (b.points) b.learn(3);
    Object.assign(b.enemies[0], { x: 258, y: 345, hp: 888, max: 888 });
    b.started = true;
    b.step(20, { x: 0, y: 0 });
    assert.equal(b.effects.filter((f) => f.kind === 'moon').length, 2);
    assert.ok(b.effects.some((f) => f.kind === 'pet'));
    assert.ok(b.enemies[0].hp < 800);
});
