import assert from 'node:assert/strict';
import test from 'node:test';
import { drawEnemyStrike } from '../client/mini/enemyStrike.ts';

function render(strike, quiet = false, warning = undefined) {
    const enemy = Object.freeze({ x: 175, y: 344, strike, warning });
    const stack = [];
    const calls = [];
    const pen = new Proxy(
        {
            globalAlpha: 0.8,
            save() {
                stack.push(this.globalAlpha);
            },
            restore() {
                assert.ok(stack.length);
                this.globalAlpha = stack.pop();
            },
        },
        {
            get(obj, key) {
                if (key in obj) return obj[key];
                return (...args) => {
                    assert.ok(args.every(Number.isFinite));
                    assert.notEqual(key, 'fillText');
                    assert.ok(obj.globalAlpha >= 0 && obj.globalAlpha <= 0.8);
                    calls.push([key, ...args]);
                };
            },
        },
    );
    drawEnemyStrike(pen, enemy, quiet);
    assert.equal(stack.length, 0);
    assert.equal(pen.globalAlpha, 0.8);
    return calls;
}

test('六类攻击只绘制结算位置，密集模式减少笔画，不产生伤害数值', () => {
    for (const type of ['touch', 'dash', 'slam', 'shot', 'fault', 'star']) {
        for (const left of [240, 205, 120, 18, 1]) {
            const event = Object.freeze({ type, left, x: 200, y: 345 });
            const full = render(event);
            const quiet = render(event, true);
            assert.ok(full.length > quiet.length);
            assert.deepEqual(quiet[0], ['translate', 200, 345]);
            assert.ok(quiet.some(([method]) => method === 'stroke'));
        }
    }
});

test('多重落点互相独立，过期和下一次预警期间不绘制', () => {
    const extras = [
        { x: 78, y: -23 },
        { x: -17, y: 94 },
    ];
    const event = { x: 10, y: 12, left: 100, type: 'fault', extras };
    for (const quiet of [true, false]) {
        const points = render(event, quiet).filter(
            ([key]) => key === 'translate',
        );
        assert.deepEqual(
            points,
            [event, ...extras].map(({ x, y }) => ['translate', x, y]),
        );
        assert.deepEqual(render(undefined, quiet), []);
        assert.deepEqual(render(event, quiet, {}), []);
        for (const left of [0, -10, 260, NaN])
            assert.deepEqual(render({ ...event, left }, quiet), []);
    }
});
