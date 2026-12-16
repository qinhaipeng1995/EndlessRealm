import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { loadCharacters } from '../client/mini/save.ts';
import { createGear } from '../shared/equipment.ts';
import { comboTip, damageLabel } from '../client/skillInfo.ts';
function memory() {
    const storage = new Map();
    return {
        storage,
        getStorageSync: (k) => storage.get(k),
        setStorageSync: (k, v) => storage.set(k, v),
    };
}
for (const platform of ['wx', 'tt']) {
    for (const job of ['剑士', '法师']) {
        test(
            platform +
                ' ' +
                job +
                '旧档不迁移，另一个角色独立保存，转职后重载恢复',
            () => {
                const host = memory();
                const legacyKey = 'endless-realm.mini.' + platform + '.v1';
                const b = new Battle(job);
                b.started = true;
                b.level = 32;
                b.inventory = createGear(true, true);
                b.inventory.gold = 577;
                b.promote(b.branches[0]);
                b.world.waypoint = { x: 140, y: 360 };
                const raw = JSON.stringify({ version: 1, platform, battle: b });
                host.storage.set(legacyKey, raw);
                const { slots, initial } = loadCharacters(host, platform);
                assert.equal(initial, job);
                assert.equal(slots[job].battle.job, b.job);
                const alternate = job === '法师' ? '剑士' : '法师';
                const entry = slots[alternate];
                assert.equal(entry.battle.inventory.gold, 0);
                assert.equal(entry.battle.job, alternate);
                entry.battle.level = 30;
                entry.battle.started = true;
                entry.battle.promote(entry.battle.branches[1]);
                entry.battle.energy = 100;
                entry.battle.awaken();
                entry.battle.inventory.gold = 791;
                assert.equal(entry.store.save(b), false);
                assert.ok(entry.store.save(entry.battle));
                assert.equal(host.storage.get(legacyKey), raw);
                const loaded = loadCharacters(host, platform);
                assert.equal(loaded.initial, undefined);
                const other = loaded.slots[alternate].battle;
                assert.equal(other.job, entry.battle.job);
                assert.equal(other.inventory.gold, 791);
                assert.ok(other.awakened > 0);
                assert.equal(other.equipped, false);
                assert.equal(other.world.waypoint, undefined);
                assert.equal(loaded.slots[job].battle.inventory.gold, 577);
                assert.deepEqual(
                    loaded.slots[job].battle.world.waypoint,
                    b.world.waypoint,
                );
                const separate = loadCharacters(
                    host,
                    platform === 'wx' ? 'tt' : 'wx',
                );
                assert.equal(separate.slots[job].battle.started, false);
                assert.equal(separate.slots[alternate].battle.started, false);
            },
        );
    }
}
test('第二职业档损坏或被另一会话改变时，拒写且不阻止主档续玩', () => {
    const host = memory();
    const first = loadCharacters(host, 'wx');
    const mage = first.slots.法师;
    mage.battle.started = true;
    assert.ok(mage.store.save(mage.battle));
    const key = 'endless-realm.mini.wx.v1.mage';
    host.storage.set(key, '{broken');
    assert.equal(mage.store.save(mage.battle), false);
    const { slots } = loadCharacters(host, 'wx');
    assert.equal(slots.法师.store.writable, false);
    assert.ok(slots.剑士.store.save(slots.剑士.battle));
    assert.equal(host.storage.get(key), '{broken');
});
test('组合进化提示与真实技能判定一致，剑士和法师普攻渠道不同', () => {
    for (const job of ['剑士', '法师']) {
        const b = new Battle(job);
        b.level = 18;
        assert.equal(damageLabel(b, 2), job === '剑士' ? '物理' : '元素');
        b.ranks[0] = 4;
        assert.equal(comboTip(b, 0).changed, false);
        b.points = 2;
        b.learn(4);
        assert.equal(comboTip(b, 0).changed, true);
        b.learn(0);
        assert.equal(b.evolved(0), true);
        assert.equal(comboTip(b, 0).changed, false);
    }
});
