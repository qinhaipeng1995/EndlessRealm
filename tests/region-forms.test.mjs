import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { enemyScene } from '../client/enemyScene.ts';
import { regionForm, regionHint, regionPose } from '../client/regionForm.ts';
import { WAVES } from '../configs/waves.ts';
import { enemySpec } from '../shared/waves.ts';

const variants = WAVES.regions
    .slice(1)
    .map(({ kind }, i) => ({
        kind,
        variant: i + 1,
        hp: 100,
        max: 100,
        x: 0,
        y: 0,
        id: i,
        flash: 0,
        cooldown: 100,
    }));
test('地域形态校验种类、旧档和首领，蓄力与受击选择动作帧', () => {
    for (const e of variants) {
        assert.equal(regionForm(e), e.variant);
        assert.equal(regionForm({ ...e, boss: true }), 0);
        assert.equal(regionForm({ ...e, variant: undefined }), 0);
        assert.equal(regionForm({ ...e, variant: 99 }), 0);
        assert.equal(regionForm({ ...e, kind: 'queen' }), 0);
        assert.equal(regionPose(e, 10, true), 0);
        assert.equal(regionPose({ ...e, warning: {} }, 10, true), 2);
        assert.equal(regionPose({ ...e, flash: 1, warning: {} }, 10, false), 3);
    }
    assert.match(regionHint({ ...variants[1], restored: true }), /回复已用/);
    assert.match(regionHint({ ...variants[4], followUp: true }), /第二次/);
});
test('虚空近卫半血换形与双防一致，混合队列独立复用，不残留旧形态', () => {
    const scene = new Scene(),
        draw = enemyScene(scene, () => {});
    const group = structuredClone(variants);
    group.push({ ...group[5], hp: 50 });
    const copy = structuredClone(group);
    const player = { x: 0, y: 0 };
    assert.equal(draw(group, player, 1), 7);
    assert.deepEqual(group, copy);
    assert.equal(scene.children.length, 19);
    for (const m of scene.children) {
        assert.equal(m.count, 1);
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(m.geometry.attributes.color.array.every(Number.isFinite));
    }
    for (const [hp, form, physical, elemental] of [
        [51, 6, 72, 8],
        [50, 7, 8, 72],
        [1, 7, 8, 72],
        [90, 6, 72, 8],
    ]) {
        const e = { ...group[5], hp };
        assert.equal(regionForm(e), form);
        assert.deepEqual(
            [enemySpec(e).physical, enemySpec(e).elemental],
            [physical, elemental],
        );
        assert.match(regionHint(e), form === 6 ? /元素/ : /物理/);
        draw([e], player, 2);
        assert.equal(scene.children.length, 19);
        assert.deepEqual(
            scene.children.filter((m) => m.visible).map((m) => m.uuid),
            scene.children
                .slice(form === 6 ? 13 : 16, form === 6 ? 16 : 19)
                .map((m) => m.uuid),
        );
    }
});
