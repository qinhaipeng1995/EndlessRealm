import test from 'node:test';
import assert from 'node:assert/strict';
import { appearance } from '../shared/appearance.ts';
import { anchors } from '../client/mini/heroPose.ts';
import { drawPeerWear, drawWearPose } from '../client/mini/wear.ts';
import { runPart } from '../client/runner.ts';

function trace(draw) {
    const ops = [];
    let depth = 0;
    const pen = new Proxy(
        {
            createLinearGradient: () => ({ addColorStop() {} }),
            save() {
                depth++;
            },
            restore() {
                assert.ok(depth-- > 0);
            },
        },
        {
            get(obj, key) {
                return (
                    obj[key] ??
                    ((...args) => {
                        assert.ok(args.every(Number.isFinite), String(key));
                        ops.push([key, ...args]);
                    })
                );
            },
        },
    );
    draw(pen);
    assert.equal(depth, 0);
    return ops;
}
for (const mage of [false, true]) {
    test(
        (mage ? '法师' : '剑士') +
            ' 三套八部位与本人共用动作锚点，跑动、出手、受击、倒地不偏移',
        () => {
            const designs = [];
            for (let set = 0; set < 3; set++) {
                const items = Array.from({ length: 8 }, (_, slot) => ({
                    id: slot + 1,
                    slot,
                    set,
                    quality: 5,
                    plus: slot === 0 ? 12 : 0,
                }));
                const inventory = { items, worn: items.map((i) => i.id) };
                const look = appearance(inventory);
                const before = JSON.stringify(look);
                const poses = Array.from({ length: 11 }, (_, frame) =>
                    anchors(mage, frame),
                );
                for (let leg = 0; leg < 12; leg++)
                    for (let upper = 0; upper <= 6; upper++)
                        poses.push(runPart(mage, 0, upper, leg).anchors);
                for (const pose of poses) {
                    const self = trace((g) =>
                        drawWearPose(
                            g,
                            { inventory, isMage: mage },
                            0,
                            undefined,
                            pose,
                        ),
                    );
                    const other = trace((g) =>
                        drawPeerWear(g, look, pose, mage),
                    );
                    assert.ok(self.length > 100);
                    assert.deepEqual(other, self);
                }
                assert.equal(JSON.stringify(look), before);
                designs.push(
                    JSON.stringify(
                        trace((g) =>
                            drawPeerWear(
                                g,
                                { sets: [set], glow: 12 },
                                poses[8],
                                mage,
                            ),
                        ),
                    ),
                );
            }
            assert.equal(new Set(designs).size, 3);
        },
    );
}
test('缺失、空槽和异常外观不产生脏绘制，旧版缺品质可用', () => {
    const draw = (look) =>
        trace((g) => drawPeerWear(g, look, anchors(false, 8), false));
    for (const look of [
        undefined,
        {},
        { sets: [] },
        { sets: [-1, 4, NaN, undefined, 0.5] },
    ])
        assert.deepEqual(draw(look), []);
    assert.deepEqual(
        draw({ sets: [1] }),
        draw({ sets: [1], qualities: [0], glow: 0 }),
    );
    assert.deepEqual(draw({ sets: [1], qualities: [99] }), draw({ sets: [1] }));
});
