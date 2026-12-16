import test from 'node:test';
import assert from 'node:assert/strict';
import { SkillTrial } from '../shared/skillTrial.ts';
import { stepWaves } from '../shared/waves.ts';
import { SKILLS } from '../configs/skills.ts';
import { attackPose } from '../client/attackArt.ts';

test('剑士扇形命中多敌只积一层，第三斩增伤，过期与清场重置', () => {
    const b = new SkillTrial('剑士', 2, 0).battle;
    const hit = () => {
        b.effects = [];
        b.pending = { id: 1, left: 0, angle: 0 };
        b.act();
        b.timer += 550;
        return b.effects.find((f) => f.kind === 'hit').amount;
    };
    const first = hit();
    assert.equal(b.swordChain, 1);
    assert.equal(hit(), first);
    assert.equal(b.swordChain, 2);
    assert.equal(hit(), Math.round(first * 1.5));
    assert.equal(b.swordChain, 0);
    hit();
    b.timer += SKILLS.chainWindow;
    assert.equal(b.swordChain, 0);
    hit();
    b.clearCast();
    assert.equal(b.swordChain, 0);
});
test('近身自动技蓄剑势，法师以敌为火阵中心且首领免控', () => {
    const sword = new SkillTrial('剑士', 0, 0);
    sword.tick();
    assert.equal(sword.battle.swordChain, 1);
    const trial = new SkillTrial('法师', 0, 0);
    const b = trial.battle;
    const [a, boss] = b.enemies;
    boss.boss = true;
    const x = a.x;
    trial.tick();
    assert.equal(b.effects.find((f) => f.kind === 'ring').x, x);
    assert.equal(a.slowMs, 650);
    assert.equal(boss.slowMs, undefined);
    assert.ok(boss.hp < boss.max);
});
test('减速只按追击时间生效，竖直踏步不横移', () => {
    function run(ms) {
        const b = new SkillTrial('法师', 2, 0).battle;
        const e = b.enemies[0];
        b.enemies = [e];
        e.slowMs = ms;
        const x = e.x;
        stepWaves(b, 20);
        assert.equal(e.slowMs, Math.max(0, ms - 20));
        return x - e.x;
    }
    assert.ok(Math.abs(run(20) / run(0) - 0.6) < 0.001);
    const b = new SkillTrial('剑士', 2, 0).battle;
    const pose = attackPose(b, { time: 60, angle: -Math.PI / 2 });
    assert.ok(Math.abs(pose.x) < 0.01 && pose.y < -12);
});
