import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Matrix4, Color } from 'three';
import { enemyScene } from '../client/enemyScene.ts';
import { WAVES } from '../configs/waves.ts';

const kinds = Object.keys(WAVES.monsters);
const player = { x: 195, y: 345 };
function enemy(kind, id = 1) {
    return {
        ...player,
        id,
        kind,
        hp: 20,
        max: 40,
        flash: 0,
        cooldown: 0,
        boss: WAVES.leaders.includes(kind),
        elite: kind === 'guard',
        depth: 0,
    };
}

test('每种敌人都有独立轮廓和有限几何，模型动画不改变战斗状态', () => {
    const scene = new Scene();
    const draw = enemyScene(scene, () => {});
    const targets = kinds.map((kind, i) => enemy(kind, i + 1));
    const copy = structuredClone(targets);
    assert.equal(draw(targets, player, 0.1), kinds.length);
    const geometry = new Set();
    for (const mesh of scene.children) {
        mesh.geometry.computeBoundingBox();
        assert.ok(Number.isFinite(mesh.geometry.boundingBox.max.y));
        assert.equal(mesh.count, 1);
        assert.ok(mesh.geometry.index.count > 0);
        geometry.add(mesh.geometry);
    }
    assert.equal(geometry.size, 2 + 3 * (kinds.length - 2));
    const snapshots = scene.children.map((m) =>
        m.instanceMatrix.array.slice(0, 16),
    );
    draw(targets, player, 0.37);
    for (const [i, mesh] of scene.children.entries()) {
        assert.ok(
            mesh.instanceMatrix.array.slice(0, 16).every(Number.isFinite),
        );
        assert.notDeepEqual(
            mesh.instanceMatrix.array.slice(0, 16),
            snapshots[i],
        );
    }
    assert.deepEqual(targets, copy);
});
test('同类满编复用部件、受击颜色独立、离屏和清场不留下实例', () => {
    const scene = new Scene(),
        shadows = [];
    const draw = enemyScene(scene, (i) => shadows.push(i));
    const group = Array.from({ length: WAVES.maxCount }, (_, i) =>
        enemy('guard', i + 1),
    );
    group[0].flash = 165;
    assert.equal(draw(group, player, 1), WAVES.maxCount);
    assert.equal(shadows.at(-1), WAVES.maxCount);
    assert.equal(scene.children.length, 3);
    const old = scene.children.slice();
    for (const m of old) {
        assert.equal(m.count, WAVES.maxCount);
        const c = new Color();
        m.getColorAt(0, c);
        assert.ok(c.r > 1);
        m.getColorAt(1, c);
        assert.equal(c.r, 1);
    }
    group[1].x += 900;
    group[2].hp = 0;
    assert.equal(draw(group, player, 2), WAVES.maxCount - 2);
    assert.equal(draw([], player, 3), 0);
    assert.ok(old.every((m) => !m.visible && m.count === 0));
    draw(group, player, 4);
    for (const [i, m] of old.entries()) assert.equal(m, scene.children[i]);
});
test('预警蓄力和受击可以在同一时刻独立驱动模型，取消后恢复', () => {
    const scene = new Scene(),
        draw = enemyScene(scene, () => {});
    const e = enemy('ram');
    const pose = () => {
        draw([e], player, 1);
        const matrix = new Matrix4();
        scene.children[0].getMatrixAt(0, matrix);
        return matrix.elements;
    };
    const rest = pose();
    e.warning = {
        type: 'dash',
        left: 250,
        total: 850,
        x: 100,
        y: 300,
        radius: 41,
    };
    const wait = pose();
    assert.notDeepEqual(wait, rest);
    e.flash = 130;
    assert.notDeepEqual(pose(), wait);
    delete e.warning;
    e.flash = 0;
    assert.deepEqual(pose(), rest);
});
