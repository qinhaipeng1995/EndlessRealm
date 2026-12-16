import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { tip, comboTip, skillLine } from '../client/skillInfo.ts';
import { SkillBook } from '../client/mini/skills.ts';
import { SKILLS } from '../configs/skills.ts';

test('普攻范围封顶后，升级页不再展示已封顶的增益', () => {
    const b = new Battle();
    assert.match(tip(b, 2, 4), /距离 158/);
    assert.equal(tip(b, 2, 6), '基础攻击 +6');
    assert.equal(tip(b, 2, 13), '基础攻击 +6');
    b.job = '御剑使';
    assert.match(skillLine(b, 2, 12), /距离 190 · 横扫 180°/);
    b.job = '法师';
    assert.match(skillLine(b, 2, 8), /射程 210 · 溅射 72/);
    assert.equal(tip(b, 2, 9), '基础攻击 +6');
});

test('组合前后主动与被动任意次序均可触发，图鉴演示按所选技能映射', () => {
    const b = new Battle();
    b.level = 60;
    b.points = 54;
    const book = new SkillBook(b);
    assert.equal(book.touch(288, 35), 2);
    for (const [row, c] of SKILLS.combos.entries()) {
        for (const x of [107, 283]) {
            book.touch(x, 251 + 69 * row);
            assert.equal(book.touch(288, 35), c.active);
        }
        for (let i = 0; i < 4; i++) b.learn(c.active);
        assert.equal(comboTip(b, c.active).changed, false);
        if (row % 2 === 0) b.learn(c.passive);
        else b.learn(c.active);
        const last = row % 2 === 0 ? c.active : c.passive;
        assert.equal(comboTip(b, last).changed, true);
        b.learn(last);
        assert.ok(b.evolved(c.active));
        assert.equal(comboTip(b, last).changed, false);
    }
    assert.equal(book.touch(348, 35), 'close');
});

test('五级强化与被动组合分别计算月轮方向、冷却、冰爆', () => {
    const b = new Battle();
    assert.match(skillLine(b, 0, 5), /冷却 2.4秒/);
    assert.match(tip(b, 3, 5), /双向/);
    assert.doesNotMatch(skillLine(b, 8, 5), /末段/);
    b.extras = [5, 1, 1, 1, 8];
    assert.match(tip(b, 3, 6), /四向/);
    assert.match(skillLine(b, 1, 5), /冷却 0.952秒/);
    assert.match(skillLine(b, 8, 5), /末段 78 半径 130.5/);
    assert.match(skillLine(b, 8, 12), /末段 148 半径 135/);
});
