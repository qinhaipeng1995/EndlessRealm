import test from 'node:test';
import assert from 'node:assert/strict';
import { SkillTrial } from '../shared/skillTrial.ts';
import { Battle } from '../shared/battle.ts';

test('固定靶场复用两职业结算，无掉落、刷波或存档进度', () => {
    for (const job of ['法师', '剑士']) {
        for (const [id, expected] of [
            [0, job === '法师' ? [4, 7, 7] : [6, 9, 9]],
            [1, [3, 7, 8]],
            [2, job === '剑士' ? [6, 6, 18] : [1, 1, 3]],
            [3, [2, 3, 5]],
            [8, [6, 9, 10]],
        ]) {
            for (let i = 0; i < 3; i++) {
                const tr = new SkillTrial(job, id, i);
                const b = tr.battle;
                const inventory = JSON.stringify(b.inventory);
                for (let j = 0; j < 110 && !tr.tick(); j++) {}
                assert.equal(tr.hits, expected[i], job + ' ' + id + ' ' + i);
                assert.equal(
                    tr.damage,
                    b.enemies.reduce((n, e) => n + e.max - e.hp, 0),
                );
                assert.equal(tr.healed, id === 0 && i === 2 ? 4 : 0);
                assert.deepEqual(
                    [b.wave, b.kills, b.level, b.points],
                    [1, 0, 1, 0],
                );
                assert.equal(JSON.stringify(b.inventory), inventory);
            }
        }
    }
});
test('星弹溅射固定在命中点，击退不扩大判定', () => {
    const b = Battle.practice('法师', 2);
    b.started = true;
    b.enemies = [245, 298].map((x, i) => ({
        ...b.enemies[0],
        x,
        y: 345,
        id: i + 1,
        hp: 1000,
        max: 1000,
    }));
    for (const dt of [1, 115]) {
        b.advanceActor(dt, { x: 0, y: 0 });
        b.act();
    }
    assert.ok(b.enemies[0].x > 245);
    assert.equal(b.enemies[1].hp, 1000);
    assert.equal(b.effects.find((f) => f.kind === 'star').path[0].x, 245);
});
test('组合事件保留施法时等级、方向、追击、末段与实际回复', () => {
    for (const [id, kind, stages] of [
        [1, 'bolt', [1, 2]],
        [3, 'moon', [4, 4, 4, 4]],
        [8, 'ice', [1, 2, 3]],
    ]) {
        const tr = new SkillTrial('剑士', id, 2);
        const seen = [];
        do {
            for (const f of tr.battle.effects)
                if (f.kind === kind && f.time === 0) {
                    assert.equal(f.rank, 5);
                    assert.equal(f.combo, true);
                    seen.push(f.stage);
                }
        } while (!tr.tick());
        assert.deepEqual(seen, stages);
    }
    const tr = new SkillTrial('法师', 0, 2);
    tr.battle.hp = tr.battle.maxHealth - 1;
    tr.tick();
    tr.battle.ranks[0]++;
    const fx = tr.battle.effects.find((f) => f.kind === 'ring');
    assert.equal(fx.heal, 1);
    assert.equal(fx.rank, 5);
});
