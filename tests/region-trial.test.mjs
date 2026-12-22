import assert from 'node:assert/strict';
import test from 'node:test';
import { RegionTrial } from '../client/mini/regionTrial.ts';
import { regionalAdvice } from '../client/mini/combatCues.ts';
import { enemySpec } from '../shared/waves.ts';

function run(id, mage) {
    const d = new RegionTrial(id, mage);
    d.begin(1, 0, 0);
    d.release(1);
    for (let t = 0; t <= 4200; t += 20) d.update(t);
    assert.equal(d.battle.timer, 4000);
    assert.equal(d.ended, true);
    assert.equal(d.playing, false);
    assert.equal(d.battle.enemies.length, 1);
    assert.equal(d.battle.kills, 0);
    return d;
}

test('地域试炼沿用职业伤害和防御差异，灵龟只回一次，近卫换盾', () => {
    for (let id = 1; id <= 6; id++) {
        const sword = run(id, false),
            mage = run(id, true);
        assert.equal(mage.dealt > sword.dealt, [1, 5].includes(id));
        for (const d of [sword, mage]) {
            if (id === 2) {
                assert.ok(d.enemy.restored);
                assert.equal(d.dealt, 230 + 96 - d.enemy.hp);
            }
            if (id === 6) assert.equal(enemySpec(d.enemy).physical, 8);
        }
    }
});

test('第一冲后保留第二冲提示，后台暂停不推进战斗', () => {
    const d = new RegionTrial(5, false);
    const tip = () =>
        regionalAdvice(d.enemy, !!d.enemy.warning, d.battle.player);
    d.begin(1, 0, 0);
    assert.match(tip(), /一冲/);
    for (let t = 0; t <= 800; t += 20) d.update(t);
    assert.equal(tip(), '还有一冲');
    d.suspend();
    d.update(9000);
    assert.equal(d.battle.timer, 800);
    d.begin(2, 0, 0);
    for (let t = 9000; t <= 9260; t += 20) d.update(t);
    assert.match(tip(), /二冲/);
});
