import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from '../configs/rules.ts';
// 本次用例需要造 >5 件地面装备验证背包/屏外逻辑，临时放宽停刷上限。
RULES.drops.fieldGearCap = 10000;
import {
    createDrops,
    restoreDrops,
    spawnDrops,
    spawnFirstSword,
    tickDrops,
    nearbyDrops,
} from '../shared/drops.ts';
import {
    createGear,
    restoreGear,
    comparePiece,
    bagSize,
    transact,
} from '../shared/equipment.ts';
const origin = { x: 0, y: 0 };
test('经验球在拾取圈外静止，穿过网格边界仅结算一次', () => {
    const d = createDrops(),
        s = createGear();
    spawnDrops(d, s, 1, false, -5, -4, 6);
    assert.equal(s.items.length, 0);
    const outside = { x: 92, y: -4 };
    assert.equal(tickDrops(d, s, outside, 1000).xp, 0);
    const edge = { x: 91, y: -4 };
    assert.equal(tickDrops(d, s, edge, 50).xp, 0);
    assert.equal(nearbyDrops(d, edge)[0].x, 14.5);
    assert.equal(tickDrops(d, s, edge, 500).xp, 6);
    assert.equal(tickDrops(d, s, edge, 500).xp, 0);
    assert.equal(Object.keys(d.cells).length, 0);
});
test('首剑只落地一次，未拾取与已拾取存档均守恒', () => {
    const s = createGear(),
        d = createDrops();
    spawnFirstSword(d, s, 73, 0);
    spawnFirstSword(d, s, 10, 10);
    assert.equal(tickDrops(d, s, origin, 1000).labels.length, 0);
    assert.equal(s.items.length, 0);
    const fresh = restoreGear(JSON.parse(JSON.stringify(s)));
    const loaded = restoreDrops(JSON.parse(JSON.stringify(d)), fresh);
    spawnFirstSword(loaded, fresh, 0, 0);
    assert.equal(nearbyDrops(loaded, origin).length, 1);
    const p = nearbyDrops(loaded, origin)[0].piece;
    assert.equal(comparePiece(fresh, p), '攻击 +12');
    assert.deepEqual(tickDrops(loaded, fresh, { x: 1, y: 0 }, 500).labels, [
        '晨风剑',
    ]);
    assert.equal(fresh.items.length, 1);
    assert.throws(() => restoreDrops(d, fresh));
    spawnFirstSword(loaded, fresh, 0, 0);
    assert.equal(nearbyDrops(loaded, origin).length, 0);
    assert.equal(nearbyDrops(restoreDrops(undefined, fresh), origin).length, 0);
});
test('满包保留地面装备，经验独立结算，腾出空间再吸附', () => {
    const s = createGear(true, true),
        d = createDrops();
    for (let i = 0; i < 41; i++) spawnDrops(d, s, 4, true, 0, 0, 4, () => 0);
    const items = nearbyDrops(d, origin);
    assert.equal(items.length, 82);
    assert.equal(new Set(items.map((p) => p.id)).size, 82);
    assert.equal(tickDrops(d, s, origin, 100).xp, 164);
    assert.equal(bagSize(s), 40);
    const left = nearbyDrops(d, origin)[0];
    assert.equal(nearbyDrops(d, origin).length, 1);
    assert.deepEqual(tickDrops(d, s, origin, 100).labels, []);
    assert.ok(transact(s, 4, s.revision, 2, 'salvage').ok);
    tickDrops(d, s, origin, 100);
    assert.equal(s.items.at(-1).id, left.piece.id);
    assert.equal(nearbyDrops(d, origin).length, 0);
});
test('跨区屏外装备保留 90 秒，套装比较有效，到期只留经验球', () => {
    const d = createDrops(),
        s = createGear(true, true);
    for (let i = 0; i < 500; i++)
        spawnDrops(d, s, 5, true, -2000 - i * 180, 500, 1, () => 0.15);
    assert.equal(nearbyDrops(d, origin).length, 0);
    tickDrops(d, s, origin, 89_999);
    const p = nearbyDrops(d, { x: -2000, y: 500 }, 1).find(
        (i) => i.piece,
    ).piece;
    // 布甲头盔生命 24 × 85%，攻击词条 +1 与晨风剑组成两件套再加 4。
    assert.equal(p.armor, 'cloth');
    assert.equal(comparePiece(s, p), '攻击 +5 · 生命 +20');
    const legacy = { ...p };
    delete legacy.armor;
    assert.equal(comparePiece(s, legacy), '攻击 +5 · 生命 +24');
    assert.equal(nearbyDrops(d, origin, 999999).length, 1000);
    assert.equal(tickDrops(d, s, origin, 1).expired, 500);
    const orbs = nearbyDrops(d, origin, 999999);
    assert.equal(orbs.length, 500);
    assert.ok(orbs.every(i => i.xp && !i.piece));
});

