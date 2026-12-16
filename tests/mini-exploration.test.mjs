import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../shared/battle.ts';
import { campAt, patrolInfo } from '../shared/camps.ts';
import {
    checkArrival,
    exploreAction,
    canExplore,
} from '../client/mini/exploration.ts';
import { frontKey } from '../shared/fronts.ts';
import { createWorld, explore } from '../shared/world.ts';
import { MiniSave } from '../client/mini/save.ts';
import { onDeath } from '../shared/lost.ts';
import { createGear, rollLoot } from '../shared/equipment.ts';
import { isWalkable } from '../shared/navigation.ts';

function scene() {
    const b = new Battle();
    b.started = true;
    b.level = 6;
    b.world = createWorld(712);
    const { x, y } = campAt(b.world, 0, 0);
    b.player = { x, y };
    b.front = frontKey(b.player);
    b.inventory = createGear(true, true);
    b.inventory.stones = 100;
    return b;
}
function memory() {
    let value = '';
    const store = new MiniSave(
        {
            getStorageSync: () => value,
            setStorageSync: (key, v) => {
                value = v;
            },
        },
        'wx',
    );
    store.load();
    return store;
}
test('跨区域传送后重新读档，返回原营地仍保有原怪潮进度和装备', () => {
    let b = scene();
    const store = memory();
    let remote;
    for (let x = 4; x < 10 && !remote; x++)
        for (let y = -4; y <= 4 && !remote; y++) remote = campAt(b.world, x, y);
    assert.ok(remote);
    b.wave = b.waves.wave = 4;
    b.waves.left = 18123;
    b.enemies[0].hp = 3;
    const inv = JSON.stringify(b.inventory);
    const move = (to, ok = true) =>
        exploreAction(b, { travel: to }, (next) => ok && store.save(next));
    assert.equal(move(remote.key).battle, b);
    explore(b.world, remote);
    b.waves.phase = 'boss';
    assert.equal(move(remote.key).battle, b);
    b.waves.phase = 'fight';
    const before = JSON.stringify(b);
    assert.equal(move(remote.key, false).battle, b);
    assert.equal(JSON.stringify(b), before);
    for (let i = 0; i < 10; i++) {
        b = move(remote.key).battle;
        assert.equal(b.front, frontKey(remote));
        assert.equal(b.wave, 1);
        assert.ok(isWalkable(b.world, b.player));
        b = store.load();
        assert.equal(store.restored, true);
        b = move('0,0').battle;
        assert.equal(b.front, '0,0');
        assert.equal(b.wave, 4);
        assert.equal(b.waves.left, 18123);
        assert.equal(b.enemies[0].hp, 3);
        assert.equal(JSON.stringify(b.inventory), inv);
    }
});

test('委托存储失败不改变奖励和状态，重复交付无效', () => {
    let b = scene();
    const store = memory();
    const run = (a, ok = true) =>
        exploreAction(b, a, (next) => ok && store.save(next)).battle;
    b = run('accept');
    assert.equal(run('accept'), b);
    const q = patrolInfo(b.world);
    assert.deepEqual(b.world.waypoint, q.target);
    Object.assign(b.world.patrol, { stage: 2, kills: q.goal });
    const before = JSON.stringify(b);
    assert.equal(run('turnIn', false), b);
    assert.equal(JSON.stringify(b), before);
    b = run('turnIn');
    assert.equal(b.inventory.cards[q.card], 1);
    assert.equal(b.inventory.gold, q.gold);
    assert.equal(b.world.completed[q.home], true);
    b = store.load();
    assert.equal(store.restored, true);
    assert.equal(run('turnIn'), b);
    assert.equal(run('accept'), b);
    assert.equal(b.inventory.gold, q.gold);
});

test('低等级也可追踪遗失箱，找回后不重复入包，穿戴物保留', () => {
    let b = scene();
    b.level = 2;
    const store = memory();
    assert.equal(canExplore(b), false);
    for (let i = 0; i < 8; i++)
        b.inventory.items.push(rollLoot(b.inventory, 5, true, () => 0.4));
    const stones = b.inventory.stones;
    onDeath(b.lost, b.inventory, b.player, () => 0.4);
    b.hp = 0;
    assert.equal(b.inventory.worn[0], 1);
    b.revive();
    assert.ok(canExplore(b));
    const target = b.lost.chests[0];
    b = exploreAction(b, { target }, (next) => store.save(next)).battle;
    assert.deepEqual(b.world.waypoint, { x: target.x, y: target.y });
    b = store.load();
    assert.equal(checkArrival(b), false);
    b.player = { ...b.world.waypoint };
    b.step(16, { x: 0, y: 0 });
    assert.ok(checkArrival(b));
    assert.equal(b.world.waypoint, undefined);
    assert.equal(b.lost.chests.length, 0);
    assert.equal(b.inventory.stones, stones);
    assert.equal(new Set(b.inventory.items.map((p) => p.id)).size, 9);
    b.step(16, { x: 0, y: 0 });
    assert.equal(b.inventory.items.length, 9);
});

test('异常坐标、休眠区域及遗迹阶段不可覆盖原存档', () => {
    for (const change of [
        (b) => (b.world.waypoint = { x: 'NaN', y: 64 }),
        (b) => (b.resting['1,0'] = { wave: 2 }),
        (b) => (b.world.ruins = { '1,0': 6 }),
    ]) {
        const b = scene();
        change(b);
        const original = JSON.stringify({
            platform: 'wx',
            version: 1,
            battle: b,
        });
        let writes = 0;
        const s = new MiniSave(
            { getStorageSync: () => original, setStorageSync: () => writes++ },
            'wx',
        );
        assert.equal(s.save(s.load()), false);
        assert.equal(writes, 0);
    }
});
