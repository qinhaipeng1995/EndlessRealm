import test from 'node:test';
import assert from 'node:assert/strict';
import {
    applyDebuff,
    debuffMods,
    sanitizeDebuffs,
    tickDebuffs,
} from '../shared/debuffs.ts';
import { trapAt, trapDamage, trapHit } from '../shared/traps.ts';
import { canCross, cornerAt, cornerMods, laneZone } from '../shared/regions.ts';
import { RULES } from '../configs/rules.ts';
import { capacity, enhanceAttempts, itemWeight, usedWeight } from '../shared/materials.ts';
import { createGear, sellAll, sellValue } from '../shared/equipment.ts';
import { createDrops, fieldGear, spawnDrops } from '../shared/drops.ts';

test('十种 debuff 都有配置，控制类可按韧性缩短', () => {
    const kinds = Object.keys(RULES.debuffs.specs);
    assert.equal(kinds.length, 10);
    const base = RULES.debuffs.specs.freeze.ms;
    const list = applyDebuff([], 'freeze', base, 0.5);
    assert.equal(list[0].ms, Math.round(base / 2));
    const floor = applyDebuff([], 'freeze', 100, 0.99);
    assert.equal(floor[0].ms, 120);
});

test('同类叠层：控制只刷新，中毒最多三层', () => {
    let list = applyDebuff([], 'poison', 6000);
    list = applyDebuff(list, 'poison', 6000);
    list = applyDebuff(list, 'poison', 6000);
    list = applyDebuff(list, 'poison', 6000);
    assert.equal(list[0].stacks, 3);
    let stun = applyDebuff([], 'stun', 800);
    stun = applyDebuff(stun, 'stun', 1200);
    assert.equal(stun.length, 1);
    assert.equal(stun[0].ms, 1200);
});

test('持续伤害按层数与剩余时长结算，破控后属性复原', () => {
    let list = applyDebuff([], 'poison', 6000);
    list = applyDebuff(list, 'poison', 6000);
    const r = tickDebuffs(list, 1000, 1000, 1000);
    assert.equal(r.dot, RULES.debuffs.specs.poison.dps * 2);
    assert.equal(r.list[0].ms, 5000);
    const weak = debuffMods(applyDebuff([], 'weak', 4000));
    assert.equal(weak.move, RULES.debuffs.specs.weak.move);
    assert.equal(weak.taken, 1.2);
    assert.equal(debuffMods([]).taken, 1);
});

test('致盲限制视野、冰冻禁行、狂暴与血崩提高输出', () => {
    assert.equal(debuffMods(applyDebuff([], 'blind')).vision, RULES.debuffs.specs.blind.vision);
    assert.equal(debuffMods(applyDebuff([], 'freeze')).immobile, true);
    assert.equal(debuffMods(applyDebuff([], 'knockback')).immobile, true);
    assert.equal(debuffMods(applyDebuff([], 'rage')).dealt, 1.5);
    assert.equal(debuffMods(applyDebuff([], 'collapse')).dealt, 2);
});

test('狂暴缓慢扣至半血，血崩快速扣至三分之一，不越界', () => {
    const rage = tickDebuffs(applyDebuff([], 'rage', 6000), 6000, 1000, 1000);
    assert.ok(rage.decay > 0);
    assert.ok(1000 - rage.decay >= 500);
    const collapse = tickDebuffs(applyDebuff([], 'collapse', 5000), 5000, 900, 320);
    assert.equal(collapse.decay, 20);
    assert.ok(320 - collapse.decay >= 300);
});

test('损坏存档里的 debuff 会被清洗', () => {
    assert.deepEqual(sanitizeDebuffs(null), []);
    assert.deepEqual(sanitizeDebuffs([{ kind: 'nope', ms: 100 }]), []);
    assert.deepEqual(sanitizeDebuffs([{ kind: 'stun', ms: 999999, stacks: 9 }]), [
        { kind: 'stun', ms: 60000, stacks: 1 },
    ]);
});

