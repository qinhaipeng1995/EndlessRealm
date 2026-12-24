import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { createWaves, stepWaves } from '../shared/waves.ts';
import { journal, deal, total, victory } from '../shared/journal.ts';
import { localAction } from '../client/mini/visit.ts';

const outside = { x: 195, y: 393 };
function sample() {
    const b = new Battle('剑士', 793);
    Object.assign(b, { started: true, front: '0,0', player: { ...outside }, enemies: [], waves: createWaves(), wave: 15 });
    stepWaves(b, 0);
    const e = b.enemies.find(e => e.boss);
    Object.assign(e, { hp: 281, x: 195, y: 370 });
    b.journal.elapsed = 600;
    b.strike(e, 100, false, false, false, 0);
    assert.equal(e.hp, 188);
    return { b, id: e.id };
}
for (const count of [0, 1, 3]) {
    test('UX17 最近首领 93 + 188 = 281，复活 ' + count + ' 次', () => {
        const { b, id } = sample();
        for (let i = 0; i < count; i++) {
            b.hp = 0;
            b.journal.chain = 5;
            assert.equal(localAction(b, { type: 'revive' }, () => true), '');
            assert.equal(b.journal.chain, 0);
            b.player = { ...outside };
        }
        const q = b.enemies.find(e => e.boss);
        assert.deepEqual([q.id, q.hp], [id, 188]);
        b.journal.elapsed += 7200;
        b.strike(q, 999999, false, false, false, 1);
        assert.equal(total(b.journal.damage), 281);
        assert.equal(total(b.journal.last.damage), 281);
        assert.deepEqual(b.journal.last.damage.slice(0, 2), [93, 188]);
        assert.equal(b.journal.last.elapsed, 7200);
        assert.equal(b.journal.shards, 3);
        assert.equal(b.effects.filter(e => e.kind === 'bounty').length, 1);
    });
}
test('UX17 复活写入失败或非法退波不丢失战报，不产生奖励', () => {
    const { b } = sample();
    b.hp = 0;
    const before = structuredClone(b.journal);
    assert(!b.revive(false, 13));
    assert.match(localAction(b, {type: 'revive'}, () => false), /保存失败/);
    assert.deepEqual(b.journal, before);
    assert.equal(b.journal.shards, 0);
});
test('UX17 跨区交替攻击和队友尾刀，旧快照读回后各区保留本人伤害', () => {
    let j = journal();
    delete j.paused;
    j.elapsed = 30;
    deal(j, '0,0:7', 2, 150, 72);
    j.elapsed = 50;
    deal(j, '1,-2:7', 3, 150, 19);
    j = JSON.parse(JSON.stringify(j));
    j.elapsed = 130;
    deal(j, '0,0:7', 14, 78, 500);
    victory(j, '0,0:7', 'king');
    assert.deepEqual([j.last.elapsed, total(j.last.damage), j.last.damage[14]], [100, 150, 78]);
    deal(j, '0,0:8', 4, 100, 12);
    j.elapsed = 145;
    victory(j, '1,-2:7', 'queen');
    assert.deepEqual([j.last.elapsed, total(j.last.damage)], [95, 19]);
    assert.deepEqual(Object.keys(j.paused), []);
    victory(j, '0,0:8', 'elder');
    assert.equal(total(j.last.damage), 12);
    assert.equal(total(j.damage), 181);
});
test('UX17 同区新编号不会继承旧目标，切换冒险后从零开始', () => {
    const j = journal();
    deal(j, '0,0:1', 1, 100, 37);
    deal(j, '0,0:2', 1, 100, 18);
    victory(j, '0,0:2', 'king');
    assert.equal(total(j.last.damage), 18);
    const fresh = journal();
    victory(fresh, '0,0:2', 'king');
    assert.equal(total(fresh.last.damage), 0);
});
