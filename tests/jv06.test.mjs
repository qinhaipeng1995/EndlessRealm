import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { createHash } from 'node:crypto';
import { WAVES } from '../configs/waves.ts';
import { ELITES } from '../configs/elites.ts';
import { bodyCell, leaderFrame } from '../client/leaderArt.ts';
import { drawEliteBadge } from '../client/eliteArt.ts';
import { bossPose } from '../client/mini/bossPhase.ts';
import { eliteWarning } from '../client/eliteStrike.ts';
import { warningRim, drawBossWarning } from '../client/boss.ts';

function canvas() {
    const calls = [];
    const g = new Proxy(
        { globalAlpha: 1, calls },
        {
            get: (o, n) =>
                o[n] ??
                ((...a) => {
                    assert.ok(
                        a.every((v) => typeof v !== 'number' || Number.isFinite(v)),
                        n,
                    );
                    calls.push([n, ...a]);
                    return { addColorStop() {} };
                }),
        },
    );
    return g;
}

for (const [i, kind] of WAVES.leaders.entries()) {
    test('JV06 ' + kind + ' 常态、蓄力、命中、狂暴，旧预警半血后保留锁定', () => {
        const e = { kind, boss: true, x: 23, y: 187, elite: true };
        const { radius, warning: total } = WAVES.attacks[kind];
        const state = { width: 960, height: 960 },
            body = { width: 324, height: 216 };
        const draw = (sheet, index, poses = state) => {
            const g = canvas(),
                before = structuredClone(e);
            assert.ok(leaderFrame(g, e, body, poses, 1, 111, 3, 0, false));
            const cell = sheet.width / 3;
            const call = g.calls.find((c) => c[0] === 'drawImage');
            assert.deepEqual(call.slice(1, 6), [
                sheet,
                (index % 3) * cell,
                Math.floor(index / 3) * cell,
                cell,
                cell,
            ]);
            assert.deepEqual(before, e);
            assert.equal(
                g.calls.filter((c) => c[0] === 'save').length,
                g.calls.filter((c) => c[0] === 'restore').length,
            );
        };
        draw(body, i);
        e.warning = { radius, total, left: total, x: 12, y: 27 };
        draw(state, i);
        e.enraged = true;
        draw(state, i);
        e.warning.powered = false;
        draw(state, i);
        e.warning.powered = true;
        draw(state, i + 6);
        draw(body, i, { width: 0 });
        e.warning.left = 140;
        assert.equal(bossPose(e), kind === 'king' ? 3 : i);
        delete e.warning;
        e.strike = { left: 195 };
        draw(state, i + 3);
        delete e.strike;
        draw(state, i + 6);
    });
}
test('JV06 词缀独立于种类，地域形态、远程和无起手的怪物保留原图', () => {
    for (const [kind, index] of [
        ['shell', 3],
        ['guard', 4],
        ['sprinter', 5],
        ['jelly', -1],
        ['ram', -1],
    ]) {
        for (const affix of ELITES.guide) {
            const base = { x: 0, y: 60, elite: true, kind, affix };
            assert.equal(bodyCell(base), -1);
            const e = { ...base, warning: { x: -104 } };
            assert.equal(bodyCell(e), index);
            assert.equal(bodyCell({ ...e, variant: 3 }), -1);
            assert.equal(bodyCell({ ...e, ranged: 'bean' }), -1);
            const g = canvas();
            drawEliteBadge(g, e, true, 20);
            assert.equal(g.calls.filter((c) => c[0] === 'arc').length, 1);
            assert.ok(
                g.calls.some((c) => c[0] === (affix === 'sweep' ? 'quadraticCurveTo' : 'lineTo')),
            );
        }
    }
});
test('JV06 五招锁定边界一致，雷环反向内弧，扇形朝向不变，冲锋只标终点', () => {
    for (const affix of ELITES.guide) {
        const { type, warning: total, radius } = ELITES.moves[affix];
        const w = { type, total, radius, x: 137, y: 250, left: 235, heading: 1.2 };
        if (affix === 'twin') w.extras = [{ x: 231, y: 250 }];
        const e = { affix, x: 32, y: 78, warning: w };
        const before = structuredClone(e),
            g = canvas();
        if (!eliteWarning(g, w)) {
            drawBossWarning(g, e);
            warningRim(g, e, { x: 125, y: 250 });
            const rims = g.calls.filter(
                (c) => c[0] === 'arc' && c[3] === radius && c[5] - c[4] === Math.PI * 2,
            );
            assert.deepEqual(
                rims.map((c) => c[1]),
                affix === 'twin' ? [137, 231, 137, 231] : [137, 137],
            );
        } else {
            const [, x, y, r, a, b] = g.calls.find((c) => c[0] === 'arc');
            assert.deepEqual([x, y, r], [137, 250, radius]);
            if (affix === 'ring')
                assert.ok(g.calls.some((c) => c[0] === 'arc' && c[3] === 70 && c[6] === true));
            else assert.deepEqual([a, b], [1.2 - Math.PI / 4, 1.2 + Math.PI / 4]);
        }
        assert.deepEqual(before, e);
    }
});
test('JV06 高清图集与分包清单相符，三种密度采用相同格序', () => {
    for (const name of ['bosses', 'boss_states']) {
        for (const [path, u] of [
            ['client/assets', 320],
            ['client/mini/assets', 160],
            ['build/subpackages/base', 108],
        ]) {
            const img = readFileSync(path + '/' + name + '.webp');
            assert.equal(img.toString('ascii', 12, 16), 'VP8X');
            assert.equal(img.readUIntLE(24, 3) + 1, 3 * u);
            assert.equal(img.readUIntLE(27, 3) + 1, (name === 'bosses' ? 2 : 3) * u);
            if (u !== 320) continue;
            const m = JSON.parse(readFileSync('build/subpackages/qiniu/manifest.json', 'utf8'))[
                name
            ];
            assert.equal(m.group, 'monsters');
            assert.equal(crc32(img), m.crc);
            assert.equal(img.length, m.bytes);
            assert.equal(
                createHash('sha256').update(img).digest('hex').slice(0, 16),
                m.path.split('_').pop().split('.')[0],
            );
            assert.ok(img.equals(readFileSync('build/subpackages/qiniu/' + m.path)));
        }
    }
});
