import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import * as V from '../shared/skillValues.ts';
function place(b, ...angles) {
    // 保持所有方向的靶子都在安全圈外。
    b.player.y += 48;
    b.enemies = angles.map((angle, i) => ({
        ...b.enemies[0],
        kind: 'jelly',
        hp: 999,
        max: 999,
        id: i + 1,
        x: b.player.x + 90 * Math.cos((angle * Math.PI) / 180),
        y: b.player.y + 90 * Math.sin((angle * Math.PI) / 180),
    }));
}
for (const [job, cone] of [
    ['剑士', 140],
    ['法师', 120],
    ['血怒战士', 150],
    ['御剑使', 130],
    ['元素术士', 120],
    ['星界召唤师', 120],
]) {
    test(job + '扇区两侧边界、松手和垂直朝向', () => {
        for (const sign of [-1, 1])
            for (const offset of [0, 0.1]) {
                const b = new Battle('剑士', 2026);
                b.job = job;
                b.advanceActor(16, { x: 0, y: -1 });
                b.advanceActor(50, { x: 0, y: 0 });
                place(b, -90 + sign * (cone / 2 + offset), 90);
                b.act();
                assert.equal(b.pending?.id, offset ? undefined : 1);
            }
    });
}
for (const job of ['剑士', '法师']) {
    test(job + '前摇期间转身，只打新方向', () => {
        const b = new Battle(job, 2026);
        b.started = true;
        place(b, 0, 180);
        b.act();
        assert.equal(b.pending.id, 1);
        b.advanceActor(115, { x: -1, y: 0 });
        b.act();
        assert.equal(b.enemies[0].hp, 999);
        assert.ok(b.enemies[1].hp < 999);
    });
}
test('高等级横扫不打背后，自动火环可以清背', () => {
    const b = new Battle('剑士', 2026);
    b.started = true;
    b.ranks[2] = 20;
    place(b, 0, 89, 91, 180);
    b.act();
    b.advanceActor(115, { x: 0, y: 0 });
    b.act();
    assert.deepEqual(
        b.enemies.map((e) => e.hp < 999),
        [true, true, false, false],
    );
    b.ranks[0] = 6;
    b.act();
    assert.ok(b.enemies.every((e) => e.hp < 999));
});
test('技能范围及上限', () => {
    assert.deepEqual(
        [
            V.swordRange(50, '剑士'),
            V.swordRange(50, '御剑使'),
            V.starRange(50),
            V.starSplash(50),
            V.flameRadius(50),
            V.boltTargets(50),
            V.iceRadius(50, true),
        ],
        [165, 190, 210, 72, 190, 8, 135],
    );
});
