import test from 'node:test';
import assert from 'node:assert/strict';
import { anchors } from '../client/mini/heroPose.ts';
import { runPart } from '../client/runner.ts';
import { drawWearPose, drawPeerWear } from '../client/mini/wear.ts';
import { appearance } from '../shared/appearance.ts';
import { loadImages } from '../client/mini/host.ts';
const sheet = { width: 576, height: 576 };
function render(draw) {
    let depth = 0;
    const stamps = [];
    const pen = new Proxy(
        {
            save() {
                depth++;
            },
            restore() {
                assert.ok(depth-- > 0);
            },
            drawImage(image, ...a) {
                assert.equal(image, sheet);
                assert.ok(a.every(Number.isFinite));
                assert.equal(a[2], 96);
                assert.equal(a[3], 96);
                assert.ok(a[0] >= 0 && a[0] <= 480 && a[1] >= 0 && a[1] <= 480);
                stamps.push(a);
            },
            createLinearGradient: () => ({ addColorStop() {} }),
        },
        {
            get: (obj, key) =>
                obj[key] ??
                ((...args) => assert.ok(args.every(Number.isFinite), key)),
        },
    );
    draw(pen);
    assert.equal(depth, 0);
    return stamps;
}
for (const mage of [false, true]) {
    test(
        (mage ? '法师' : '剑士') +
            ' 立体服装逐帧混搭，与队友共享同一张图和绘制顺序',
        () => {
            const poses = Array.from({ length: 11 }, (_, i) =>
                anchors(mage, i),
            );
            for (let leg = 0; leg < 12; leg++)
                for (let arm = 0; arm < 7; arm++)
                    poses.push(runPart(mage, 0, arm, leg).anchors);
            for (let variant = 0; variant < 3; variant++) {
                const items = Array.from({ length: 8 }, (_, slot) => ({
                    id: slot + 1,
                    slot,
                    set: (slot + variant) % 3,
                    quality: slot % 6,
                    plus: 0,
                }));
                const inventory = { items, worn: items.map((i) => i.id) };
                const look = appearance(inventory);
                for (const pose of poses) {
                    const self = render((g) =>
                        drawWearPose(
                            g,
                            { isMage: mage, inventory },
                            0,
                            undefined,
                            pose,
                            sheet,
                        ),
                    );
                    assert.deepEqual(
                        self,
                        render((g) => drawPeerWear(g, look, pose, mage, sheet)),
                    );
                    assert.deepEqual(
                        self.map((a) => a[0] / 96),
                        [5, 5, 1, 0, 3, 4, 2],
                    );
                    assert.deepEqual(
                        self.map((a) => a[1] / 96),
                        [4, 4, 2, 2, 2, 3, 1].map(
                            (slot) => items[slot].set + (mage ? 3 : 0),
                        ),
                    );
                }
                for (const fallback of [
                    undefined,
                    { width: 512, height: 512 },
                    { width: 576, height: 2 },
                ]) {
                    assert.equal(
                        render((g) =>
                            drawPeerWear(g, look, poses[8], mage, fallback),
                        ).length,
                        0,
                    );
                }
            }
        },
    );
}
test('服装图缺失时基础图加载正常，必需人物图出错仍报告失败', async () => {
    const host = (bad) => ({
        createImage: () => ({
            set src(path) {
                if (path === 'assets/' + bad + '.webp') this.onerror();
                else this.onload();
            },
        }),
    });
    const images = await loadImages(host('cloth_fit'));
    assert.ok(images.hero_moves && !images.cloth_fit);
    await assert.rejects(loadImages(host('hero_moves')), /hero_moves/);
});
