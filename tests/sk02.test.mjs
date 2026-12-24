import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS as S } from '../configs/skills.ts';
import { Battle } from '../shared/battle.ts';
import { SkillTrial } from '../shared/skillTrial.ts';
import {
    groupOf,
    activeIds,
    eligible,
    fusionPower,
} from '../shared/skillValues.ts';
import { EffectBudget } from '../client/feedback.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { createParty, addMember, restoreParty } from '../shared/party.ts';
import { splitTraveler, enterTraveler } from '../server/traveler.mjs';
import { pairChoice, pairSummary, nextFusion } from '../client/fusionInfo.ts';
import { beginShow, showing } from '../client/fusionShow.ts';
import { style } from '../client/skillQuality.ts';
import { example, full } from './sk02-scenes.mjs';
const recipes = S.fusion.recipes;
const extra = (b, id) =>
    b.effects.filter((f) => f.kind === 'hit' && f.sourceSkill === 10 + id);
function arena(id, n = 5) {
    const r = recipes[id],
        b = Battle.practice('剑士', r.carrier, r);
    b.started = true;
    b.enemies = Array.from({ length: 6 }, (_, k) => ({
        ...b.enemies[0],
        kind: 'jelly',
        id: k + 1,
        elite: false,
        boss: false,
        hp: 99999,
        max: 99999,
        x: b.player.x + 65 + k * 10,
        y: b.player.y,
    }));
    b.formation = groupOf(id);
    for (const i of [r.source, r.carrier]) {
        if (i === 8) b.frost = n;
        else if (i === 3) b.extras[0] = n;
        else b.ranks[i] = n;
    }
    return b;
}
test('SK02 两职业六招三阶全部由战斗步骤触发，试招只统计真实命中', () => {
    for (const job of ['剑士', '法师'])
        for (const r of recipes)
            for (let tier = 0; tier < 3; tier++) {
                const demo = new SkillTrial(
                    job,
                    r.carrier,
                    tier,
                    undefined,
                    false,
                    r,
                );
                let fired = false,
                    damage = 0;
                while (!demo.tick()) {
                    const b = demo.battle;
                    if (
                        b.effects.some(
                            (f) =>
                                f.spell === r.icon &&
                                f.fusion === tier + 1 &&
                                (r.icon !== 'lotus' || f.path?.length),
                        )
                    )
                        fired = true;
                    damage += b.effects
                        .filter((f) => !f.time && f.kind === 'hit')
                        .reduce((s, f) => s + f.amount, 0);
                }
                assert.ok(fired, job + r.name + tier);
                assert.equal(demo.damage, damage);
            }
});
test('SK02 低等级取档，来源上限五级，寒霜不加伤', () => {
    for (let id = 0; id < 6; id++)
        for (let n = 2; n < 6; n++) {
            const r = recipes[id],
                tier = [1, 1, 2, 3][n - 2];
            const expected =
                id === 2
                    ? 0
                    : r.source === 0
                      ? [6, 14, 25, 40][n - 2]
                      : [10, 20, 36, 56][n - 2];
            assert.equal(fusionPower(r, n, tier, n), expected);
            assert.equal(
                fusionPower(r, 17, tier, n),
                fusionPower(r, 5, tier, n),
            );
            assert.equal(eligible(arena(id, n).skills, id), tier);
        }
});
test('SK02 旧档默认保留原组，手动确认不扣点、不刷新冷却、旧版本拒绝', () => {
    const b = full();
    b.formation = -1;
    b.pairVersion = 0;
    b.restorePairs();
    assert.deepEqual(activeIds(b.skills, b.activeGroup), [0, 1]);
    const before = [
        b.skills,
        b.moon,
        b.bolt,
        b.fire,
        b.iceReady,
        b.points,
        b.inventory,
    ];
    const cmd = pairChoice(b, 2);
    assert.deepEqual(pairSummary(b, cmd), [
        '焚月剑轮、霜雷莲华',
        '寒霜剑域、天火雷暴',
    ]);
    for (const args of [
        { recipe: -1 },
        { recipe: 6 },
        { recipe: 3.5 },
        { recipe: '3' },
        { spent: -1 },
        { version: 8 },
        { recipe: 1 },
    ])
        assert.match(applyPartyAction(b, { ...cmd, ...args }), /搭配已更新/);
    assert.equal(applyPartyAction(b, cmd), '');
    assert.deepEqual(
        [b.skills, b.moon, b.bolt, b.fire, b.iceReady, b.points, b.inventory],
        before,
    );
    assert.equal(applyPartyAction(b, pairChoice(b, 3)), '');
    assert.match(applyPartyAction(b, cmd), /搭配已更新/);
    assert.deepEqual(activeIds(b.skills, b.activeGroup), [3, 5]);
    const low = example();
    assert.ok(applyPartyAction(low, pairChoice(low, 2)));
    assert.equal(nextFusion(low.skills, 3, low.formation).recipe.icon, 'ember');
    low.learn(3);
    assert.equal(low.activeGroup, 0);
    low.points = 2;
    low.learn(8);
    low.learn(1);
    assert.equal(low.activeGroup, 0);
});
test('SK02 切换清除已有蓄势，换房与重连只恢复本人偏好，旧角色不带新字段仍可进房', () => {
    const p = createParty(2026),
        b = addMember(p, 1, '剑士'),
        peer = addMember(p, 2, '法师');
    Object.assign(b, full());
    b.frostArmed = true;
    assert.equal(applyPartyAction(b, pairChoice(b, 3)), '');
    assert.equal(b.frostArmed, false);
    assert.equal(peer.activeGroup, -1);
    const copy = restoreParty(JSON.parse(JSON.stringify(p))).members[1];
    assert.equal(copy.activeGroup, 2);
    const { hero } = splitTraveler(b);
    const traveler = (h) => enterTraveler(createParty(2030), 1, '剑士', h);
    assert.equal(traveler(hero).activeGroup, 2);
    delete hero.formation;
    delete hero.pairVersion;
    assert.equal(traveler(hero).activeGroup, 0);
});
test('SK02 寒霜末段只蓄一次，命中非首领 450/600/750/900 毫秒且无附伤', () => {
    for (let n = 2; n <= 5; n++) {
        const b = arena(2, n);
        b.enemies[0].boss = true;
        b.act();
        assert.equal(b.frostArmed, false);
        for (let i = 1; i < 3; i++) {
            b.timer += 460;
            b.act();
        }
        assert.equal(b.frostArmed, true);
        b.moon = 0;
        b.effects = [];
        b.act();
        assert.equal(b.frostArmed, false);
        assert.equal(b.enemies[0].slowMs ?? 0, 0);
        assert.equal(b.enemies[1].slowMs, [450, 600, 750, 900][n - 2]);
        assert.equal(extra(b, 2).length, 0);
        b.moon = 0;
        b.effects = [];
        b.act();
        assert.ok(!b.effects.some((f) => f.spell === 'glacier'));
    }
});
test('SK02 御雷按距离传导，四向共用次数，不传首个目标，不从击杀目标起跳', () => {
    for (let n = 2; n <= 5; n++) {
        const b = arena(3, n);
        b.extras[3] = 1;
        b.enemies[0].hp = 1;
        b.enemies.at(-1).y += 200;
        b.moon = 0;
        b.act();
        const targets = extra(b, 3).map((f) => f.targetId);
        assert.deepEqual(targets, [3, 4, 5].slice(0, [1, 1, 2, 3][n - 2]));
        assert.equal(
            b.effects.filter((f) => f.spell === 'volta' && f.path).length,
            1,
        );
        assert.equal(b.effects.filter((f) => f.kind === 'bolt').length, 0);
    }
});
test('SK02 天火只引爆本轮带火目标，三目标封顶，追雷不重复引爆', () => {
    const b = arena(4);
    b.extras[4] = 1;
    b.act();
    assert.equal(extra(b, 4).length, 0);
    b.bolt = 0;
    b.act();
    assert.equal(extra(b, 4).length, 3);
    assert.equal(new Set(extra(b, 4).map((f) => f.targetId)).size, 3);
    b.effects = [];
    b.bolt = 0;
    b.act();
    assert.equal(extra(b, 4).length, 0);
});
test('SK02 冰火双生只在阵内重叠有效，每阵最多一轮三目标', () => {
    const b = arena(5);
    b.act();
    b.fire = 0;
    b.act();
    assert.equal(extra(b, 5).length, 3);
    b.fire = 0;
    b.timer += 460;
    b.act();
    assert.equal(extra(b, 5).length, 3);
    const outside = arena(5);
    outside.act();
    for (const e of outside.enemies) e.y += 125;
    outside.fire = 0;
    outside.act();
    assert.equal(extra(outside, 5).length, 0);
});
test('SK02 飘字只汇总同源同目标同类的短时命中，原战斗事件保持原值', () => {
    const d = new EffectBudget();
    const hit = {
        kind: 'hit',
        targetId: 1,
        sourceSkill: 0,
        time: 90,
        amount: 100,
        channel: 'elemental',
        x: 0,
        y: 0,
    };
    const events = [
        hit,
        { ...hit, time: 62 },
        { ...hit, time: 30, amount: 68 },
        ...[
            { time: 0 },
            { sourceSkill: 1 },
            { targetId: 2 },
            { channel: 'physical' },
            { kind: 'hurt' },
            { matchup: 'weak' },
        ].map((o) => ({ ...hit, ...o })),
    ];
    d.begin(false, events);
    assert.equal(d.read(hit).amount, 268);
    assert.equal(d.read(hit).hits, 3);
    assert.equal(hit.amount, 100);
    assert.equal(d.allow(events[1]), false);
    for (const f of events.slice(3)) assert.equal(d.read(f).hits, undefined);
});
test('SK02 演出遇预警、保护、精简及切页中断，升阶与重载不重播', () => {
    const b = full();
    const start = () => beginShow(b, '焚月剑轮 · 一阶');
    start();
    assert.equal(showing(b, false), true);
    b.enemies[0].warning = {};
    assert.equal(showing(b, false), false);
    delete b.enemies[0].warning;
    assert.equal(showing(b, false), false);
    start();
    b.shield = 400;
    assert.equal(showing(b, false), false);
    b.shield = 0;
    start();
    style.change(2);
    assert.equal(showing(b, false), false);
    style.change(1);
    start();
    assert.equal(showing(b, true), false);
    beginShow(b, '焚月剑轮 · 二阶');
    assert.equal(showing(b, false), false);
    for (let i = 0; i < 3; i++) {
        style.change(i);
        assert.equal(style.peer(false), [0.43, 0.26, 0.09][i]);
        assert.equal(style.peer(true), 0.09);
    }
    style.change(1);
});
