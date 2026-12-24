import test from 'node:test';
import assert from 'node:assert/strict';
import {
    createGear,
    restoreGear,
    gearStats,
    toggleWeapon,
    transact,
    awardGear,
    bagSize,
    salvageBatch,
    salvagePreview,
    rollLoot,
    jobName,
    jobIcon,
} from '../shared/equipment.ts';

test('转职仅切换武器显示，保留强化和职业名称', () => {
    for (const job of ['法师', '元素术士', '星界召唤师']) {
        assert.equal(jobIcon(0, job), 'staff');
        assert.equal(
            jobName('获得 星砂剑 +12，御剑使', job),
            '获得 星砂星杖 +12，御剑使',
        );
        assert.equal(jobIcon(1, job), 'helmet');
    }
    assert.equal(jobName('晨风剑', '御剑使'), '晨风剑');
    assert.equal(jobIcon(0, '剑士'), 'sword');
});

test('旧档迁移和存档往返，拒绝重复装备', () => {
    const state = restoreGear(undefined, true, true);
    assert.equal(gearStats(state).attack, 12);
    toggleWeapon(state);
    assert.equal(gearStats(state).attack, 0);
    toggleWeapon(state);
    assert.deepEqual(restoreGear(JSON.parse(JSON.stringify(state))), state);
    state.items.push({ ...state.items[0] });
    assert.throws(() => restoreGear(state));
});
test('未解锁前首领卡可积累，附魔拒绝缺卡、重复提交和同效果覆盖', () => {
    const s = createGear(true, true);
    s.gold = 1500;
    rollLoot(s, 3, true, () => 0);
    rollLoot(s, 3, true, () => 0.99);
    assert.deepEqual(s.cards, { attack: 1, defense: 0, hp: 1 });
    const apply = (card, level = 20, revision = s.revision) =>
        transact(s, level, revision, 1, 'enchant', Math.random, card);
    const snapshot = structuredClone(s);
    assert.equal(apply('defense').ok, false);
    assert.equal(apply('attack', 19).ok, false);
    assert.equal(apply(undefined).ok, false);
    assert.deepEqual(s, snapshot);
    assert.ok(apply('attack').ok);
    assert.equal(gearStats(s).attack, 16);
    assert.equal(s.cards.attack, 0);
    assert.equal(s.gold, snapshot.gold - 400);
    assert.equal(s.stones, snapshot.stones - 3);
    const worn = structuredClone(s);
    assert.equal(apply('hp', 20, snapshot.revision).ok, false);
    assert.equal(apply('attack').ok, false);
    assert.deepEqual(s, worn);
    assert.ok(apply('hp').ok);
    assert.deepEqual(gearStats(s), { attack: 12, defense: 0, hp: 20 });
    assert.deepEqual(s.cards, { attack: 0, defense: 0, hp: 0 });
});
test('锁定保护单件和批量分解，旧档保留附魔并迁移空卡袋', () => {
    const s = createGear(true, true);
    s.items[0].enchant = 'defense';
    delete s.cards;
    const loaded = restoreGear(s);
    assert.equal(gearStats(loaded).defense, 8);
    assert.deepEqual(loaded.cards, { attack: 0, defense: 0, hp: 0 });
    awardGear(loaded, 3, false, () => 0);
    awardGear(loaded, 3, false, () => 0);
    assert.equal(loaded.cards.attack, 2);
    const act = (a) => transact(loaded, 3, loaded.revision, 2, a);
    assert.ok(act('lock').ok);
    assert.equal(act('salvage').ok, false);
    assert.equal(salvagePreview(loaded).length, 1);
    assert.equal(salvageBatch(loaded, 3, loaded.revision), 1);
    assert.equal(restoreGear(loaded).items[1].locked, true);
    assert.ok(act('lock').ok);
    assert.ok(act('salvage').ok);
    loaded.cards.attack = -1;
    assert.throws(() => restoreGear(loaded));
});
test('掉落、穿脱、分解和满包边界', () => {
    const s = createGear();
    assert.equal(awardGear(s, 2, true), '');
    assert.equal(awardGear(s, 3, false), '晨风剑');
    toggleWeapon(s);
    for (let i = 0; i < 40; i++) awardGear(s, 3, true, () => 0);
    assert.equal(bagSize(s), 40);
    assert.equal(s.items[1].quality, 2);
    toggleWeapon(s);
    assert.equal(s.worn[0], 1);
    assert.match(awardGear(s, 3, true), /已满/);
    assert.ok(transact(s, 3, s.revision, 2, 'toggle').ok);
    assert.equal(s.worn[0], 2);
    assert.ok(!transact(s, 3, s.revision, 2, 'salvage').ok);
    assert.ok(transact(s, 3, s.revision, 3, 'salvage').ok);
    assert.equal(bagSize(s), 39);
});
test('强化等级门槛、消耗、重复提交和无失败保底', () => {
    const s = createGear(true, true);
    assert.ok(!transact(s, 10, 0, 1, 'enhance').ok);
    s.gold = 10000;
    s.stones = 100;
    assert.ok(!transact(s, 9, 0, 1, 'enhance').ok);
    const roll = () => transact(s, 10, s.revision, 1, 'enhance', () => 0.9999);
    assert.ok(roll().ok);
    const snapshot = structuredClone(s);
    assert.ok(!transact(s, 10, 0, 1, 'enhance').ok);
    assert.deepEqual(s, snapshot);
    for (let i = 0; i < 8; i++) roll();
    assert.equal(s.items[0].fail, 0);
    assert.equal(s.items[0].plus, 5);
    s.items[0].fail=4; // 历史失败计数不再改变判定
    roll();
    assert.equal(s.items[0].plus,5);
    assert.ok(transact(s,10,s.revision,1,'enhance',()=>.6999).ok);
    assert.equal(s.items[0].plus, 6);
    assert.equal(s.items[0].fail, 0);
});
test('继承不复制强化和附魔，重铸保留强化', () => {
    const s = createGear(true, true);
    s.gold = 2000;
    s.stones = 100;
    awardGear(s, 20, true, () => 0);
    const act = (id, a) => transact(s, 20, s.revision, id, a, () => 0);
    act(1, 'enhance');
    act(1, 'enchant');
    assert.ok(act(2, 'inherit').ok);
    assert.equal(s.items[0].enchant, null);
    assert.equal(s.items[0].plus, 0);
    assert.ok(act(2, 'reroll').ok);
    assert.equal(s.items[1].enchant, 'attack');
    assert.equal(s.items[1].plus, 1);
    assert.equal(s.items[1].affix, 'defense');
    assert.ok(!act(2, 'inherit').ok);
});
