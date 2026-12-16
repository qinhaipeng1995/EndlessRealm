import test from 'node:test';
import assert from 'node:assert/strict';
import { alignStep, stride, upperFrame } from '../client/stride.ts';
import { anchors } from '../client/mini/heroPose.ts';

test('四步循环的头部、同姿势握点和剑尖杖头不随图格跳动', () => {
    for (const mage of [true, false]) {
        for (const size of [82, 84, 105, 106, 444]) {
            for (const upper of [0, 4, 5, 6]) {
                const positions = [];
                for (let leg = 0; leg < 4; leg++) {
                    const pose = upper ? stride(mage, leg, upper).pose : anchors(mage, leg);
                    const g = { translate(x, y) {
                        const point = i => [pose[i] * size / 444 + x, pose[i + 1] * size / 444 + y];
                        positions.push((upper ? [0, 2, 8] : [4]).flatMap(point));
                    }};
                    alignStep(g, mage, leg, !!upper, size);
                }
                assert.equal(positions.length, 4);
                for (const points of positions)
                    points.forEach((v, i) => assert.ok(Math.abs(v - positions[0][i]) < 1e-8));
            }
        }
    }
});

test('走攻二斩逆向回挑，收招后回到跑步，不使用蹲身格', () => {
    assert.equal(upperFrame(true), 4);
    assert.equal(upperFrame(false), 0);
    assert.equal(upperFrame(false, 240), 0);
    for (const stage of [1, 2, 3]) {
        const frames = [0, 95, 180].map(t => upperFrame(false, t, stage));
        assert.deepEqual(frames, stage === 2 ? [5, 6, 4] : [6, 5, 5]);
        assert.equal(upperFrame(false, 220, stage), [0, 5, 4, 6][stage]);
    }
});

test('双职业24组腰带对齐，靴子随步态，武器和首饰随上身，复用组合', () => {
    const poses = new Set();
    for (const mage of [true, false]) {
        for (let leg = 0; leg < 4; leg++) {
            for (let upper = 4; upper <= 6; upper++) {
                const part = stride(mage, leg, upper);
                poses.add(part);
                assert.equal(part, stride(mage, leg, upper));
                const torso = anchors(mage, upper);
                const legs = anchors(mage, leg);
                assert.deepEqual(part.pose.slice(8, 14), legs.slice(8, 14));
                for (const i of [0, 2, 4, 6, 14, 16, 18]) {
                    assert.equal(part.pose[i] - legs[8], torso[i] - torso[8]);
                    assert.equal(part.pose[i + 1] - legs[9], torso[i + 1] - torso[9]);
                }
            }
        }
    }
    assert.equal(poses.size, 24);
});
