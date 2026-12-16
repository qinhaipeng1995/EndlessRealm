import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { stepWaves, hitMatchup, damageToEnemy } from '../shared/waves.ts';
import { drawCombatCues } from '../client/mini/combatCues.ts';
import { WAVES } from '../configs/waves.ts';

const idle = { x: 0, y: 0 };
function advance(b, ms) {
    for (let i = 0; i < ms; i += 50) stepWaves(b, Math.min(ms - i, 50));
}
test('首波保留首次整批，剩一只提前拆批，读档补齐不重复，清场增援后按时休整', () => {
    const b = new Battle();
    b.enemies.length = 0;
    advance(b, 6000);
    assert.equal(b.enemies.length, 4);
    b.enemies.length = 1;
    advance(b, 3000);
    assert.equal(b.enemies.length, 3);
    assert.equal(b.waves.splitSize, 4);
    const reload = JSON.parse(JSON.stringify(b));
    for (const a of [b, reload]) {
        advance(a, 3000);
        assert.equal(a.enemies.length, 5);
        assert.equal(a.waves.serial, 14);
        advance(a, 12000);
        a.enemies.length = 0;
        advance(a, 3000);
        assert.equal(a.enemies.length, 2);
        a.enemies.length = 0;
        advance(a, 2950);
        assert.equal(a.enemies.length, 0);
        assert.equal(a.waves.phase, 'fight');
        advance(a, 50);
        assert.equal(a.waves.phase, 'rest');
        assert.equal(a.waves.left, WAVES.restMs);
    }
    assert.deepEqual(b.waves, reload.waves);
});
test('首波积怪时不补，最后两秒不突然刷怪', () => {
    const b = new Battle();
    advance(b, 28200);
    assert.equal(b.enemies.length, 22);
    b.enemies.length = 0;
    advance(b, 1750);
    assert.equal(b.enemies.length, 0);
});
test('虚空近卫过半血的命中仍按旧防御提示，下一击改按蓝盾结算', () => {
    const b = new Battle();
    b.started = true;
    b.enemies.length = 1;
    const e = b.enemies[0];
    Object.assign(e, {
        kind: 'guard',
        variant: 6,
        hp: 55,
        max: 100,
        x: 255,
        y: 345,
    });
    assert.equal(hitMatchup(e, 'physical'), 'resist');
    assert.equal(hitMatchup(e, 'elemental'), 'weak');
    const expected = damageToEnemy(e, b.power);
    for (let i = 0; i < 6; i++) b.step(50, idle);
    const hit = b.effects.find((f) => f.kind === 'hit');
    assert.equal(hit.channel, 'physical');
    assert.equal(hit.amount, expected);
    assert.equal(hit.matchup, 'resist');
    assert.ok(e.hp <= 50);
    assert.equal(hitMatchup(e, 'physical'), 'weak');
    for (let i = 0; i < 11; i++) b.step(50, idle);
    const next = b.effects.find((f) => f.kind === 'hit');
    assert.equal(next.matchup, 'weak');
    assert.ok(next.amount > expected);
});
test('无差异怪不占提示条，队友远处招式不误报，附近副落点优先', () => {
    const b = new Battle();
    b.started = true;
    const texts = [];
    const g = new Proxy(
        { fillText: (t) => texts.push(t) },
        { get: (o, k) => o[k] ?? (() => {}) },
    );
    drawCombatCues(g, b);
    assert.equal(texts.length, 0);
    const warning = {
        type: 'shot',
        x: 400,
        y: 500,
        left: 1000,
        total: 1200,
        radius: 44,
        extras: [{ x: 560, y: 510 }],
    };
    Object.assign(b.enemies[0], { elite: true, affix: 'twin', warning });
    drawCombatCues(g, b);
    assert.ok(!texts.includes('远离两个落点'));
    Object.assign(b.enemies[1], { boss: true, kind: 'king' });
    warning.extras[0] = { ...b.player };
    drawCombatCues(g, b);
    assert.ok(texts.includes('远离两个落点'));
});
