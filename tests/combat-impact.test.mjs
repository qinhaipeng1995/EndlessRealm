import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { CombatPulse, heavyHit } from '../client/mini/combatPulse.ts';

test('同帧优先重击，快照重发、重连、切图不重播', () => {
    const b = new Battle();
    const pulse = new CombatPulse();
    pulse.observe(b, true);
    b.timer = 100;
    b.effects = [1, 1.5].map((m) => ({
        kind: 'hit',
        amount: b.power * m,
        time: 0,
    }));
    assert.equal(pulse.observe(b, false), 'burst');
    assert.equal(pulse.observe(b, false), undefined);
    assert.equal(pulse.observe(b, true), undefined);
    b.front = 'next';
    assert.equal(pulse.observe(b, false), undefined);
    assert.equal(heavyHit({ amount: 99, matchup: 'resist' }, 24), false);
});
test('经验限频、三连与十连、断连、进化及低能力画布', () => {
    const p = new CombatPulse(),
        b = new Battle();
    p.observe(b, true);
    b.effects = [{ kind: 'pickup', time: 0 }];
    b.timer = 100;
    assert.equal(p.observe(b, false), 'pickup');
    b.timer += 50;
    assert.equal(p.observe(b, false), undefined);
    b.effects = [];
    for (const kills of [3, 10, 13]) {
        b.timer += kills === 13 ? 3100 : 50;
        b.kills = kills;
        assert.equal(p.observe(b, false), 'burst');
    }
    b.ranks[0] = 5;
    b.extras[1] = 1;
    assert.equal(p.observe(b, false), 'level');
    assert.equal(p.observe(b, false), undefined);
    p.draw({}, b);
    b.ranks[2] = 5;
    assert.equal(p.observe(b, false), 'level');
});
