import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { SKILLS } from '../configs/skills.ts';
import { RULES } from '../configs/battle.ts';
import { hitHud, drawHud } from '../client/mini/hud.ts';
import { loadImages } from '../client/mini/host.ts';
import { skillChoice, choiceToggleY } from '../client/skillChoice.ts';
import { switching } from './sk03-scenes.mjs';

const field = { paused: false, strip: true, stick: null, notice: '' };
test('晨曦徽章按技能取图，保留当前候选和首级基础值', () => {
    const b = new Battle();
    b.level = 2;
    b.points = 1;
    const before = JSON.stringify(b);
    const cards = b.offers.map(i => skillChoice(b, i));
    assert.deepEqual(cards.map(c => [c.badge, c.title, c.label, c.value, c.hint]), [
        [0, '焰刃环', '伤害', '44', '焰刃环5 + 生命之泉1'],
        [1, '引雷剑', '伤害', '34', '引雷剑5 + 灵感1'],
        [2, '流风斩', '基础攻击', '+6', ''],
    ]);
    assert.ok(cards.every(c => !c.goal && !c.combo));
    assert.equal(JSON.stringify(b), before);
    const mage = new Battle('法师');
    assert.equal(skillChoice(mage, 2).icon, 'star');
    assert.equal(skillChoice(mage, 2).badge, -1);
    for (const job of ['剑士', '法师', ...Object.keys(SKILLS.branches)]) {
        b.job = job;
        for (let i = 0; i < SKILLS.cards.length; i++) {
            const c = skillChoice(b, i);
            assert.ok(c.ink && c.tint && c.title && c.kind && c.label && c.icon);
            assert.match(c.value, /^[+−]?\d+%?$/);
        }
    }
});

test('被动卡带出对应主动技能的进化名', () => {
    const b = new Battle();
    b.ranks[1] = RULES.evolution;
    assert.equal(skillChoice(b, 7).hint, '组合进化 · 紫电天网');
    b.extras[4] = 1;
    assert.equal(skillChoice(b, 7).hint, '已组合 · 紫电天网');
});

test('合招指针与本次可换组技能同序，预览不扣点', () => {
    const b = switching();
    const cards = b.offers.map(i => skillChoice(b, i, 0));
    assert.deepEqual(cards.map(c => c.goal), ['', '焚月剑轮', '']);
    assert.equal(cards[1].title, '飞剑轮 2');
    assert.equal(cards[1].hint, '解锁 · 可换组');
    assert.equal(cards[1].value, '62');
    assert.equal(b.points, 1);
    assert.deepEqual(b.offers, [2, 3, 5]);
});

test('整卡命中，缝隙和摇杆不触发，觉醒时升级入口让位', () => {
    const b = switching();
    for (const [i, x] of [67, 195, 322].entries()) {
        assert.equal(hitHud(x, 602, b, field), i);
        assert.equal(hitHud(x, 685, b, field), i);
    }
    for (const x of [131, 259]) assert.equal(hitHud(x, 642, b, field), null);
    assert.equal(hitHud(68, 551, b, field), null);
    assert.equal(hitHud(335, 543, b, field), 'pick');
    assert.equal(hitHud(335, 232, b, field), null);
    b.job = '御剑使';
    b.level = RULES.awakenAt;
    assert.equal(choiceToggleY(b), 232);
    assert.equal(hitHud(318, 542, b, field), 'awaken');
    assert.equal(hitHud(335, 232, b, field), 'pick');
});

test('徽章缺图退回原技能图集，仍可选卡', async () => {
    const images = await loadImages({ createImage: () => ({
        set src(path) { path.endsWith('skill_badges.webp') ? this.onerror() : this.onload(); },
    }) });
    assert.equal(images.skill_badges, undefined);
    const labels = [];
    const g = new Proxy({
        createLinearGradient: () => ({ addColorStop() {} }),
        fillText: text => labels.push(text),
        measureText: () => ({ width: 18 }),
        drawImage: img => assert.ok(img),
    }, { get: (o,k) => o[k] ?? (() => {}) });
    const b = new Battle();
    b.level = 2;
    b.points = 1;
    drawHud(g, b, { ...field }, images.gear, images.hero, images.map_button, images.wardrobe_items);
    for (const text of ['收起 ×1', '焰刃环', '引雷剑', '流风斩', '44', '34', '+6'])
        assert.ok(labels.includes(text), text);
});
