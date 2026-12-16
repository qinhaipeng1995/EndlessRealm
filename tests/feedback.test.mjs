import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KillChain, EffectBudget } from '../client/feedback.ts';
import { FEEDBACK as C } from '../configs/feedback.ts';
import { Battle } from '../shared/battle.ts';

test('连斩只计新击杀，重复快照、暂停与过期', () => {
    const b = new Battle(),
        c = new KillChain();
    b.kills = 60;
    c.observe(b);
    assert.equal(c.count, 0);
    b.kills += 12;
    c.observe(b);
    c.observe(b);
    assert.equal(c.count, 12);
    b.timer = C.chainMs;
    c.observe(b);
    assert.equal(c.count, 0);
    b.kills++;
    c.observe(b);
    assert.equal(c.count, 1);
});
test('重连、阵亡、跨区及回滚清空连斩', () => {
    const b = new Battle(),
        c = new KillChain();
    b.front = '1';
    b.timer = 100;
    c.observe(b);
    for (const key of ['reset', 'hp', 'front', 'kills', 'timer']) {
        b.kills += 10;
        c.observe(b);
        assert.equal(c.count, 10);
        if (key !== 'reset') b[key] = key === 'front' ? '2' : 0;
        c.observe(b, key === 'reset');
        assert.equal(c.count, 0);
        b.hp = 100;
    }
});
test('密集特效按类型限量，伤害数字避让，不丢受伤或掉落', () => {
    const fx = new EffectBudget();
    for (const quiet of [true, false]) {
        fx.begin(quiet);
        const limits = quiet ? C.quiet : C.regular;
        for (const kind of ['hit', 'pet', 'burst']) {
            let n = 0;
            for (let i = 0; i < 130; i++) {
                const f = { kind, amount: 1, x: i * 40, y: 0, time: 0 };
                if (fx.allow(f)) n++;
                if (kind === 'hit') assert.equal(fx.allow(f), false);
            }
            assert.equal(n, limits[kind]);
        }
        for (const kind of ['hurt', 'loot', 'pickup', 'burst'])
            assert.ok(fx.allow({ kind, amount: 3 }));
    }
});
