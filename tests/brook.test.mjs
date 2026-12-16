import test from 'node:test';
import assert from 'node:assert/strict';
import { drawBrook } from '../client/mini/brook.ts';
import { bridgeY, bridgeSlope, riverX } from '../shared/navigation.ts';

const seed = 357;
function trace(x, y, shear = true) {
    const strips = [],
        bridges = [],
        pools = [];
    let depth = 0,
        state;
    const g = {
        save() {
            depth++;
            state = {};
        },
        restore() {
            depth--;
        },
        transform: shear
            ? (a, b, c, d, x, y) => {
                  state = { x, y, slope: c };
              }
            : undefined,
        translate(x, y) {
            if (!('x' in state)) state = { x, y, slope: 0 };
        },
        rotate(angle) {
            state.angle = angle;
        },
        scale() {},
        beginPath() {},
        arc() {},
        clip() {},
        fillRect() {},
        createRadialGradient() {
            return { addColorStop() {} };
        },
        drawImage(image, ...args) {
            if (image === 'bridge') bridges.push(state);
            else if (image === 'headwater') {
                assert.equal(args[1], state.y === -290 ? 0 : 128);
                pools.push(state);
            }
            else {
                const [, sy, , sh, , , , dh] = args;
                assert.ok(sy >= 0 && sh > 0 && sy + sh <= 288);
                assert.ok(dh >= sh / 2);
                strips.push({ ...state, sy, h: sh / 2 });
            }
        },
    };
    const player = { x, y };
    drawBrook(
        g,
        { player, world: { seed } },
        { brook: 'brook', headwater: 'headwater', bridge: 'bridge' },
    );
    assert.deepEqual(player, { x, y });
    assert.equal(depth, 0);
    return { strips, bridges, pools };
}

test('晨曦谷干地两端各有水源，斜河对齐桥面与碰撞折点', () => {
    const { strips, bridges, pools } = trace(300, 0);
    assert.deepEqual(
        pools.map((p) => p.y),
        [-290, -47],
    );
    for (const { x, y, slope, h } of strips) {
        assert.ok(y + h <= -290 || y >= -47);
        assert.equal(x, riverX(seed, 0, y));
        assert.ok(Math.abs(x + slope * h - riverX(seed, 0, y + h)) < 1e-7);
    }
    assert.equal(bridges.length, 2);
    assert.equal(bridges[1].angle, Math.atan(bridgeSlope(0, 0)));
    assert.equal(bridges[1].x, riverX(seed, 0, bridgeY(0, 0)));
});

test('负坐标长屏覆盖和分片稳定，每条河身最多 51 次绘制，无剪切接口也可显示', () => {
    const y = -2599;
    const x = riverX(seed, -1, y);
    for (const shear of [true, false]) {
        const { strips } = trace(x, y, shear);
        if (shear) assert.ok(strips.length <= 51);
        assert.ok(strips[0].y <= y - 560);
        assert.ok(strips.at(-1).y + strips.at(-1).h >= y + 560);
        for (let i = 1; i < strips.length; i++)
            assert.equal(strips[i - 1].y + strips[i - 1].h, strips[i].y);
        const visible = (s) => Math.abs(s.y - y) < 560;
        assert.deepEqual(
            trace(x, y + 0.2, shear).strips.filter(visible),
            strips.filter(visible),
        );
    }
    assert.equal(trace(-1300, y).strips.length, 0);
});
