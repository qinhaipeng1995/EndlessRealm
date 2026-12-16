import assert from 'node:assert/strict';
import test from 'node:test';
import { outfitPreview } from '../client/gearPanel.ts';
import {
    createGear,
    gearStats,
    pieceStats,
    transact,
} from '../shared/equipment.ts';
import { GEAR } from '../configs/equipment.ts';

function outfit(count, set) {
    const s = createGear();
    for (let i = 0; i < count; i++) {
        const p = append(s, i, set);
        s.worn[i] = p.id;
    }
    return s;
}
function append(s, slot, set) {
    const p = {
        id: s.next++,
        slot,
        set,
        quality: 4,
        level: 23,
        plus: 8,
        fail: 1,
        affix: 'defense',
        amount: 2,
        enchant: 'hp',
    };
    s.items.push(p);
    return p;
}
function verify(s, p) {
    const snapshot = structuredClone(s);
    const result = outfitPreview(s, p);
    assert.deepEqual(s, snapshot);
    assert.deepEqual(result.before, gearStats(s));
    const actual = transact(snapshot, 23, s.revision, p.id, 'toggle');
    assert.equal(actual.ok, !result.blocked);
    if (actual.ok) assert.deepEqual(result.after, gearStats(snapshot));
    return result;
}

test('每套装备跨过 2、4、6 件时，穿戴与卸下预览和实际结算一致', () => {
    for (let set = 0; set < GEAR.sets.length; set++) {
        for (const n of GEAR.setBonus) {
            const s = outfit(n - 1, set);
            const p = append(s, n - 1, set);
            const result = verify(s, p);
            const tier = result.sets[set].tiers.find((t) => t.needed === n);
            assert.equal(tier.active, false);
            assert.equal(tier.future, true);
            for (const k of GEAR.affixes)
                assert.equal(
                    result.after[k] - result.before[k] - pieceStats(p)[k],
                    tier.key === k ? tier.value : 0,
                );
            s.worn[n - 1] = p.id;
            const removed = verify(s, p);
            assert.deepEqual(removed.after, result.before);
            assert.equal(removed.removing, true);
        }
    }
});
test('同部位替换可同时失去旧套装与激活新套装，同套替换不重复计件', () => {
    const s = outfit(3, 0);
    s.items[2].set = 1;
    const diff = verify(s, append(s, 0, 1));
    assert.deepEqual(
        diff.sets.map((t) => [t.before, t.after]),
        [
            [2, 1],
            [1, 2],
            [0, 0],
        ],
    );
    assert.deepEqual(diff.before, diff.after);
    const same = verify(s, append(s, 0, 0));
    assert.ok(same.sets.every((t) => t.before === t.after));
});
test('满包限制直接卸下，可原位替换或穿戴空槽', () => {
    const s = outfit(1, 2);
    for (let i = 0; i < GEAR.capacity; i++) append(s, i % 8, 1);
    assert.equal(verify(s, s.items[0]).blocked, true);
    assert.equal(verify(s, s.items[1]).blocked, false);
    assert.equal(verify(s, s.items[2]).blocked, false);
});
