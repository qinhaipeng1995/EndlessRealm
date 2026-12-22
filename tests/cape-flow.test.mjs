import test from 'node:test';
import assert from 'node:assert/strict';
import { capeSwing, hasCape } from '../client/cape.ts';
import { drawClothFit } from '../client/mini/clothFit.ts';
import { anchors, drawActor } from '../client/mini/heroPose.ts';
import { MOTION } from '../configs/motion.ts';

const sheet = { width: 576, height: 576 };
function trace(draw) {
    const log = [];
    const g = new Proxy(
        {},
        {
            get: (obj, key) =>
                obj[key] ?? ((...args) => log.push([key, ...args])),
        },
    );
    draw(g);
    return log;
}

test('披风摆幅有界，跟随十二帧步态循环，暂停时不推进', () => {
    for (let i = 0; i < 1200; i++) {
        const swing = capeSwing(i * 17, i);
        assert.ok(Math.abs(swing) <= 0.201);
        assert.ok(
            Math.abs(swing - capeSwing(i * 17, i + 4 * MOTION.stepMs)) < 1e-9,
        );
    }
    assert.notEqual(capeSwing(0), capeSwing(250));
});

test('缺图、错误尺寸和空槽保留原披风，双职业十一姿态裁切只包围角色图', () => {
    assert.equal(hasCape(undefined, 0), false);
    assert.equal(hasCape({ width: 576, height: 1 }, 1), false);
    for (const n of [-1, 3, 0.5, undefined])
        assert.equal(hasCape(sheet, n), false);
    for (const mage of [false, true])
        for (let i = 0; i <= 10; i++) {
            const images = {
                hero_states: sheet,
                mage: sheet,
                hero_moves: sheet,
            };
            const log = trace((g) =>
                drawActor(g, images, mage, i, hasCape(sheet, i % 3)),
            );
            assert.deepEqual(
                log.slice(-3).map((a) => a[0]),
                ['clip', 'drawImage', 'restore'],
            );
            assert.ok(
                log
                    .filter((a) => a[0] === 'lineTo')
                    .every((a) => a.slice(1).every(Number.isFinite)),
            );
            assert.deepEqual(
                trace((g) => drawActor(g, images, mage, i)),
                [log.at(-2)],
            );
        }
});

test('肩饰闪光只在高品质短时出现，静态模式忽略步频', () => {
    const paint = (q, time, phase) =>
        trace((g) =>
            drawClothFit(
                g,
                sheet,
                2,
                0,
                q,
                anchors(false, 8),
                false,
                'gold',
                time,
                phase,
            ),
        );
    const lights = (log) =>
        log.filter((a) => a[0] === 'quadraticCurveTo').length;
    assert.equal(lights(paint(3, 260)), 0);
    for (const q of [4, 5]) {
        assert.equal(lights(paint(q, 260)), 4);
        assert.equal(lights(paint(q, 700)), 0);
        assert.deepEqual(paint(q, undefined, 0), paint(q, undefined, 130));
        assert.equal(lights(paint(q)), 0);
    }
});
