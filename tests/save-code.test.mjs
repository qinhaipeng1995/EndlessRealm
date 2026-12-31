import test from 'node:test';
import assert from 'node:assert/strict';
import {
    decodeSaveCode,
    encodeSaveCode,
    saveSnapshot,
} from '../shared/saveCode.ts';
import { MiniSave, decodeBattle } from '../client/mini/save.ts';
import { Battle } from '../shared/battle.ts';

function memory() {
    const slots = new Map();
    return {
        slots,
        getStorageSync: (key) => slots.get(key),
        setStorageSync: (key, value) => slots.set(key, value),
    };
}

function sample(mage = false) {
    const store = new MiniSave(memory(), 'wx');
    const b = store.load();
    if (b.isMage !== mage) throw Error('职业样例不匹配');
    b.started = true;
    for (let i = 0; i < 40; i++) b.step(40, { x: 0, y: 1 });
    return b;
}

test('存档码中文往返、字段保留并去除瞬时特效', () => {
    const b = sample();
    b.effects.push({ kind: 'hit' });
    const code = encodeSaveCode(saveSnapshot(b, 'wx', 1766000000000));
    assert.match(code, /^ER1\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/);
    const result = decodeSaveCode(code);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.snapshot.source, 'wx');
    assert.equal(result.snapshot.savedAt, 1766000000000);
    assert.deepEqual(result.snapshot.battle.effects, []);
    assert.equal(result.snapshot.battle.job, b.job);
    assert.equal(result.snapshot.battle.timer, b.timer);
    assert.equal(result.snapshot.battle.world.seed, b.world.seed);
});

test('存档码校验失败、缺段、版本不符和脏数据都被拒绝', () => {
    const code = encodeSaveCode(saveSnapshot(sample(), 'web'));
    const tampered = code.slice(0, -1) + (code.endsWith('0') ? '1' : '0');
    assert.deepEqual(decodeSaveCode(tampered), {
        ok: false,
        error: '存档码校验失败，可能复制不完整',
    });
    assert.equal(decodeSaveCode('').ok, false);
    assert.equal(decodeSaveCode('ER2.abc.def').ok, false);
    assert.equal(decodeSaveCode('ER1.@@@@.00000000').ok, false);
    assert.equal(decodeSaveCode('随便一段文字').ok, false);
});

test('结构不完整的存档码通过校验后仍被战斗恢复拒绝', () => {
    const code = encodeSaveCode(saveSnapshot({ started: true }, 'web'));
    const result = decodeSaveCode(code);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.throws(() => decodeBattle(result.snapshot.battle));
});

test('网页存档码可在小游戏端校验并恢复为 Battle', () => {
    const source = sample();
    const code = encodeSaveCode(saveSnapshot(source, 'web'));
    const result = decodeSaveCode(code);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    const restored = decodeBattle(result.snapshot.battle);
    assert.ok(restored instanceof Battle);
    assert.equal(restored.timer, source.timer);
    assert.equal(restored.level, source.level);
    assert.equal(restored.job, source.job);
    assert.deepEqual(restored.world.explored, source.world.explored);
    restored.step(40, { x: 0, y: 0 });
});

test('小游戏导入覆盖当前槽位并接管后续写入，职业不符时拒绝', () => {
    const api = memory();
    const store = new MiniSave(api, 'wx');
    const current = store.load();
    current.started = true;
    assert.ok(store.save(current));
    const incoming = sample();
    incoming.level += 3;
    assert.ok(store.importBattle(incoming));
    assert.equal(store.writable, true);
    assert.equal(JSON.parse(api.slots.get('endless-realm.mini.wx.v1')).platform, 'wx');
    const again = new MiniSave(api, 'wx').load();
    assert.equal(again.level, incoming.level);
    assert.equal(again.timer, incoming.timer);
    // 职业专属槽位拒绝另一职业的存档，且不写坏原键。
    const before = api.slots.get('endless-realm.mini.wx.v1');
    const guard = new MiniSave(api, 'wx', incoming.isMage ? '剑士' : '法师');
    assert.equal(guard.importBattle(new Battle(incoming.isMage ? '法师' : '剑士')), false);
    assert.equal(api.slots.get('endless-realm.mini.wx.v1'), before);
});

test('损坏存档不自动覆盖，显式导入可以修复', () => {
    const api = memory();
    const key = 'endless-realm.mini.wx.v1';
    api.slots.set(key, '{bad');
    const store = new MiniSave(api, 'wx');
    const fresh = store.load();
    assert.equal(store.writable, false);
    assert.equal(store.save({ ...fresh, started: true }), false);
    assert.equal(api.slots.get(key), '{bad');
    const good = sample();
    assert.ok(store.importBattle(good));
    assert.equal(store.writable, true);
    assert.equal(new MiniSave(api, 'wx').load().timer, good.timer);
});
