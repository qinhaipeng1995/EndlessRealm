import test from 'node:test';
import assert from 'node:assert/strict';
import { appearance } from '../shared/appearance.ts';
import { makeHero } from '../client/models.ts';
import { drawWearPose } from '../client/mini/wear.ts';

function mixed() {
    const items = ['cloth', 'heavy', 'leather', 'light'].map((armor, i) => ({
        armor, id: i + 1, slot: i + 1, set: 0, quality: 3, plus: 0,
    }));
    return { items, worn: [0, 1, 2, 3, 4, 0, 0, 0] };
}

test('四甲在本地可混穿，队友公开快照仍仅含套装、主手强化与品质', () => {
    const inv = mixed();
    const local = appearance(inv, true);
    assert.deepEqual(local.armor.slice(1, 5), ['cloth', 'heavy', 'leather', 'light']);
    assert.deepEqual(Object.keys(appearance(inv)).sort(), ['glow', 'qualities', 'sets']);
    for (const piece of inv.items) delete piece.armor;
    assert.deepEqual(appearance(inv, true), appearance(inv));
    assert.equal(local.armor[2], 'heavy');
});

for (const mage of [false, true]) {
    const job = mage ? '法师' : '剑士';
    test(job + '同品质同套装只换甲种，三维主衣、双肩、腿甲分别刷新', () => {
        const hero = makeHero(mage, true);
        const inv = mixed();
        const lengths = [];
        for (const armor of ['heavy', 'cloth', 'light', 'leather']) {
            inv.items[1].armor = armor;
            const coat = hero.body.geometry;
            const shoulder = hero.arms[0].children.at(-1);
            hero.dress(appearance(inv, true));
            assert.notEqual(hero.body.geometry, coat);
            assert.notEqual(hero.arms[0].children.at(-1), shoulder);
            hero.body.geometry.computeBoundingBox();
            lengths.push(hero.body.geometry.boundingBox.min.y);
            const leg = hero.legs[0].children.at(-1);
            const fitted = hero.body.geometry;
            inv.items[2].armor = armor;
            hero.dress(appearance(inv, true));
            assert.notEqual(hero.legs[0].children.at(-1), leg);
            assert.equal(hero.body.geometry, fitted);
        }
        assert.ok(lengths[1] < lengths[3]);
    });
    test(job + '战斗、图集降级和试穿均跟随四个部位，试穿不写档', () => {
        const inventory = mixed();
        const saved = structuredClone(inventory);
        for (const sheet of [undefined, { width: 576, height: 576 }]) {
            const draw = (preview) => {
                const fills = [];
                let depth = 0;
                const pen = new Proxy({
                    save() { depth++; },
                    restore() { depth--; },
                    fill() { fills.push(this.fillStyle); },
                    createLinearGradient: () => ({ addColorStop() {} }),
                }, { get: (o, k) => o[k] ?? (() => {}) });
                drawWearPose(pen, { inventory, isMage: mage }, 0, preview, undefined, sheet);
                assert.equal(depth, 0);
                return fills;
            };
            const all = draw();
            for (const [index, color] of ['#fff5df', '#43527a', '#995835', '#f2f6ec'].entries()) {
                assert.ok(all.includes(color));
                assert.ok(!draw(inventory.items[index]).includes(color));
            }
        }
        assert.deepEqual(inventory, saved);
    });
}
