import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { awakeModels } from '../client/careerAwake.ts';
import { jellyResponse, candyJelly } from '../client/careerJelly.ts';
import { enemyScene } from '../client/enemyScene.ts';

test('四种觉醒分别生成火星、御剑、流星、星兽光点，暂停不推进，结束不残留', () => {
    const scene = new T.Scene();
    const draw = awakeModels(scene);
    for (const [job, counts] of [
        ['血怒战士', [0, 18]],
        ['御剑使', [8, 0]],
        ['元素术士', [0, 4]],
        ['星界召唤师', [0, 24]],
    ]) {
        const b = new Battle();
        b.job = job;
        b.awakened = RULES.rageTime - 460;
        const state = JSON.stringify(b);
        draw(b, false);
        assert.deepEqual(
            scene.children.map((m) => m.count),
            counts,
        );
        const before = scene.children.map((m) =>
            m.instanceMatrix.array.slice(),
        );
        draw(b, false);
        assert.deepEqual(
            scene.children.map((m) => m.instanceMatrix.array),
            before,
        );
        assert.equal(JSON.stringify(b), state);
        draw(b, true);
        assert.ok(scene.children.every((m) => !m.count));
        b.awakened = 0;
        draw(b, false);
        assert.ok(scene.children.every((m) => !m.count));
    }
});

test('受击压缩、回弹和恢复不改怪物坐标，闭眼批次复用', () => {
    assert.equal(jellyResponse(0), 0);
    assert.ok(jellyResponse(130) > 0 && jellyResponse(40) < 0);
    for (const hurt of [false, true])
        assert.ok(
            candyJelly(hurt)
                .finish()
                .attributes.position.array.every(Number.isFinite),
        );
    const b = new Battle();
    const e = b.enemies[0];
    e.kind = 'jelly';
    const scene = new T.Scene();
    const draw = enemyScene(scene, () => {}, true);
    const pos = [e.x, e.y];
    for (const flash of [0, 165, 125, 20, 0, 150, 0]) {
        e.flash = flash;
        draw([e], b.player, 0);
        assert.deepEqual([e.x, e.y], pos);
        assert.equal(scene.children.filter((m) => m.visible).length, 1);
    }
    assert.equal(scene.children.length, 2);
    assert.ok(scene.children[0].visible);
});
