import assert from 'node:assert/strict';
import test from 'node:test';
import { makeHero } from '../client/models.ts';
import { Vector3 } from 'three';

test('披风领口固定、末端随风，换装和卸下不累积形变', () => {
    for (const mage of [false, true]) {
        const h = makeHero(mage, true);
        const initial = h.ribbon.geometry;
        for (const set of [-1, 0, 1, 2, -1]) {
            h.dress({
                sets: Array(8).fill(set),
                qualities: Array(8).fill(5),
                glow: 0,
            });
            const geo = h.ribbon.geometry;
            if (set === -1) assert.equal(geo, initial);
            const { position } = geo.attributes;
            const { position: offset, normal } = geo.morphAttributes;
            assert.equal(offset.length, 2);
            assert.equal(normal.length, 2);
            assert.ok(
                normal.every((attr) => attr.array.every(Number.isFinite)),
            );
            let pinned = 0,
                flexible = 0;
            for (let i = 0; i < position.count; i++) {
                const r = Math.hypot(position.getX(i), position.getZ(i));
                const amplitude = Math.hypot(
                    offset[0].getY(i),
                    offset[1].getY(i),
                );
                if (r <= 6) {
                    assert.equal(amplitude, 0);
                    pinned++;
                }
                if (amplitude > 0.6) flexible++;
            }
            assert.ok(pinned > 0 && flexible > 0);
            h.shine(1);
            const saved = h.ribbon.morphTargetInfluences.slice();
            h.shine(2);
            assert.notDeepEqual(h.ribbon.morphTargetInfluences, saved);
            h.shine(1);
            assert.deepEqual(h.ribbon.morphTargetInfluences, saved);
            assert.equal(h.ribbon.geometry, geo);
            if (set !== -1) {
                const finish =
                    h.pivot.children.at(-1).geometry.attributes.finish;
                assert.ok(finish.array.includes(1));
            }
        }
    }
});

test('双职业换装和抬臂保持掌心握点，四种衣身和披风都能独立还原', () => {
    for (const mage of [false, true]) {
        const h = makeHero(mage, true);
        const hand = h.arms[mage ? 1 : 0];
        const signature = new Set();
        const capes = new Set();
        for (const set of [1, 0, 2, -1]) {
            h.dress({
                sets: Array(8).fill(set),
                qualities: Array(8).fill(5),
                glow: 15,
            });
            signature.add(h.body.geometry.attributes.color.getX(0));
            capes.add(h.ribbon.geometry.attributes.color.getX(0));
            for (const angle of [-0.5, -1.6, 0.3]) {
                hand.rotation.set(angle, 0.45, 0.38);
                const palm = hand.localToWorld(new Vector3(0, -13, 0));
                assert.ok(
                    h.pivot.getWorldPosition(new Vector3()).distanceTo(palm) <
                        1e-6,
                );
            }
            for (const mesh of [h.body, h.ribbon, h.head, h.tail]) {
                const a = mesh.geometry.attributes;
                assert.equal(a.normal.count, a.position.count);
                assert.ok(a.normal.array.every(Number.isFinite));
                assert.ok(a.position.array.every(Number.isFinite));
            }
        }
        assert.equal(signature.size, 4);
        assert.equal(capes.size, 4);
    }
});

test('同套换品质只替换相关部件，旧快照回到基础外观，卸下恢复衣身与披风', () => {
    for (const mage of [false, true]) {
        const hero = makeHero(mage);
        const original = hero.body.geometry;
        const scarf = hero.ribbon.geometry;
        const look = { sets: Array(8).fill(1), glow: 0 };
        hero.dress(look);
        const plain = hero.body.geometry.attributes.position.count;
        const weapon = hero.pivot.children.at(-1);
        const qualities = Array(8).fill(0);
        qualities[2] = 5;
        hero.dress({ ...look, qualities });
        assert.ok(hero.body.geometry.attributes.position.count > plain);
        assert.notEqual(hero.ribbon.geometry, scarf);
        assert.equal(hero.pivot.children.at(-1), weapon);
        hero.dress(look);
        assert.equal(hero.body.geometry.attributes.position.count, plain);
        hero.dress({ sets: Array(8).fill(-1), glow: 0 });
        assert.equal(hero.body.geometry, original);
        assert.equal(hero.ribbon.geometry, scarf);
    }
});
