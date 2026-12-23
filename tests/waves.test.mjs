import test from 'node:test';
import assert from 'node:assert/strict';
import {
    createWaves,
    stepWaves,
    damageToEnemy,
    depthAt,
    normalizeLegacyWaves,
} from '../shared/waves.ts';
import { centerOf, regionAt, createWorld } from '../shared/world.ts';
import { RULES } from '../configs/battle.ts';
import { WAVES } from '../configs/waves.ts';
import { isWalkable, riverX, safePoint } from '../shared/navigation.ts';
test('三首领按波次轮换，半血提速扩大范围，落点锁定并命中', () => {
    for (const [wave, kind, attack] of [
        [5, 'king', 'slam'],
        [10, 'elder', 'fault'],
        [15, 'queen', 'star'],
        [20, 'king', 'slam'],
    ]) {
        const a = arena(wave);
        a.enemies.length = 1;
        const e = a.enemies[0];
        assert.equal(e.kind, kind);
        Object.assign(e, { arrival: 0, x: 295, y: 345 });
        tick(a, 50);
        const first = e.warning;
        assert.equal(first.type, attack);
        e.hp = Math.floor(e.max / 2);
        const target = first.extras?.[0] ?? first;
        a.player = { x: target.x, y: target.y };
        assert.ok(tick(a, first.total) > 0);
        tick(a, 350);
        assert.equal(e.enraged, true);
        assert.ok(e.warning.radius > first.radius);
        assert.ok(e.cooldown < WAVES.attacks[kind].interval);
        if (kind === 'queen') assert.equal(e.warning.extras.length, 4);
        const snapshot = JSON.parse(JSON.stringify(a));
        a.player.y += 200;
        assert.equal(tick(a, e.warning.left), 0);
        assert.ok(tick(snapshot, snapshot.enemies[0].warning.left) > 0);
    }
});
test('两岸生成点和追击路径都在可行走区，桥头不折返卡死', () => {
    const world = createWorld(4);
    for (const side of [-1, 1]) {
        const y = 310;
        const x = riverX(world.seed, 0, y);
        const a = {
            wave: 1,
            waves: createWaves(),
            world,
            player: safePoint(world, { x: x + side * 75, y }),
            enemies: [],
        };
        stepWaves(a, 0);
        assert.ok(a.enemies.every((e) => isWalkable(world, e)));
        a.enemies.length = 1;
        const e = a.enemies[0];
        Object.assign(e, safePoint(world, { x: x - side * 75, y }), {
            kind: 'sprinter',
        });
        let crossed = false,
            arrived = false;
        for (let i = 0; i < 300; i++) {
            stepWaves(a, 50);
            assert.ok(isWalkable(world, e));
            if (Math.abs(e.y - 90) < 15) crossed = true;
            if (Math.hypot(e.x - a.player.x, e.y - a.player.y) < 27) {
                arrived = true;
                break;
            }
        }
        assert.ok(crossed && arrived);
    }
});
test('星芒水灵开火后进入基础剑气范围', () => {
    const a = arena(4);
    const spark = a.enemies.find((e) => e.kind === 'spark');
    a.enemies = [spark];
    spark.x = a.player.x + 165;
    spark.y = a.player.y;
    tick(a, 3000);
    assert.ok(spark.x - a.player.x <= RULES.range);
});

