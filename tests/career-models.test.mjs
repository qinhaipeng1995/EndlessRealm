import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Battle } from '../shared/battle.ts';
import { makeHero } from '../client/models.ts';
import { careerDress } from '../client/careerModels.ts';
import { careerEffects } from '../client/careerEffects.ts';

test('四职业模型随穿戴让位，换人不叠加，重选复用已有挂件', () => {
    for (const mage of [false, true]) {
        const b = new Battle(mage ? '法师' : '剑士');
        const h = makeHero(mage);
        const parent = mage ? h.tail : h.head;
        const dress = careerDress(h);
        const start = parent.children.length;
        const jobs = b.branches;
        for (const job of [...jobs, ...jobs]) {
            b.job = job;
            dress(b);
            const visible = parent.children
                .slice(start)
                .filter((m) => m.visible);
            assert.equal(visible.length, 1);
            assert.ok(visible[0].geometry.attributes.position.count > 0);
        }
        assert.equal(parent.children.length, start + 2);
        b.inventory.worn[0] = 7;
        dress(b);
        assert.equal(h.pivot.children.at(-1).visible, false);
        assert.equal(parent.children.at(-1).visible, true);
        b.inventory.worn[1] = 8;
        dress(b);
        assert.equal(parent.children.at(-1).visible, false);
    }
});

test('星兽数量、进化翅膀和飞剑随状态切换，危险时停用环剑', () => {
    const scene = new T.Scene();
    const draw = careerEffects(scene, true);
    const b = new Battle('法师');
    b.job = '星界召唤师';
    const models = () => scene.children.slice(1).filter((o) => o.visible);
    draw(b, false);
    assert.equal(models().length, 1);
    assert.ok(models()[0].children.every((o) => !o.visible));
    b.awakened = 600;
    b.ranks[2] = 5;
    draw(b, false);
    assert.equal(models().length, 3);
    assert.ok(models()[0].children.every((o) => o.visible));
    b.job = '御剑使';
    draw(b, false);
    assert.equal(models().length, 3);
    assert.ok(models().every((o) => !o.children.length));
    b.enemies[0].warning = {};
    draw(b, false);
    assert.equal(models().length, 0);
});

test('命中碎光的投影中心、容量与时间可重现，落空和密集场景不生成', () => {
    const scene = new T.Scene();
    const draw = careerEffects(scene, false);
    const [mesh] = scene.children;
    const b = new Battle();
    b.job = '血怒战士';
    b.effects = [{ kind: 'arc', time: 20 }];
    draw(b, false);
    assert.equal(mesh.count, 0);
    const hit = {
        kind: 'hit',
        x: b.player.x + 64,
        y: b.player.y + 11,
        time: 0,
        angle: 0,
    };
    b.effects = [hit];
    draw(b, false);
    assert.equal(mesh.count, 4);
    const matrix = new T.Matrix4();
    let x = 0,
        y = 0;
    for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        x += matrix.elements[12];
        y += 1.5 + 0.6 * matrix.elements[14] - 0.8 * matrix.elements[13];
    }
    assert.ok(Math.abs(x / 4 - 64) < 0.001 && Math.abs(y / 4 - 11) < 0.001);
    const first = mesh.instanceMatrix.array.slice();
    draw(b, false);
    assert.deepEqual(mesh.instanceMatrix.array, first);
    b.effects = Array(40).fill(hit);
    draw(b, false);
    assert.equal(mesh.count, 72);
    draw(b, true);
    assert.equal(mesh.count, 0);
    b.enemies = Array(25).fill(b.enemies[0]);
    draw(b, false);
    assert.equal(mesh.count, 0);
});
