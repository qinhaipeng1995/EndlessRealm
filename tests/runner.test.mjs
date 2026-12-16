import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { MOTION } from '../configs/motion.ts';
import { Battle } from '../shared/battle.ts';
import { LEGS, legFrame } from '../client/legCycle.ts';
import { runPart } from '../client/runner.ts';
import { gait, lean } from '../client/motion.ts';
import { upperFrame } from '../client/stride.ts';

test('双端十二帧图集一致，步态与两只靴子一一对应', () => {
    const bytes = readFileSync('client/mini/assets/run_legs.webp');
    assert.deepEqual(bytes, readFileSync('client/assets/run_legs.webp'));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.equal(bytes.readUIntLE(24, 3) + 1, 1152);
    assert.equal(bytes.readUIntLE(27, 3) + 1, 448);
    for (const mage of [true, false]) {
        const seen = new Set();
        for (let i = 0; i < 12; i++) {
            const step = legFrame((i + 0.5) * MOTION.stepMs / 3);
            assert.equal(step, i);
            const part = runPart(mage, i % 4, 6, step);
            assert.deepEqual(part.anchors.slice(0, 10), runPart(mage, 0, 6, 0).anchors.slice(0, 10));
            seen.add(part.anchors.slice(10, 14).join());
            for (const leg of LEGS[i]) {
                // 屈膝回收时脚跟会高于膝盖，两段骨长仍须保持不变。
                const shin = Math.hypot(leg.ankleX - leg.kneeX, leg.ankleY - leg.kneeY);
                const hipY = leg.hipX < 0 ? 2 : -8;
                const thigh = Math.hypot(leg.hipX - leg.kneeX, hipY - leg.kneeY);
                assert.ok(Math.abs(shin - 60) < 1e-8 && Math.abs(thigh - 60) < 1e-8);
                assert.ok(Math.abs(leg.ankleX) < 120);
            }
        }
        assert.equal(seen.size, 12);
        assert.equal(legFrame(4 * MOTION.stepMs), 0);
    }
});

test('三斩的挥击顺序和收招力度不同，动作结束回正', () => {
    const stages = [1, 2, 3].map(stage =>
        [0, 60, 100, 200, 220].map(t => upperFrame(false, t, stage)).join());
    assert.equal(new Set(stages).size, 3);
    assert.ok(lean(false, 110, 3) > lean(false, 110, 1));
    assert.equal(lean(false, 260, 3), 0);
});

test('反向即时响应，暂停不重复推进，刹停落脚且传送清空惯性', () => {
    const b = new Battle();
    gait(b);
    for (let i = 0; i < 6; i++) {
        b.timer += 20;
        b.player.x += 3.16;
        gait(b);
    }
    b.timer += 16;
    b.facing = -1;
    b.player.x -= 2.5;
    const state = gait(b);
    assert.equal(state.turn, 1);
    const frozen = { ...state };
    assert.deepEqual({ ...gait(b) }, frozen);
    for (let i = 0; i < 8; i++) {
        b.timer += 16;
        gait(b);
    }
    assert.equal(state.weight, 0);
    assert.ok(Math.abs(Math.sin(state.phase * Math.PI / (2 * MOTION.stepMs))) < 1e-6);
    b.player.x += 500;
    b.timer += 16;
    assert.equal(gait(b).lag, 0);
});
