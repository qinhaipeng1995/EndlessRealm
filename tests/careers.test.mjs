import test from 'node:test';
import assert from 'node:assert/strict';
import { SkillTrial } from '../shared/skillTrial.ts';
import { stepWaves } from '../shared/waves.ts';
import { CAREERS } from '../configs/careers.ts';

function arena(job) {
    const mage = job === '元素术士' || job === '星界召唤师';
    const b = new SkillTrial(mage ? '法师' : '剑士', 2, 0).battle;
    b.level = 15;
    b.promote(job);
    return b;
}

function hit(b, id = 1) {
    b.effects = [];
    b.pending = { id, left: 0, angle: 0 };
    b.act();
    b.timer += 550;
}

test('血怒第三斩不打身后，群体只吸血一次，满血不溢出', () => {
    const b = arena('血怒战士');
    const rear = b.enemies[5];
    rear.x = b.player.x - 55;
    const hp = b.hp;
    hit(b);
    hit(b);
    assert.equal(rear.hp, rear.max);
    hit(b);
    assert.equal(rear.hp, rear.max);
    assert.equal(b.hp, hp + CAREERS.drain);
    b.hp = b.maxHealth;
    for (let i = 0; i < 3; i++) hit(b);
    assert.equal(b.hp, b.maxHealth);
});

test('御剑第三斩最多三剑，落空不追击', () => {
    const b = arena('御剑使');
    hit(b);
    hit(b);
    hit(b);
    assert.equal(b.effects.filter((f) => f.kind === 'moon').length, 3);
    b.enemies = [];
    hit(b);
    assert.ok(!b.effects.some((f) => f.kind === 'moon'));
});

test('冰阵冻结追击后雷暴增伤，首领免控', () => {
    const b = arena('元素术士');
    const [e, boss] = b.enemies;
    boss.boss = true;
    b.frost = 1;
    b.ranks[1] = 1;
    b.act();
    assert.equal(e.freezeMs, CAREERS.freezeMs);
    assert.equal(boss.freezeMs, undefined);
    const control = arena('元素术士');
    control.ranks[1] = 1;
    control.act();
    const peak = (a) =>
        Math.max(
            ...a.effects.filter((f) => f.kind === 'hit').map((f) => f.amount),
        );
    assert.ok(peak(b) > peak(control));
    b.enemies = [e];
    const x = e.x;
    stepWaves(b, 40);
    assert.equal(e.x, x);
    assert.equal(e.freezeMs, CAREERS.freezeMs - 40);
});

test('星兽追随星弹锁定，进化增伤，目标离场重新索敌', () => {
    const b = arena('星界召唤师');
    hit(b, 2);
    const pet = () => b.effects.find((f) => f.kind === 'pet');
    assert.ok(pet().path[0].x > b.player.x + 140);
    const before = b.effects.filter((f) => f.kind === 'hit').at(-1).amount;
    b.enemies = [b.enemies[0]];
    b.effects = [];
    b.ranks[2] = 5;
    b.advanceActor(1100, { x: 0, y: 0 });
    b.act();
    assert.ok(pet().path[0].x < b.player.x + 120);
    assert.ok(b.effects.filter((f) => f.kind === 'hit').at(-1).amount > before);
});
