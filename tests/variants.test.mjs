import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, centerOf, regionAt } from '../shared/world.ts';
import {
    createWaves,
    stepWaves,
    damageToEnemy,
    enemySpec,
    enemyXp,
    regionTrait,
} from '../shared/waves.ts';
const make = (region, wave = 1) => {
    const world = createWorld(42);
    const player = centerOf(region * 2, 0);
    assert.equal(regionAt(world, player).index, region);
    const a = { wave, waves: createWaves(), world, player, enemies: [] };
    stepWaves(a, 0);
    return a;
};
const focus = (region) => {
    const a = make(region);
    const e = a.enemies[0];
    a.enemies.length = 1;
    e.x = a.player.x + 45;
    e.y = a.player.y;
    return { a, e };
};
function run(a, ms) {
    let damage = 0;
    for (let i = 0; i < ms; i += 50)
        damage += stepWaves(a, Math.min(50, ms - i));
    return damage;
}
test('九宫普通怪和旧档不变，六区拥有不同标记、抗性与拾取经验', () => {
    assert.equal(regionTrait(0), undefined);
    assert.equal(regionTrait(8), undefined);
    for (let x = -1; x <= 1; x++)
        for (let y = -1; y <= 1; y++) {
            const a = make(0);
            a.player = centerOf(x, y);
            run(a, 6000);
            assert.ok(
                a.enemies.every(
                    (e) => !e.variant && e.kind === 'jelly' && enemyXp(e) === 1,
                ),
            );
        }
    const seen = new Set();
    for (let i = 1; i <= 6; i++) {
        const a = make(i);
        const e = a.enemies[0];
        assert.equal(e.variant, i);
        assert.equal(enemySpec(e).name, regionTrait(i).name);
        seen.add(enemySpec(e).name);
        const old = { ...e };
        delete old.variant;
        assert.equal(enemyXp(e), enemyXp(old) + regionTrait(i).xp);
        assert.notEqual(
            damageToEnemy(e, 100, 'physical'),
            damageToEnemy(e, 100, 'elemental'),
        );
        assert.notEqual(enemySpec(e).name, enemySpec(old).name);
        assert.ok(a.enemies.some((e) => !e.variant));
        const boss = make(i, 5).enemies[0];
        assert.ok(boss.boss && !boss.variant);
        assert.equal(enemyXp(boss), 9);
    }
    assert.equal(seen.size, 6);
});
test('林地远距提速、墓地仅回血一次、深渊半血互换防御', () => {
    const forest = focus(1);
    forest.e.x += 90;
    const before = forest.e.x;
    run(forest.a, 50);
    assert.ok(before - forest.e.x > 4);
    const tomb = focus(2);
    tomb.e.hp = 2;
    run(tomb.a, 50);
    assert.ok(tomb.e.hp > 2);
    const restored = JSON.parse(JSON.stringify(tomb.a));
    restored.enemies[0].hp = 2;
    run(restored, 50);
    assert.equal(restored.enemies[0].hp, 2);
    const deep = focus(6).e;
    assert.ok(enemySpec(deep).physical > enemySpec(deep).elemental);
    deep.hp = deep.max / 2;
    assert.ok(enemySpec(deep).physical < enemySpec(deep).elemental);
});
test('冰爆扩大预警，熔芯原地锁圈，龙骨两次独立蓄力', () => {
    const ice = focus(3);
    run(ice.a, 50);
    assert.equal(ice.e.warning.radius, 66);
    const lava = focus(4);
    run(lava.a, 50);
    assert.equal(lava.e.warning.x, lava.e.x);
    lava.a.player.x -= 40;
    assert.equal(run(lava.a, 900), 0);
    const dragon = focus(5);
    run(dragon.a, 50);
    const first = dragon.e.warning;
    assert.ok(run(dragon.a, 800) > 0);
    dragon.a.player.x -= 35;
    run(dragon.a, 250);
    assert.notEqual(first.x, dragon.e.warning.x);
    assert.ok(dragon.e.cooldown > 2500);
});
test('跨区增援采用新区域，已有个体不改写，序列化恢复一致', () => {
    const a = make(1);
    const resident = a.enemies.find((e) => e.variant === 1);
    assert.ok(resident);
    a.player = centerOf(6, 0);
    Object.assign(resident, { x: a.player.x + 100, y: a.player.y });
    run(a, 6000);
    assert.ok(a.enemies.some((e) => e.variant === 1));
    assert.ok(a.enemies.some((e) => e.variant === 3));
    const copy = JSON.parse(JSON.stringify(a));
    run(a, 1250);
    run(copy, 1250);
    assert.equal(JSON.stringify(a), JSON.stringify(copy));
});
