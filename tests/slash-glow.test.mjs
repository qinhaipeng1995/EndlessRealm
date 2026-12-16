import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSlash } from '../client/mini/slash.ts';
import { drawImpact } from '../client/mini/impact.ts';
import { swordSweep } from '../shared/skillValues.ts';

function recorder(gradients) {
    const arcs = [],
        numbers = [];
    let depth = 0,
        count = 0;
    function check(...args) {
        for (const n of args) assert.ok(Number.isFinite(n));
    }
    const ctx = {
        beginPath() {},
        closePath() {},
        fill() {},
        lineTo: check,
        moveTo: check,
        rotate: check,
        translate: check,
        quadraticCurveTo: check,
        fillRect: check,
        save() {
            depth++;
        },
        restore() {
            assert.ok(depth-- > 0);
        },
        strokeText() {},
        fillText(text, x, y) {
            assert.equal(depth, 0);
            numbers.push([text, x, y]);
        },
        arc(x, y, r, start, end) {
            check(x, y, r, start, end);
            assert.ok(r > 0);
            arcs.push([start, end]);
        },
        createRadialGradient: gradients
            ? (...args) => {
                  check(...args);
                  count++;
                  return {
                      addColorStop(offset) {
                          assert.ok(offset >= 0 && offset <= 1);
                      },
                  };
              }
            : undefined,
    };
    return {
        ctx,
        arcs,
        numbers,
        verify(n) {
            assert.equal(depth, 0);
            assert.equal(count, n);
        },
    };
}

test('剑光与命中数字兼容无渐变画布，预警和怪潮期间省去渐变', () => {
    for (const gradients of [true, false])
        for (const quiet of [true, false]) {
            for (const rank of [0, 5, 12])
                for (const time of [0, 80, 164, 165, 339, 340, 479, 480]) {
                    const { ctx, arcs, numbers, verify } = recorder(gradients);
                    const f = { angle: 0.82, time, rank, amount: 126 };
                    drawSlash(ctx, { ranks: [0, 0, 2] }, f, quiet);
                    if (time < 340)
                        assert.deepEqual(arcs[0], [
                            -swordSweep(rank),
                            swordSweep(rank),
                        ]);
                    else assert.equal(arcs.length, 0);
                    drawImpact(
                        ctx,
                        {
                            ...f,
                            kind: 'hit',
                            channel: 'physical',
                            matchup: 'weak',
                        },
                        quiet,
                    );
                    assert.deepEqual(
                        numbers,
                        time < 480 ? [['弱126', 0, -45 - time / 16]] : [],
                    );
                    verify(
                        gradients && !quiet
                            ? Number(time < 340) + Number(time < 165)
                            : 0,
                    );
                }
        }
});
