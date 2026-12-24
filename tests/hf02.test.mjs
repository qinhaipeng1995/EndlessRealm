import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { Beat } from '../client/actionPolish.ts';
import { feedbackAge, HurtCamera } from '../client/hurtCamera.ts';

const idle = { x: 0, y: 0 };
function struck() {
    const b = new Battle('剑士', 2026);
    b.started = true;
    b.takeHit(6);
    return b;
}
function close(actual, expected) {
    assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' != ' + expected);
}

test('HF02 本人扣血随移动平滑起震、回弹和归位，不改位置、生命和计时', () => {
    const b = struck(), c = new HurtCamera();
    const origin = b.player.x;
    for (const [ms, x] of [[0, 0], [17, -3.4], [30, -4], [65, 2], [90, -0.6], [110, 0], [150, 0]]) {
        if (ms) b.advanceActor(ms - b.timer, { x: 1, y: 0 });
        const state = JSON.stringify(b);
        c.sample(b, feedbackAge(b, false));
        close(c.x, x);
        close(c.y, -x * 0.375);
        assert.equal(c.active, ms < 110);
        assert.equal(JSON.stringify(b), state);
    }
    assert.notEqual(b.player.x, origin);
    for (const fps of [30, 60, 120]) {
        c.sample(b, 1000 / fps * (fps / 30));
        assert.ok(c.x < -3.84 && c.x >= -4);
        c.sample(b, 2000 / fps * (fps / 30));
        assert.ok(c.x > 1.96 && c.x <= 2);
    }
});

test('HF02 首领、近身预警及超过 24 只怪减半，远处普通预警保持标准', () => {
    const b = struck(), c = new HurtCamera();
    const e = b.enemies[0];
    const peak = expected => {
        c.sample(b, 30);
        close(c.x, -expected);
        close(c.y, expected * 0.375);
    };
    Object.assign(e, { x: b.player.x + 231, y: b.player.y, warning: {}, boss: false });
    peak(4);
    e.x -= 2;
    peak(2);
    e.x += 300;
    e.boss = true;
    peak(2);
    e.warning = undefined;
    b.enemies = Array(24).fill(e);
    peak(4);
    b.enemies.push(e);
    peak(2);
});

test('HF02 首包和过时快照无震感，联机按本地时钟回正，停止时不重播旧伤', () => {
    const b = struck(), c = new HurtCamera();
    for (const [age, x] of [[Infinity, 0], [30, -4], [65, 2], [110, 0], [1000, 0]]) {
        c.sample(b, feedbackAge(b, false, age));
        close(c.x, x);
    }
    b.advanceActor(17, idle);
    assert.equal(feedbackAge(b, true), Infinity);
    b.effects = structuredClone(b.effects);
    b.advanceActor(13, idle);
    assert.equal(feedbackAge(b, false), Infinity);
    b.advanceActor(800, idle);
    b.takeHit(6);
    b.advanceActor(30, idle);
    assert.equal(feedbackAge(b, false), 30);
    for (const state of [{ hp: 0 }, { shield: 8000 }, { shield: 3000 }, { shield: 2400 }]) {
        const other = Object.assign(struck(), state);
        assert.equal(feedbackAge(other, false), Infinity);
    }
    assert.equal(feedbackAge(new Battle(), false, 30), Infinity);
});

test('HF02 同帧第三段重击不叠震，停表后不补播，下一次独立出招不受影响', () => {
    const b = struck(), beat = new Beat(), c = new HurtCamera();
    b.effects.push({ kind: 'arc', stage: 3, time: 0 }, { kind: 'hit', time: 0 });
    assert.equal(beat.update(b), 'heavy');
    for (const ms of [0, 30, 65, 90, 110, 150]) {
        c.sample(b, ms);
        assert.equal(beat.camera(b.timer, false, c.active), 0);
    }
    b.timer += 500;
    assert.equal(beat.update(b), 'heavy');
    assert.equal(beat.camera(b.timer, false), 2.3);
});
