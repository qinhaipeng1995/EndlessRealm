import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { SkillTrial } from '../shared/skillTrial.ts';
import { SkillBook } from '../client/mini/skills.ts';
import { SkillDemo } from '../client/mini/demo.ts';
import {
    openingFrame,
    openingLift,
    peerCrest,
    peerOpening,
} from '../client/awakening.ts';
import { gesture, view } from '../client/actionPolish.ts';
import { PartyLink } from '../client/partyLink.ts';

for (const base of ['剑士', '法师']) {
    for (const job of new Battle(base).branches) {
        test(job + ' 转职后开放试招，双分支、半速、重播和暂停不改本体', () => {
            const b = new Battle(base);
            assert.equal(new SkillBook(b).touch(330, 100), undefined);
            b.level = RULES.promotionAt;
            b.promote(job);
            const before = JSON.stringify(b);
            assert.equal(new SkillBook(b).touch(330, 100), 'career');
            const demo = new SkillDemo(base, 2, job);
            assert.equal(demo.trial.battle.job, job);
            assert.equal(demo.trial.battle.awakened, RULES.rageTime);
            demo.update(0);
            demo.update(100);
            assert.equal(demo.trial.battle.timer, 100);
            demo.touch(308, 614);
            demo.update(800);
            assert.equal(demo.trial.battle.timer, 100);
            demo.touch(195, 614);
            demo.touch(82, 614);
            demo.update(900);
            demo.update(1000);
            assert.equal(demo.trial.battle.timer, 40);
            demo.touch(108, 506);
            assert.equal(demo.trial.battle.awakened, 0);
            demo.touch(282, 100);
            assert.equal(demo.trial.battle.job, b.branches[1]);
            demo.touch(108, 100);
            assert.equal(demo.trial.battle.job, b.branches[0]);
            demo.touch(282, 506);
            assert.equal(demo.trial.battle.awakened, RULES.rageTime);
            assert.equal(demo.touch(348, 35), 'close');
            assert.equal(JSON.stringify(b), before);
        });
        test(job + ' 同一组靶使用真实觉醒，结束无掉落', () => {
            const results = [false, true].map((active) => {
                const tr = new SkillTrial(base, 2, 2, job, active);
                for (let i = 0; i < 450; i++) if (tr.tick()) break;
                assert.equal(tr.battle.timer, RULES.rageTime + 1000);
                assert.equal(tr.battle.enemies.length, 9);
                assert.equal(tr.battle.kills, 0);
                assert.equal(tr.battle.awakened, 0);
                return tr.damage;
            });
            assert.ok(results[1] > results[0]);
        });
        test(job + ' 起手、受击优先、释放优先、倒地清理和减动模式', () => {
            const b = new Battle(base);
            b.job = job;
            b.awakened = RULES.rageTime - 240;
            assert.ok(openingLift(b) !== 0);
            assert.ok([4, 5, 6].includes(openingFrame(b)));
            assert.equal(gesture(b, undefined, 8), openingFrame(b));
            assert.equal(peerOpening(b, true), 0);
            assert.equal(peerOpening({ ...b, hurtMs: 120 }, false), 0);
            assert.equal(peerOpening({ ...b, swing: {} }, false), 0);
            assert.equal(peerOpening({ ...b, ready: true }, false), 0);
            b.effects.push({ kind: 'hurt', time: 60 });
            assert.equal(gesture(b, undefined, 9), 9);
            b.effects.length = 0;
            const old = view.reduced;
            try {
                view.reduced = true;
                assert.equal(gesture(b, undefined, 8), 8);
            } finally {
                view.reduced = old;
            }
            b.hp = 0;
            assert.equal(openingLift(b), 0);
            assert.equal(openingFrame(b), 0);
        });
    }
}
test('重连从剩余时间继续，插值不累计，旧快照和到期清除纹章', () => {
    const b = new Battle(),
        link = new PartyLink(
            { platform: 'wx', room: '111111', seat: 1, job: '剑士' },
            () => ({}),
            () => {},
            assert.fail,
            { now: () => 100 },
        );
    const send = (awakened) =>
        link.process(
            {
                tick: 1,
                battle: JSON.parse(JSON.stringify(b)),
                peers: [
                    {
                        seat: 2,
                        hp: 5,
                        player: { x: 0, y: 0 },
                        facing: 1,
                        job: '御剑使',
                        awakened,
                    },
                ],
            },
            true,
        );
    send(1800);
    link.interpolate(120);
    link.interpolate(200);
    const actor = link.peers[0];
    assert.equal(actor.awakened, 1700);
    assert.equal(openingFrame(actor), 0);
    const arcs = [];
    const g = new Proxy(
        { arc: (...a) => arcs.push(a) },
        { get: (o, k) => o[k] ?? (() => {}) },
    );
    peerCrest(g, actor, 0, 0, true);
    assert.equal(arcs.length, 2);
    link.interpolate(2100);
    peerCrest(g, actor, 0, 0, true);
    assert.equal(arcs.length, 2);
    send(undefined);
    assert.equal(link.peers[0].awakened, undefined);
});
