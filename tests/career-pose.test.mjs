import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { makeHero } from '../client/models.ts';
import { careerPose, strikeClock } from '../client/careerPose.ts';
import { Battle } from '../shared/battle.ts';

test('剑身拖尾取腕部轨迹，暂停不增采样，换人清空，朝向与步频保持', () => {
    const scene = new T.Scene();
    const hero = makeHero();
    const pose = careerPose(scene, hero, false);
    const [trail] = scene.children;
    const b = new Battle();
    b.job = '血怒战士';
    hero.root.rotation.y = 0.6;
    hero.legs[0].rotation.x = 0.32;
    const arc = { stage: 3, time: 0 };
    pose(b, arc, 0, 1);
    assert.equal(trail.visible, false);
    const tip = new T.Vector3(0, 42, 0).applyMatrix4(hero.pivot.matrixWorld);
    b.timer = arc.time = 40;
    pose(b, arc, 0, 1);
    assert.equal(trail.visible, true);
    const points = trail.geometry.attributes.position;
    assert.ok(
        new T.Vector3().fromBufferAttribute(points, 3).distanceTo(tip) < 0.001,
    );
    pose(b, arc, 0, 1);
    assert.equal(trail.geometry.drawRange.count, 6);
    assert.equal(hero.root.rotation.y, 0.6);
    assert.equal(hero.legs[0].rotation.x, 0.32);
    const next = new Battle();
    next.job = '御剑使';
    pose(next, arc, 0, 0);
    assert.equal(trail.visible, false);
});

test('轻重斩分别短暂停留，均按原时间收招且时间单调', () => {
    for (const heavy of [true, false]) {
        let held = 0;
        for (let t = 1; t <= 335; t++) {
            const delta = strikeClock(t, heavy) - strikeClock(t - 1, heavy);
            assert.ok(delta >= 0);
            if (delta === 0) held++;
        }
        assert.equal(held, heavy ? 52 : 26);
        assert.equal(strikeClock(335, heavy), 335);
    }
});

test('两种施法动作的光球跟随实际杖头，结束隐藏，无战斗状态写入', () => {
    const positions = [];
    for (const job of ['元素术士', '星界召唤师']) {
        const scene = new T.Scene();
        const hero = makeHero(true);
        const pose = careerPose(scene, hero, true);
        const [orb] = scene.children;
        const b = new Battle('法师');
        b.job = job;
        b.pending = { angle: 0, left: 12, id: 1 };
        const before = JSON.stringify(b);
        pose(b, undefined, 0.9, 0);
        assert.ok(orb.visible);
        assert.ok(orb.position.equals(hero.staffTip(new T.Vector3())));
        positions.push(orb.position.clone());
        assert.equal(JSON.stringify(b), before);
        b.pending = undefined;
        pose(b, undefined, 0, 0);
        assert.equal(orb.visible, false);
    }
    assert.ok(positions[0].distanceTo(positions[1]) > 1);
});
