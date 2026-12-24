import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../shared/battle.ts';
import { SkillTrial } from '../shared/skillTrial.ts';
import { SKILLS } from '../configs/skills.ts';
import { fusionPower, fusionTier } from '../shared/skillValues.ts';
import {
    nextFusion,
    progressHint,
    upgradeMessage,
} from '../client/fusionInfo.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { createParty, addMember, restoreParty } from '../shared/party.ts';
import { damageToEnemy } from '../shared/waves.ts';

const [fire, storm] = SKILLS.fusion.recipes;
const still = { x: 0, y: 0 };
const ofKind = (b, kind) => b.effects.filter((f) => f.kind === kind);
function arena(job = '剑士', count = 1) {
    const b = Battle.practice(job, 3);
    b.started = true;
    b.enemies = Array.from({ length: count }, (_, i) => ({
        ...b.enemies[0],
        kind: 'jelly',
        elite: false,
        id: i + 1,
        x: b.player.x + 72 + i * 9,
        y: b.player.y,
        hp: 99999,
        max: 99999,
    }));
    return b;
}
function armed() {
    const b = arena();
    b.ranks[0] = 3;
    b.extras[0] = 3;
    b.moon = 100;
    b.act();
    b.effects = [];
    b.moon = 0;
    return b;
}
test('SK01 按较低等级升阶，超过 5 级只封顶额外威力，两种选取顺序等价', () => {
    for (const recipe of [fire, storm])
        for (let a = 0; a <= 12; a++)
            for (let c = 0; c <= 12; c++) {
                const values = Array(9).fill(0);
                values[recipe.source] = a;
                values[recipe.carrier] = c;
                const expected = Math.min(a,c)===2?1:Math.max(0, Math.min(3, Math.min(a, c) - 2));
                assert.equal(fusionTier(a, c), expected);
                const power =
                    recipe === fire
                        ? 30 + 14 * Math.min(a, 5)
                        : 25 + 9 * Math.min(a, 5);
                const rate = Math.min(a,c)===2?(recipe===fire?12:24):(
                    recipe === fire ? [0, 20, 30, 40] : [0, 40, 60, 80]
                )[expected];
                assert.equal(
                    fusionPower(recipe, a, expected,c),
                    Math.floor((power * rate) / 100),
                );
                for (const id of [recipe.source, recipe.carrier]) {
                    const change = nextFusion(values, id);
                    const after = fusionTier(
                        a + Number(id === recipe.source),
                        c + Number(id === recipe.carrier),
                    );
                    assert.equal(!!change, after > expected);
                    if (change) assert.equal(change.recipe, recipe);
                }
            }
});
test('SK01 原有组合进化和合招同次触发，成功反馈保留两项', () => {
    const b = arena();
    b.ranks[0] = 4;
    b.extras[0] = 5;
    b.extras[1] = 1;
    assert.match(upgradeMessage(b, 0), /焚月剑轮 · 三阶.*赤焰风暴/);
    b.job = '血怒战士';
    assert.match(upgradeMessage(b, 0), /狂怒旋风/);
    b.frost = 3;
    b.job = '元素术士';
    assert.match(progressHint(b, b.skills, storm), /缚雷链再升 2 级/);
});
test('SK01 火环当步不能追补月轮，无目标不消耗，蓄火不叠层', () => {
    const b = arena();
    b.ranks[0] = b.extras[0] = 3;
    b.act();
    assert.equal(ofKind(b, 'moon')[0].fusion, undefined);
    assert.equal(ofKind(b, 'ring')[0].fusion, 1);
    b.fire = 0;
    b.act();
    const hold = b.enemies;
    b.enemies = [];
    b.moon = 0;
    b.act();
    b.effects = [];
    b.enemies = hold;
    b.act();
    assert.equal(ofKind(b, 'moon')[0].fusion, 1);
    assert.equal(
        ofKind(b, 'hit').at(-1).amount,
        damageToEnemy(b.enemies[0], 14, 'elemental'),
    );
    b.moon = 0;
    b.act();
    assert.equal(ofKind(b, 'moon').at(-1).fusion, undefined);
});
test('SK01 原地空放火环不蓄火，附火只在实际命中后产生', () => {
    const b = arena();
    b.ranks[0] = b.extras[0] = 3;
    b.enemies[0].x = b.player.x + 220;
    b.moon = 100;
    b.act();
    assert.equal(ofKind(b, 'ring')[0].fusion, undefined);
    b.moon = 0;
    b.act();
    assert.equal(ofKind(b, 'moon')[0].fusion, undefined);
});
test('SK01 四向交叉对同一目标只追加一次元素伤害，剑势、回血和被动不重触发', () => {
    const b = armed();
    b.ranks[0] = b.extras[0] = 5;
    b.extras[3] = b.extras[1] = 1;
    b.hp = 80;
    const target = b.enemies[0];
    target.x = b.player.x + 1;
    b.act();
    assert.equal(ofKind(b, 'moon').length, 4);
    assert.equal(ofKind(b, 'moon').filter((f) => f.lead).length, 1);
    assert.equal(
        ofKind(b, 'hit').filter((f) => f.channel === 'elemental').length,
        1,
    );
    assert.equal(b.hp, 80);
    assert.equal(b.swordChain, 1);
});
test('SK01 额外伤害击杀只结算一次，致死月轮不追击尸体', () => {
    for (const remainder of [0, 1]) {
        const b = armed(),
            target = b.enemies[0];
        target.hp = damageToEnemy(target, 74, 'physical') + remainder;
        b.act();
        assert.equal(b.kills, 1);
        assert.equal(ofKind(b, 'hit').length, 1 + remainder);
    }
});
test('SK01 清空施法、死亡、换角及旧档载入不保留临时火种，已学等级继续有效', () => {
    for (const reset of ['clearCast', 'clearEmber', 'death', 'save']) {
        let b = armed();
        if (reset === 'save')
            b = Object.assign(new Battle(), JSON.parse(JSON.stringify(b)));
        else if (reset === 'death') {
            b.takeHit(5000);
            b.hp = 120;
        } else b[reset]();
        b.act();
        assert.equal(ofKind(b, 'moon')[0].fusion, undefined);
        assert.equal(fusionTier(b.skills[0], b.skills[3]), 1);
    }
});
test('SK01 第三段按阵心距离取三只存活目标，越界不追雷、不消耗原雷冷却', () => {
    const b = arena('法师', 6);
    b.frost = b.ranks[1] = 3;
    b.bolt = 9999;
    b.act();
    b.advanceActor(460, still);
    b.act();
    assert.ok(ofKind(b, 'ice').every((f) => !f.path));
    const targets = b.enemies;
    targets[0].hp = 1;
    targets[1].x += 130;
    const spy = targets.slice(2);
    spy.forEach((e, i) => {
        e.elite = true;
        e.x = b.field.x + [32, 12, 21, 50][i];
    });
    b.advanceActor(460, still);
    b.act();
    const last = ofKind(b, 'ice').at(-1);
    assert.equal(last.fusion, 1);
    assert.deepEqual(
        last.path.map((p) => p.x),
        [spy[1].x, spy[2].x, spy[0].x],
    );
    assert.equal(b.bolt, 9999 - 920);
    assert.equal(ofKind(b, 'bolt').length, 0);
    assert.equal(b.kills, 1);
    const after = spy.map((e) => e.hp);
    assert.equal(after[3] - after[2], damageToEnemy(spy[2], 20, 'elemental'));
});
test('SK01 冰阵末段空场不落雷，首领不附加冻结', () => {
    const b = arena('法师');
    b.frost = b.ranks[1] = 5;
    b.job = '元素术士';
    b.enemies[0].boss = true;
    b.act();
    assert.ok(!b.enemies[0].freezeMs);
    b.enemies = [];
    for (let i = 0; i < 2; i++) {
        b.advanceActor(460, still);
        b.act();
    }
    assert.equal(ofKind(b, 'ice').at(-1).path, undefined);
});
test('SK01 两组同时生效、两类职业和全部转职独立计算', () => {
    for (const job of ['剑士', '法师', ...Object.keys(SKILLS.branches)]) {
        const b = arena();
        b.job = job;
        b.ranks[0] = b.ranks[1] = b.extras[0] = b.frost = 4;
        b.moon = 920;
        b.act();
        for (let i = 0; i < 2; i++) {
            b.advanceActor(460, still);
            b.act();
        }
        assert.equal(ofKind(b, 'moon').at(-1).fusion, 2);
        assert.equal(ofKind(b, 'ice').at(-1).path.length, 1);
    }
});
test('SK01 同平台房间只扣本人一点，重发和过期候选不结算，恢复快照不吞原技能', () => {
    const party = createParty(2026);
    const b = addMember(party, 1, '剑士');
    const peer = addMember(party, 2, '法师');
    for (const [i, id] of [...'00081383813'].entries()) {
        b.level = i + 2;
        b.points = 1;
        const action = { type: 'learn', spent: i + 1, index: +id };
        assert.equal(applyPartyAction(b, action), '');
        assert.equal(applyPartyAction(b, action), '技能选项已更新');
        assert.equal(b.points, 0);
    }
    assert.equal(peer.skills[0], 0);
    const fresh = restoreParty(JSON.parse(JSON.stringify(party))).members[1];
    assert.deepEqual(fresh.skills, b.skills);
    assert.equal(fusionTier(fresh.skills[0], fresh.skills[3]), 1);
    fresh.level++;
    fresh.points++;
    assert.equal(
        applyPartyAction(fresh, { type: 'learn', spent: 12, index: 3 }),
        '技能选项已更新',
    );
    assert.equal(fresh.points, 1);
});
test('SK01 独立试招三阶使用战斗真实触发，不写玩家等级', () => {
    for (const job of ['剑士', '法师'])
        for (const r of [fire, storm])
            for (const tier of [0, 1, 2]) {
                const t = new SkillTrial(
                    job,
                    r.carrier,
                    tier,
                    undefined,
                    false,
                    r,
                );
                let ok = false;
                while (!t.tick()) {
                    if (
                        t.battle.effects.some(
                            (f) =>
                                f.fusion === tier + 1 &&
                                (r === fire
                                    ? f.kind === 'moon'
                                    : f.kind === 'ice' && f.path?.length),
                        )
                    )
                        ok = true;
                }
                assert.ok(ok);
            }
});