test('陷阱按种子固定、六种齐全、伤害按最大生命比例', () => {
    const counts = {};
    for (let i = 0; i < 4000; i++) {
        const kind = trapAt(12345, (i % 100) * 40, Math.floor(i / 100) * 40);
        if (kind) counts[kind] = (counts[kind] || 0) + 1;
    }
    assert.equal(Object.keys(counts).length, 6);
    const first = trapAt(12345, 400, 400);
    assert.equal(trapAt(12345, 400, 400), first);
    const hit = trapHit(12345, 10, 10, 1000);
    if (hit) assert.ok(hit.damage >= 1 && hit.damage >= 1000 * 0.04);
    assert.ok(trapDamage('lava', 1000) > trapDamage('swamp', 1000));
});

test('区域链按 安全-衔接-怪物-衔接-安全 交替', () => {
    assert.deepEqual([0, 1, 2, 3, 4].map(laneZone), [
        'safe',
        'buffer',
        'monster',
        'buffer',
        'safe',
    ]);
    assert.equal(canCross('safe', 'buffer'), true);
    assert.equal(canCross('buffer', 'monster'), true);
    assert.equal(canCross('safe', 'monster'), false);
    assert.equal(canCross('monster', 'safe'), false);
    assert.equal(canCross('monster', 'buffer'), true);
    assert.equal(canCross('buffer', 'safe', false), false);
    assert.equal(canCross('buffer', 'safe', true), true);
});

test('右下角是安全乡，其余三角分别是物伤/法抗/控制', () => {
    assert.equal(cornerAt(900, 900, 1000, 1000), 'safe');
    assert.equal(cornerAt(100, 900, 1000, 1000), 'physical');
    assert.equal(cornerAt(900, 100, 1000, 1000), 'magic');
    assert.equal(cornerAt(100, 100, 1000, 1000), 'control');
    assert.equal(cornerMods('physical').damage, RULES.regions.physicalDamage);
    assert.equal(cornerMods('magic').resist, RULES.regions.magicResist);
    assert.equal(cornerMods('control').control, RULES.regions.controlMs);
});

test('矿石最重，材料碎片 1-2，负重 40 起每 10 级 +15', () => {
    assert.ok(itemWeight('ore') >= 3);
    assert.ok(itemWeight('ore_heavy') > itemWeight('ore'));
    for (const name of ['铜', '铁', '星尘', '龙鳞']) {
        const w = itemWeight('material', name);
        assert.ok(w >= 1 && w <= 2);
    }
    assert.equal(capacity(1), 40);
    assert.equal(capacity(10), 55);
    assert.equal(capacity(19), 55);
    assert.equal(capacity(20), 70);
    const load = [{ kind: 'ore', count: 2 }];
    assert.equal(usedWeight(load), 6);
    assert.equal(enhanceAttempts(10, load), Math.floor((55 - 6) / 3));
});

test('批量售卖跳过锁定、初始剑与已穿戴', () => {
    const s = createGear(true, true);
    const fake = (id, quality, locked = false) => ({
        id,
        slot: 1,
        level: 3,
        quality,
        locked,
        plus: 0,
        fail: 0,
    });
    s.items = [fake(2, 1), fake(3, 1, true), fake(4, 2), fake(1, 1)];
    s.worn = [4];
    const gold = s.gold;
    const expected = sellValue(fake(2, 1));
    const r = sellAll(s, 1);
    assert.equal(r.count, 1);
    assert.equal(s.items.length, 3);
    assert.equal(s.gold, gold + expected);
    assert.ok(s.items.some((p) => p.id === 3));
    assert.ok(s.items.some((p) => p.id === 4));
});

test('场上装备到 5 件后停止刷新', () => {
    const d = createDrops();
    const s = createGear(true, true);
    for (let i = 0; i < 8; i++) spawnDrops(d, s, 10, false, i * 300, 0, 0, () => 0);
    assert.ok(fieldGear(d) <= RULES.drops.fieldGearCap);
});
