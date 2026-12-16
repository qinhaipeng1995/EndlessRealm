import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeHero } from '../client/models.ts';
import { Box3, Vector3 } from 'three';

test('两职业三套装与初始外观均能建立，强化复用几何，卸下释放旧部件', () => {
    for (const mage of [true, false]) {
        const hero = makeHero(mage);
        const starter = hero.pivot.children[0];
        const silhouettes = new Set();
        let released = 0;
        for (const set of [0, 1, 2]) {
            const look = { sets: Array(8).fill(set), glow: 12 };
            hero.dress(look);
            assert.equal(starter.visible, false);
            const item = hero.pivot.children.at(-1);
            item.geometry.addEventListener('dispose', () => released++);
            const box = new Box3().setFromObject(item);
            silhouettes.add(
                [
                    box.min.x,
                    box.max.y,
                    box.max.x,
                    item.geometry.attributes.position.count,
                ].join(),
            );
            hero.dress({ ...look, glow: 14 });
            hero.shine(1.7);
            assert.equal(item, hero.pivot.children.at(-1));
            assert.equal(released, set);
            hero.root.traverse((obj) => {
                if (!obj.geometry) return;
                obj.geometry.computeBoundingSphere();
                assert.ok(Number.isFinite(obj.geometry.boundingSphere.radius));
            });
        }
        assert.equal(silhouettes.size, 3);
        hero.dress({ sets: Array(8).fill(-1), glow: 0 });
        assert.equal(released, 3);
        assert.equal(starter.visible, true);
    }
});
test('法杖宝石随持杖手移动，三套装各用对应杖头高度', () => {
    const hero = makeHero(true);
    for (const set of [-1, 0, 1, 2]) {
        hero.dress({ sets: Array(8).fill(set), glow: 0 });
        hero.arms[1].rotation.x = -1;
        hero.root.updateMatrixWorld(true);
        const start = hero.staffTip(new Vector3());
        const local = hero.pivot.worldToLocal(start.clone());
        assert.ok(Math.abs(local.y - [26, 26, 30, 24][set + 1]) < 1e-5);
        hero.arms[1].rotation.x = -1.8;
        hero.root.updateMatrixWorld(true);
        assert.ok(start.distanceTo(hero.staffTip(new Vector3())) > 5);
    }
});
