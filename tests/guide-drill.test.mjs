import test from 'node:test';
import assert from 'node:assert/strict';
import { GuideDrill } from '../client/mini/guideDrill.ts';
import { WAVES } from '../configs/waves.ts';
import { ELITES } from '../configs/elites.ts';
import { escapeRay } from '../client/mini/bossEscape.ts';
import { MINI } from '../configs/mini.ts';
function tick(d, ms, now = 0) {
    d.update(now);
    for (let i = 20; i <= ms; i += 20) d.update(now + i);
}
test('练习只认首指，松手停止、重新接管、挂起不追帧，结束后可重看演示', () => {
    const d = new GuideDrill('法师', true, 1);
    d.replay(true);
    tick(d, 2000);
    assert.equal(d.elapsed, 0);
    d.begin(0, 80, 480);
    d.begin(1, 80, 480);
    d.move(1, 200, 480);
    d.release(1);
    assert.ok(d.held);
    assert.equal(d.input.x, 0);
    d.move(0, 80 + MINI.stickRadius / 2, 480);
    assert.equal(d.input.x, 0.5);
    tick(d, 100);
    const x = d.battle.player.x;
    assert.ok(x > d.initial.x);
    d.release(0);
    tick(d, 100, 100);
    assert.equal(d.battle.player.x, x);
    d.begin(9, 0, 0);
    d.move(9, 100, 100);
    d.suspend();
    assert.ok(d.ready && !d.held);
    tick(d, 2000, 50000);
    assert.equal(d.elapsed, 200);
    d.begin(8, 0, 0);
    tick(d, 2500, 80000);
    assert.ok(d.hit && !d.playing && !d.held);
    d.replay();
    assert.ok(d.playing && !d.manual && !d.hit);
});
test('双星离开首个预警后进入相邻落点会给出针对性反馈', () => {
    const d = new GuideDrill('剑士', true, 1);
    d.replay(true);
    d.begin(1, 0, 0);
    d.move(1, 0, 100);
    tick(d, 600);
    d.release(1);
    tick(d, 1600, 600);
    assert.match(d.feedback, /相邻/);
});
for (const job of ['剑士', '法师'])
    for (const [elite, rage] of [
        [false, false],
        [false, true],
        [true, false],
    ])
        for (let i = 0; i < (elite ? ELITES.guide.length : 3); i++) {
            test(
                job +
                    ' 手动练习 ' +
                    (elite ? '精英' : rage ? '狂暴' : '首领') +
                    i +
                    ' 原地受击、拖动无伤、停止刷新',
                () => {
                    const d = new GuideDrill(job, elite, i, rage);
                    d.replay(true);
                    d.begin(3, 100, 460);
                    d.release(3);
                    tick(d, 2500);
                    assert.ok(d.hit && d.resolved && !d.playing);
                    d.replay(true);
                    d.begin(4, 100, 460);
                    const dir =
                        escapeRay(d.battle) ??
                        (i === 1 || i === 4 ? { x: 1, y: 0 } : { x: 0, y: -1 });
                    d.move(4, 100 + dir.x * 80, 460 + dir.y * 80);
                    tick(d, 660);
                    d.release(4);
                    tick(d, 1800, 660);
                    assert.equal(d.hit, false);
                    assert.ok(d.samples > 1 && d.samples * 2 <= d.trail.length);
                    assert.equal(
                        d.trail[2 * d.samples - 2],
                        Math.fround(d.battle.player.x),
                    );
                    assert.equal(
                        d.trail[2 * d.samples - 1],
                        Math.fround(d.battle.player.y),
                    );
                    assert.ok(!d.playing && d.resolved && !d.held);
                    assert.equal(d.battle.kills, 0);
                    assert.equal(d.battle.enemies.length, 1);
                    assert.equal(d.battle.hp, d.battle.maxHealth);
                },
            );
            test(
                job +
                    ' · ' +
                    (elite
                        ? ELITES.moves[ELITES.guide[i]].name
                        : WAVES.monsters[WAVES.leaders[i]].name) +
                    (rage ? ' 狂暴' : '') +
                    ' 两轮落点相同，原地受击、走位无伤',
                () => {
                    const drill = new GuideDrill(job, elite, i, rage);
                    const b = drill.battle,
                        warning = structuredClone(b.enemies[0].warning);
                    assert.ok(warning);
                    assert.equal(warning.total, drill.duration);
                    assert.equal(!!warning.powered, rage);
                    if (!elite)
                        assert.equal(
                            warning.radius,
                            WAVES.attacks[WAVES.leaders[i]].radius +
                                (rage ? WAVES.rage.radiusBonus : 0),
                        );
                    assert.equal(
                        warning.extras?.length ?? 0,
                        elite ? [0, 1, 0, 0, 0][i] : [0, 2, rage ? 4 : 2][i],
                    );
                    drill.update(5);
                    drill.suspend();
                    drill.update(90000);
                    assert.equal(drill.elapsed, 0);
                    let t = 90000;
                    while (!drill.dodging && t < 93000) drill.update((t += 20));
                    assert.ok(drill.dodging);
                    assert.ok(b.hp < b.maxHealth);
                    assert.deepEqual(drill.battle.enemies[0].warning, warning);
                    const ray = escapeRay(drill.battle);
                    if (!elite) assert.ok(ray);
                    while (drill.playing && t < 96000) drill.update((t += 20));
                    if (ray) {
                        const dx = drill.battle.player.x - drill.initial.x;
                        const dy = drill.battle.player.y - drill.initial.y;
                        assert.ok(dx * ray.x + dy * ray.y > warning.radius);
                        assert.ok(Math.abs(dx * ray.y - dy * ray.x) < 0.01);
                    }
                    assert.equal(drill.playing, false);
                    assert.ok(drill.resolved);
                    assert.equal(drill.hit, false);
                    assert.equal(drill.battle.enemies.length, 1);
                    assert.equal(drill.battle.hp, drill.battle.maxHealth);
                    assert.equal(drill.battle.kills, 0);
                    drill.replay();
                    assert.equal(drill.elapsed, 0);
                    assert.equal(drill.dodging, false);
                    assert.deepEqual(drill.battle.enemies[0].warning, warning);
                },
            );
        }
