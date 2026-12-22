import test from 'node:test';
import assert from 'node:assert/strict';
import { GuideDrill } from '../client/mini/guideDrill.ts';
import { RANGED } from '../configs/ranged.ts';
import { fly } from '../shared/enemyProjectiles.ts';
import { defeatInfo } from '../shared/survival.ts';

function advance(d, ms) {
    for (let t = 0; t <= ms; t += 20) d.update(t);
}
for (const [index, k] of ['bean', 'bat'].entries()) {
    const spec = RANGED[k];
    for (const job of ['剑士', '法师']) {
        test(job + ' · ' + spec.name + ' 先受击再完整躲过一轮', () => {
            const d = new GuideDrill(job, false, index, false, k);
            assert.equal(d.battle.enemies[0].cast.left, spec.cast);
            advance(d, spec.cast);
            assert.equal(d.battle.waves.shots.length, spec.spread.length);
            assert.equal(d.resolved, false);
            for (let t = spec.cast + 20; t <= 1800; t += 20) d.update(t);
            assert.ok(d.hit && d.resolved);
            for (let t = 1820; t <= 6000; t += 20) d.update(t);
            assert.ok(
                d.dodging && d.fired && d.resolved && !d.hit && !d.playing,
            );
            assert.equal(d.battle.waves.shots.length, 0);
            d.replay(true);
            assert.ok(d.ready && !d.fired && !d.resolved);
            d.begin(1, 100, 100);
            d.move(1, 100, 10);
            advance(d, 700);
            d.release(1);
            for (let t = 720; t <= 3500; t += 20) d.update(t);
            assert.ok(d.fired && d.resolved && !d.hit);
            assert.match(d.feedback, /避开飞行弹/);
        });
    }
    test(spec.name + ' 离场后仍能追溯致命弹道', () => {
        const d = new GuideDrill('法师', false, index, false, k);
        advance(d, spec.cast);
        const b = d.battle,
            damage = [0],
            sources = [];
        b.enemies.length = 0;
        fly(b.waves.shots, [b.player], 1000, damage, sources);
        b.hp = 1;
        b.shield = b.hurt = 0;
        b.takeHit(damage[0], sources[0]);
        assert.equal(b.defeat?.move, k);
        assert.ok(defeatInfo(b).title.includes(spec.name));
    });
}
