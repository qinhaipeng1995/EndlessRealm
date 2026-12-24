import {legacyDrop} from './fbFixtures.mjs';
import { WorldMap } from '../client/mini/map.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { Rewards } from '../client/mini/rewards.ts';
import { Tones } from '../client/mini/tones.ts';
import { createGear } from '../shared/equipment.ts';
import { makeTone } from '../tools/mini-tones.mjs';

const storage = new Map();
const host = {
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (k, v) => storage.set(k, v),
};
function setup() {
    const played = [];
    const b = new Battle();
    b.started = true;
    b.level = 12;
    b.inventory = createGear(true, true);
    b.inventory.auto = { version: 2, wear: 0, salvage: 0 }; // 手动模式的未读列表
    const r = new Rewards(
        { play: (name) => played.push(name), stop() {} },
        'wx',
        host,
    );
    r.observe(b, true);
    return { b, r, played };
}
function pick(b, n) {
    legacyDrop(
        b.drops,
        b.inventory,
        b.level,
        true,
        b.player.x,
        b.player.y,
        0,
        () => n,
    );
    b.settle(50, 0);
}
test('史诗提示未过期时普通掉落不能顶替，救援遮挡不消耗展示时间，重连不重播', () => {
    const { b, r, played } = setup();
    pick(b, 0.9999);
    r.observe(b);
    r.show(true);
    assert.equal(r.hit(195, 496), true);
    const life = r.recent.remaining;
    b.timer += 100;
    pick(b, 0);
    r.observe(b);
    assert.equal(r.recent.focus, 2);
    assert.equal(r.recent.remaining, life - 100);
    r.show(false);
    b.timer += 4000;
    r.observe(b);
    assert.equal(r.hit(195, 496), false);
    assert.equal(r.recent.remaining, life - 100);
    assert.deepEqual([...r.recent.ids], [2, 3]);
    const before = JSON.stringify(b.inventory);
    r.recent.read(2);
    assert.equal(r.recent.open(b).focus, 3);
    r.observe(b, true);
    assert.equal(r.recent.ids.size, 0);
    assert.equal(JSON.stringify(b.inventory), before);
    assert.deepEqual(played, ['rare', 'pickup']);
});
test('拾取短提示结束后未读仍可定位，切换角色及倒地时清空', () => {
    const { b, r } = setup();
    pick(b, 0);
    r.observe(b);
    r.show(true);
    b.timer += 7000;
    r.observe(b);
    r.show(true);
    assert.equal(r.hit(195, 496), false);
    assert.equal(r.recent.open(b).focus, 2);
    b.hp = 0;
    r.observe(b);
    assert.equal(r.recent.ids.size, 0);
    r.observe(new Battle('法师'), true);
    assert.equal(r.recent.focus, 0);
});
test('声音开关按平台保存，异常宿主不影响游戏状态', () => {
    storage.clear();
    const silent = new Tones({});
    const r = new Rewards(silent, 'wx', host);
    assert.equal(r.toggle(host), true);
    assert.equal(new Rewards(silent, 'wx', host).enabled, false);
    assert.equal(new Rewards(silent, 'tt', host).enabled, true);
    assert.equal(
        r.toggle({
            setStorageSync() {
                throw Error();
            },
        }),
        false,
    );
    const bad = new Tones({
        createInnerAudioContext() {
            throw Error();
        },
    });
    bad.play('hit');
    bad.stop();
    storage.clear();
});
test('同一音效限频、后台释放、复用和播放失败后的回收', async () => {
    let created = 0,
        destroyed = 0;
    const played = [];
    const t = new Tones({
        createInnerAudioContext() {
            created++;
            return {
                play() {
                    played.push(this.src);
                    if (this.src.endsWith('equip.wav'))
                        return Promise.reject(Error());
                },
                stop() {},
                destroy() {
                    destroyed++;
                },
            };
        },
    });
    t.play('rare');
    t.play('rare');
    t.play('hit');
    t.play('burst');
    assert.deepEqual(played, ['assets/rare.wav']);
    t.play('equip');
    await Promise.resolve();
    assert.equal(destroyed, 1);
    t.stop();
    assert.equal(destroyed, 2);
    t.play('hit');
    assert.equal(created, 3);
    t.stop();
    assert.equal(destroyed, 3);
});
test('六种音效分别为可复现、无削波的单声道 PCM', () => {
    for (const name of ['pickup', 'rare', 'equip', 'level', 'hit', 'burst']) {
        const file = makeTone(name);
        assert.deepEqual(file, makeTone(name));
        assert.equal(file.toString('ascii', 0, 4), 'RIFF');
        assert.equal(file.readUInt32LE(40), file.length - 44);
        assert.equal(file.readUInt16LE(22), 1);
        assert.equal(file.readUInt32LE(24), 22050);
        assert.equal(file.readUInt16LE(34), 16);
        let peak = 0;
        for (let i = 44; i < file.length; i += 2)
            peak = Math.max(peak, Math.abs(file.readInt16LE(i)));
        assert.ok(peak > 1000 && peak < 32767);
        assert.equal(file.readInt16LE(file.length - 2), 0);
    }
});
test('地图仅轮换本人可见且已探索的装备，锁定前重验丢失的落点', () => {
    const { b } = setup();
    const p = b.player;
    legacyDrop(
        b.drops,
        b.inventory,
        b.level,
        true,
        p.x + 220,
        p.y,
        0,
        () => 0.9999,
    );
    legacyDrop(
        b.drops,
        b.inventory,
        b.level,
        true,
        p.x - 100,
        p.y,
        0,
        () => 0.9985,
    );
    legacyDrop(
        b.drops,
        b.inventory,
        b.level,
        true,
        p.x + 90,
        p.y,
        0,
        () => 0.21,
    );
    const map = new WorldMap(b);
    map.start(182, 382, b);
    assert.deepEqual(map.start(267, 632, b), {
        target: { x: p.x - 100, y: p.y, dropId: 2, pieceId: 3 },
    });
    map.start(182, 382, b);
    assert.deepEqual(map.start(267, 632, b), {
        target: { x: p.x + 90, y: p.y, dropId: 3, pieceId: 4 },
    });
    b.drops.cells = {};
    assert.equal(map.start(267, 632, b), undefined);
});
test('联机延迟快照到达时以背包实物和编号为准，浏览不影响资产', () => {
    const { b, r, played } = setup();
    pick(b, 0.9999);
    b.timer = 650;
    b.effects.forEach((f) => (f.time = 650));
    const before = JSON.stringify(b.inventory);
    r.observe(b);
    assert.equal(r.recent.open(b).focus, 2);
    r.recent.read(2);
    b.effects = structuredClone(b.effects);
    r.observe(b);
    assert.equal(JSON.stringify(b.inventory), before);
    assert.equal(r.recent.ids.size, 0);
    assert.deepEqual(played, ['rare']);
});
