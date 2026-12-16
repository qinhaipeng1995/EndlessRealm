import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { stepTeamWaves, enterRage } from '../shared/waves.ts';
import { WAVES } from '../configs/waves.ts';
import { bossPose, phaseText } from '../client/mini/bossPhase.ts';
import { escapeRay } from '../client/mini/bossEscape.ts';

function setup(kind) {
    const b = new Battle('剑士', 2026);
    b.started = true;
    b.wave = b.waves.wave = (WAVES.leaders.indexOf(kind) + 1) * 5;
    b.waves.phase = 'boss';
    b.enemies.length = 1;
    const e = b.enemies[0];
    Object.assign(e, {
        kind,
        boss: true,
        elite: true,
        hp: 501,
        max: 1000,
        cooldown: 0,
        x: 195,
        y: 236,
    });
    return { b, e };
}

test('三首领蓄力中跨越半血，原攻击不变，读档后下次预警才扩大', () => {
    for (const [i, kind] of WAVES.leaders.entries()) {
        const { b, e } = setup(kind);
        const outside = { x: 195 + WAVES.attacks[kind].radius + 3, y: 345 };
        stepTeamWaves(b, 50, [b.player]);
        const old = structuredClone(e.warning);
        assert.equal(bossPose(e), i);
        b.advanceActor(1, { x: 0, y: -1 });
        b.act();
        b.advanceActor(115, { x: 0, y: 0 });
        b.act();
        assert.ok(e.hp < 500 && e.enraged);
        assert.deepEqual(e.warning, old);
        assert.ok(!phaseText(e).includes('强化'));
        const copy = JSON.parse(JSON.stringify(b));
        const q = copy.enemies[0];
        const tick = (dt) => stepTeamWaves(copy, dt, [b.player, outside]);
        while (q.warning.left > 50) tick(50);
        const dmg = tick(q.warning.left);
        assert.ok(dmg[0] > 0);
        assert.equal(dmg[1], 0);
        assert.equal(q.strike.powered, false);
        assert.equal(bossPose(q), i + 3);
        for (let t = 0; t < 250; t += 50) tick(50);
        assert.equal(q.warning, undefined);
        assert.equal(bossPose(q), i + 6);
        tick(50);
        assert.equal(q.warning.powered, true);
        assert.equal(q.warning.radius, old.radius + WAVES.rage.radiusBonus);
        assert.equal(q.warning.extras?.length ?? 0, [0, 2, 4][i]);
        assert.ok(phaseText(q).includes('强化'));
        const cooldown = q.cooldown;
        enterRage(q);
        assert.equal(q.cooldown, cooldown);
    }
});
test('狂暴星落优先宽缝，在出生区延迟 300 毫秒后按提示穿出并多走 250 毫秒', () => {
    for (const kind of WAVES.leaders) {
        for (let turn = 0; turn < 8; turn++) {
            const { b, e } = setup(kind);
            e.hp = 450;
            e.casts = turn;
            stepTeamWaves(b, 50, [b.player]);
            const mark = e.warning;
            const dir = escapeRay(b);
            assert.ok(dir);
            if (kind === 'queen') {
                for (const q of mark.extras) {
                    const side = Math.abs(
                        (q.x - b.player.x) * dir.y - (q.y - b.player.y) * dir.x,
                    );
                    assert.ok(side > mark.radius + 15);
                }
            }
            let coast = 250;
            while (e.warning) {
                const delta = Math.min(50, mark.left);
                const inside = escapeRay(b);
                const move =
                    mark.total - mark.left >= 300 && (inside || coast > 0);
                if (!inside) coast -= delta;
                b.advanceActor(delta, move ? dir : { x: 0, y: 0 });
                assert.equal(
                    stepTeamWaves(b, delta, [b.player])[0],
                    0,
                    kind + ' ' + turn,
                );
            }
        }
    }
});

test('旧档按已经锁定的范围识别强化，普通预警不会被狂暴状态误标', () => {
    for (const kind of WAVES.leaders) {
        const { b, e } = setup(kind);
        stepTeamWaves(b, 50, [b.player]);
        delete e.warning.powered;
        e.enraged = true;
        assert.ok(!phaseText(e).includes('强化'));
        e.warning.radius += WAVES.rage.radiusBonus;
        assert.ok(phaseText(e).includes('强化'));
    }
});
