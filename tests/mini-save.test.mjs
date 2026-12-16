import test from 'node:test';
import assert from 'node:assert/strict';
import { MiniSave } from '../client/mini/save.ts';
import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';

function memory() {
    const slots = new Map();
    return {
        slots,
        getStorageSync: (key) => slots.get(key),
        setStorageSync: (key, value) => slots.set(key, value),
    };
}
const key = 'endless-realm.mini.wx.v1';

test('小游戏试玩档按平台独立恢复战斗、掉落和装备，清除瞬时特效', () => {
    const api = memory();
    const wx = new MiniSave(api, 'wx');
    const b = wx.load();
    assert.equal(wx.restored, false);
    b.started = true;
    b.inventory = createGear(true, true);
    for (let i = 0; i < 200; i++) b.step(40, { x: 0, y: 0 });
    b.effects.push({ kind: 'hit' });
    assert.ok(wx.save(b));
    const tt = new MiniSave(api, 'tt');
    assert.equal(tt.load().equipped, false);
    assert.ok(tt.save(new Battle()));
    assert.equal(api.slots.size, 2);
    const next = wx.load();
    assert.ok(wx.restored);
    assert.ok(next instanceof Battle);
    assert.equal(next.timer, b.timer);
    assert.deepEqual(next.effects, []);
    assert.deepEqual(next.stats, b.stats);
    assert.ok(next.equipped);
    assert.deepEqual(next.enemies, JSON.parse(JSON.stringify(b.enemies)));
    assert.equal(next.world.seed, b.world.seed);
    next.step(40, { x: 0, y: 1 });
});

test('小游戏残缺、跨平台及未知版本存档不可覆盖', () => {
    const api = memory();
    const wx = new MiniSave(api, 'wx');
    const b = wx.load();
    for (const raw of [
        '{',
        false,
        { bad: true },
        JSON.stringify({ version: 1, platform: 'tt', battle: b }),
        JSON.stringify({ version: 2, platform: 'wx', battle: b }),
        JSON.stringify({
            version: 1,
            platform: 'wx',
            battle: { ...b, inventory: undefined },
        }),
    ]) {
        api.slots.set(key, raw);
        const fresh = wx.load();
        assert.equal(wx.restored, false);
        assert.equal(wx.writable, false);
        assert.equal(wx.save(fresh), false);
        assert.equal(api.slots.get(key), raw);
    }
});

test('小游戏旧会话和存储失败保护', () => {
    const api = memory();
    const first = new MiniSave(api, 'wx');
    const second = new MiniSave(api, 'wx');
    const a = first.load(),
        b = second.load();
    assert.ok(first.save(a));
    assert.equal(second.save(b), false);
    assert.equal(second.writable, false);
    assert.equal(
        JSON.parse(api.slots.get(key)).battle.world.seed,
        a.world.seed,
    );
    api.setStorageSync = () => {};
    a.started = true;
    assert.equal(first.save(a), false);
    assert.equal(first.writable, false);
    api.getStorageSync = () => {
        throw Error('存储不可读');
    };
    first.load();
    assert.equal(first.writable, false);
});
