import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
const still = { x: 0, y: 0 };
function ready() {
    const b = new Battle();
    b.started = true;
    b.level = 15;
    b.points = 12;
    b.hp = 80;
    b.attack = 6000;
    b.enemies = b.enemies.slice(0, 1);
    Object.assign(b.enemies[0], { x: 256, y: 345, hp: 10000, max: 10000 });
    return b;
}
test('旧档技能顺序、出生职业、第五级卡池', () => {
    const b = new Battle('法师');
    b.ranks = [2, 1, 3];
    b.extras = [4, 5, 6, 3, 4];
    const old = JSON.parse(JSON.stringify(b));
    delete old.frost;
    const fresh = Object.assign(new Battle(), old);
    assert.equal(fresh.isMage, true);
    assert.deepEqual(fresh.skills, [2, 1, 3, 4, 5, 6, 3, 4, 0]);
    const early = new Battle();
    early.points = 1;
    early.level = 4;
    early.learn(8);
    assert.equal(early.points, 1);
    early.level = 5;
    early.learn(8);
    assert.equal(early.frost, 1);
});
test('寒冰阵在同一位置释放三段，存档后最后一段进化扩大并加倍', () => {
    const b = ready();
    b.frost = 5;
    b.extras[2] = 1;
    b.step(20, still);
    const first = b.effects.find((e) => e.kind === 'ice');
    const hp = b.enemies[0].hp;
    for (let i = 0; i < 10; i++) b.step(46, still);
    const base = hp - b.enemies[0].hp;
    assert.ok(base > 0);
    const fresh = Object.assign(new Battle(), JSON.parse(JSON.stringify(b)));
    for (let i = 0; i < 10; i++) fresh.step(46, still);
    const burst = fresh.effects.find((e) => e.kind === 'ice' && e.angle === 1);
    assert.equal(burst.x, first.x);
    assert.equal(burst.amount, first.amount * 1.5);
    assert.equal(fresh.enemies[0].hp, b.enemies[0].hp - base * 2);
});
test('组合由主动和被动共同触发，不改变已有效的五级强化', () => {
    for (const passive of [false, true]) {
        const b = ready();
        b.ranks = [5, 5, 0];
        b.extras = [5, +passive, 0, +passive, +passive];
        b.step(20, still);
        assert.equal(b.hp, passive ? 84 : 80);
        assert.equal(
            b.effects.filter((e) => e.kind === 'bolt').length,
            passive ? 2 : 1,
        );
        assert.equal(
            b.effects.filter((e) => e.kind === 'moon').length,
            passive ? 4 : 2,
        );
        assert.equal(b.evolved(3), passive);
        assert.equal(b.evolved(2), false);
    }
});
test('第一次击杀不会因为组合追加攻击而重复发放', () => {
    const b = ready();
    b.enemies[0].hp = 1;
    b.ranks = [5, 5, 0];
    b.extras = [5, 1, 1, 1, 1];
    b.frost = 5;
    b.step(20, still);
    assert.equal(b.kills, 1);
    assert.equal(b.inventory.kills, 1);
});
