import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WAVES } from '../configs/waves.ts';
import { FRONTS } from '../configs/fronts.ts';
import { ELITES } from '../configs/elites.ts';
import {
    createWaves,
    stepTeamWaves,
    stepWaves,
    damageToEnemy,
} from '../shared/waves.ts';
import { createWorld, centerOf } from '../shared/world.ts';
import {
    createParty,
    addMember,
    restoreParty,
    tickParty,
} from '../shared/party.ts';

function scene(wave, pressure, players = 1) {
    const a = {
        player: centerOf(0, 0),
        enemies: [],
        wave,
        waves: { ...createWaves(), pressure },
    };
    stepTeamWaves(a, 0, Array(players).fill(a.player));
    return a;
}
const first = FRONTS.outerPressure;
const far = FRONTS.maxPressure;

test('战区压力只在生成时增加首领耐久，中心与外区轮换、双防和组队缩放独立', () => {
    for (const wave of [5, 10, 15, 20]) {
        const [home, near, deep, party] = [
            scene(wave, 0),
            scene(wave, first),
            scene(wave, far),
            scene(wave, far, 4),
        ];
        const original = home.enemies[0];
        assert.equal(
            original.max,
            Math.round(
                WAVES.monsters[original.kind].hp * (1 + 0.17 * (wave - 5)),
            ),
        );
        assert.ok(
            original.max < near.enemies[0].max &&
                near.enemies[0].max < deep.enemies[0].max,
        );
        assert.ok(
            Math.abs(
                party.enemies[0].max / deep.enemies[0].max -
                    (1 + 3 * WAVES.party.bossLife),
            ) < 0.01,
        );
        for (const a of [near, deep, party]) {
            const boss = a.enemies[0];
            assert.equal(boss.kind, original.kind);
            assert.equal(a.enemies.filter((e) => e.affix).length, 0);
            for (const type of ['physical', 'elemental'])
                assert.equal(
                    damageToEnemy(boss, 100, type),
                    damageToEnemy(original, 100, type),
                );
            boss.max = 540;
            boss.hp = 112;
            stepWaves(a, 50);
            assert.equal(boss.max, 540);
            assert.equal(boss.hp, 112);
        }
    }
});

test('远区第一波允许近战精英带招式，守住数量、间隔和普通波边界', () => {
    assert.ok(scene(1, 0).enemies.every((e) => !e.affix));
    for (const pressure of [first, far]) {
        const a = scene(1, pressure);
        a.world = createWorld(12);
        let last = -Infinity,
            casts = 0;
        for (let ms = 0; ms < WAVES.fightMs; ms += 50) {
            const marked = a.enemies.filter((e) => e.affix);
            assert.ok(marked.length <= 1);
            if (marked.length) {
                const [m] = marked;
                assert.ok(m.elite && !m.variant && !m.boss);
                assert.ok(ms - last >= ELITES.spacingMs);
                last = ms;
                casts++;
            }
            a.enemies.length = 0;
            stepWaves(a, 50);
            const { outerBudgetMs, outerExtraBatch, outerExtraLimit } =
                WAVES.growth;
            const accrued =
                (1 + Math.floor((ms + 50) / outerBudgetMs)) * outerExtraBatch;
            assert.ok(
                (a.waves.extrasSent ?? 0) <= Math.min(accrued, outerExtraLimit),
            );
        }
        assert.ok(casts >= 1 && casts <= 3);
        assert.equal(a.waves.extrasSent, WAVES.growth.outerExtraLimit);
        assert.equal(a.wave, 1);
        assert.equal(a.waves.phase, 'rest');
        assert.equal(a.waves.left, WAVES.restMs);
    }
});

test('外圈队伍跨半批读档不重发，已有怪群时不额外补怪', () => {
    const busy = scene(1, first);
    for (let i = 0; i < 300; i++) stepWaves(busy, 50);
    assert.equal(busy.waves.extrasSent, undefined);
    const p = createParty(45);
    const inputs = {};
    for (let i = 1; i <= 4; i++) {
        const b = addMember(p, i, '剑士');
        b.started = true;
        b.attack = 5000;
        inputs[i] = { x: 0, y: 0 };
    }
    // 先在出生战区建立时钟，再以完整小队进入新区域。
    tickParty(p, 50, inputs);
    for (const b of Object.values(p.members)) b.player = centerOf(-5, 0);
    tickParty(p, 50, inputs);
    const lead = p.members[1];
    assert.equal(lead.waves.pressure, first);
    lead.enemies.length = 0;
    for (let i = 0; i < 14; i++) tickParty(p, 50, inputs);
    assert.ok(lead.waves.splitSize);
    assert.equal(lead.waves.extrasSent, WAVES.growth.outerExtraBatch);
    const restored = restoreParty(JSON.parse(JSON.stringify(p)));
    for (const room of [p, restored]) {
        for (let i = 0; i < 15; i++) tickParty(room, 50, inputs);
        assert.equal(room.members[1].waves.splitSize, undefined);
        assert.equal(room.members[1].enemies, room.members[4].enemies);
    }
    assert.deepEqual(restored.members[1].waves, lead.waves);
    assert.deepEqual(
        restored.members[1].enemies.map((e) => [e.id, e.kind, e.max]),
        lead.enemies.map((e) => [e.id, e.kind, e.max]),
    );
});