function arena(wave = 1, player = centerOf(0, 0)) {
    const a = { wave, player, enemies: [], waves: createWaves() };
    stepWaves(a, 0);
    return a;
}
function tick(a, ms) {
    let hit = 0;
    for (let i = 0; i < ms; i += 50) hit += stepWaves(a, Math.min(50, ms - i));
    return hit;
}
test('首波六只，两刀基础攻击；清空后分批补怪，满30秒停止增援', () => {
    const a = arena();
    assert.equal(a.enemies.length, 6);
    for (const e of a.enemies) {
        assert.equal(e.kind, 'jelly');
        assert.equal(Math.ceil(e.max / damageToEnemy(e, RULES.attack)), 2);
    }
    a.enemies.length = 0;
    tick(a, 2749);
    assert.equal(a.enemies.length, 0);
    tick(a, 1);
    assert.equal(a.enemies.length, 4);
    tick(a, 27250);
    assert.equal(a.waves.phase, 'rest');
    assert.ok(a.enemies.length && a.enemies.every((e) => e.retire === undefined));
    tick(a, WAVES.restMs);
    assert.equal(a.wave, 2);
    assert.ok(a.enemies.some((e) => e.kind === 'sprinter'));
});
test('首领波不限时，必须击杀；圈锁定原位且脱离免伤', () => {
    const a = arena(5);
    a.enemies.splice(1);
    const boss = a.enemies[0];
    assert.ok(boss.boss);
    Object.assign(boss, { arrival: 0, x: 295, y: 345 });
    stepWaves(a, 50);
    assert.equal(boss.warning.type, 'slam');
    a.player.x += 85;
    assert.equal(tick(a, boss.warning.left), 0);
    assert.ok(tick(a, 35000) > 0);
    assert.equal(a.wave, 5);
    a.enemies.length = 0;
    stepWaves(a, 50);
    assert.equal(a.waves.phase, 'rest');
    tick(a, WAVES.restMs);
    assert.equal(a.wave, 6);
});
test('冲锋与远程可躲开；多次攻击同帧只结算最大伤害', () => {
    for (const kind of ['ram', 'spark']) {
        for (const dodge of [true, false]) {
            const a = arena(8);
            // 单独检验三道技能，避免其余近战怪在技能空档另行挥击。
            a.enemies.length=3;
            for (const e of a.enemies)
                Object.assign(e, {
                    kind,
                    arrival: 0,
                    x: 295,
                    y: 345,
                    elite: false,
                });
            stepWaves(a, 50);
            const e = a.enemies[0];
            assert.equal(a.enemies.filter((e) => e.warning).length, 3);
            assert.equal(e.warning.type, kind === 'ram' ? 'dash' : 'shot');
            if (dodge) a.player.x -= 80;
            const expected = Math.round(WAVES.monsters[kind].attack * 1.28);
            assert.equal(tick(a, e.warning.left), dodge ? 0 : expected);
            if (kind === 'ram') assert.equal(e.x, dodge ? 195 : 224);
        }
    }
});
test('防御分通道，随地图深度增长，拉走不重置生命与实例', () => {
    const outer = centerOf(-4, 6),
        a = arena(8, outer),
        b = arena(8);
    assert.equal(depthAt(outer), regionAt(createWorld(4), outer).danger - 1);
    assert.ok(
        a.enemies.every(
            (e, i) =>
                e.max > b.enemies[i].max &&
                (Math.abs(e.x - outer.x) > 195 ||
                    Math.abs(e.y - outer.y) > 346),
        ),
    );
    const shell = a.enemies.find((e) => e.kind === 'shell'),
        spark = a.enemies.find((e) => e.kind === 'spark');
    assert.ok(
        damageToEnemy(shell, 100, 'physical') <
            damageToEnemy(shell, 100, 'elemental'),
    );
    assert.ok(
        damageToEnemy(spark, 100, 'physical') >
            damageToEnemy(spark, 100, 'elemental'),
    );
    a.player.x += 1500;
    shell.hp = 6;
    stepWaves(a, 50);
    assert.ok(Math.abs(shell.x - a.player.x) > 900);
    assert.equal(shell.hp, 6);
});
test('旧存档迁移保留已有怪物，回放连续十分钟，人数有界且每五波首领', () => {
    const a = arena();
    const first = a.enemies[0];
    first.id = 199;
    first.hp = 5;
    delete first.kind;
    normalizeLegacyWaves(a);
    assert.equal(first.hp, 5);
    assert.equal(first.kind, 'jelly');
    assert.equal(a.waves.serial, 199);
    let bossTime = 0,
        peak = 0;
    const bossWaves = new Set();
    for (let ms = 0; ms < 600000; ms += 50) {
        stepWaves(a, 50);
        peak = Math.max(peak, a.enemies.length);
        if (a.waves.phase === 'boss') {
            bossWaves.add(a.wave);
            bossTime += 50;
            if (bossTime === 12000) {
                a.enemies.length = 0;
                bossTime = 0;
            }
        }
    }
    assert.deepEqual([...bossWaves], [5, 10, 15, 20]);
    assert.ok(peak <= WAVES.maxCount && peak >= 40);
    const restored = JSON.parse(JSON.stringify(a));
    tick(a, 1000);
    tick(restored, 1000);
    assert.equal(JSON.stringify(a), JSON.stringify(restored));
});
