import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawRoad } from '../client/mini/road.ts';
import { createWorld, regionAt } from '../shared/world.ts';
import { isMeadow } from '../shared/navigation.ts';

function sample(seed, x, y) {
    const world = createWorld(seed);
    const cells = [];
    let point;
    const sheet = { width: 960, height: 480 };
    const pen = {
        save() {},
        restore() {},
        scale() {},
        translate(x, y) {
            point = { x, y };
        },
        drawImage(tex, sx, sy, w, h) {
            const index = regionAt(world, point).index;
            assert.equal(tex === sheet, index !== 0);
            if (index) {
                assert.ok(
                    sx >= 0 && sy > 300 && sx + w <= 960 && sy + h <= 480,
                );
            }
            assert.ok(!isMeadow(point.x, point.y, 12));
            cells.push({ ...point, index });
        },
    };
    drawRoad(pen, { world, player: { x, y } }, { waymarks: sheet, flora: {} });
    assert.deepEqual(world, createWorld(seed));
    return cells;
}

test('生态路石在镜头跨列、负坐标和缓存淘汰时固定，换种子重新布局', () => {
    const snapshot = sample(39, -256, 350);
    assert.ok(snapshot.length > 10);
    const stable = (rows) => rows.filter((p) => Math.abs(p.x + 256) < 260);
    assert.deepEqual(stable(sample(39, -257, 350)), stable(snapshot));
    assert.notDeepEqual(sample(41, -256, 350), snapshot);
    const zones = new Set();
    for (let x = -7500; x < 7500; x += 260)
        for (const s of sample(39, x, -77)) zones.add(s.index);
    assert.equal(zones.size, 7);
    assert.deepEqual(sample(39, -256, 350), snapshot);
});
