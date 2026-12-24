import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { castLayer, openingArray, starBeasts } from '../client/astral.ts';
import { drawAwakening, peerCrest, peerOpening } from '../client/awakening.ts';
import { drawStarPets } from '../client/mini/starArt.ts';
import { warningEdge } from '../client/eliteStrike.ts';
import { Hd } from '../client/mini/hd.ts';

const sheet = { width: 512, height: 256 };
const noop = () => {};
function pen() {
    const sprites = [],
        coords = [],
        arcs = [];
    const g = new Proxy(
        {
            sprites,
            coords,
            arcs,
            globalAlpha: 1,
            drawImage(img, ...rect) {
                assert.equal(img, sheet);
                assert.ok(rect.every(Number.isFinite));
                sprites.push(rect);
            },
            translate(x, y) {
                coords.push([x, y]);
            },
            arc(...args) {
                arcs.push(args);
            },
            createRadialGradient() {
                return { addColorStop: noop };
            },
        },
        { get: (o, k) => o[k] ?? noop },
    );
    return g;
}
function fighter(job, ms = 0) {
    const b = new Battle();
    Object.assign(b, {
        job,
        level: 30,
        started: true,
        awakened: RULES.rageTime - ms,
        timer: 1309 + ms,
    });
    return b;
}
function sample(b, quiet = false) {
    const g = pen();
    drawAwakening(g, b, 0, quiet, sheet);
    if (!quiet) castLayer(g, b, sheet, true);
    if (b.pets) starBeasts(g, b, sheet, quiet);
    return g;
}
function count(g, x, y) {
    return g.sprites.filter((s) => s[0] === x && s[1] === y).length;
}
for (const [job, x, y, table] of [
    [
        '血怒战士',
        374,
        0,
        [
            [160, 0],
            [161, 6],
            [208, 12],
            [255, 18],
            [570, 18],
            [1124, 0],
        ],
    ],
    [
        '御剑使',
        0,
        160,
        [
            [0, 0],
            [31, 1],
            [33, 2],
            [225, 8],
            [442, 8],
            [930, 8],
            [1040, 7],
            [1264, 0],
        ],
    ],
    [
        '元素术士',
        40,
        160,
        [
            [125, 1],
            [127, 2],
            [460, 4],
            [630, 5],
            [680, 6],
            [730, 5],
            [1360, 0],
        ],
    ],
]) {
    test('JV08 ' + job + ' 逐批起止、前后景互斥、暂停及重连按剩余时间恢复', () => {
        for (const [ms, n] of table) {
            const b = fighter(job, ms),
                snapshot = JSON.stringify(b),
                g = sample(b);
            assert.equal(count(g, x, y), n, job + ' ' + ms);
            assert.deepEqual(g.sprites, sample(b).sprites);
            assert.deepEqual(g.sprites, sample(fighter(job, ms)).sprites);
            assert.equal(JSON.stringify(b), snapshot);
            assert.equal(sample(b, true).sprites.length, 0);
            b.hp = 0;
            assert.equal(sample(b).sprites.length, 0);
        }
        assert.equal(sample(fighter(job, 6500)).sprites.length, 0);
    });
}
test('JV08 三剑仅在立体八剑起手期间让位', () => {
    assert.ok(openingArray(fighter('御剑使', 0)));
    assert.ok(openingArray(fighter('御剑使', 1263)));
    assert.ok(!openingArray(fighter('御剑使', 1264)));
    assert.ok(!openingArray(fighter('元素术士', 10)));
});
test('JV08 星兽同轨同数，进化和觉醒独立，预警保留缩小主体，死亡无残留', () => {
    for (const rank of [4, 5])
        for (const [ms, n] of [
            [30, 3],
            [681, 3],
            [6499, 3],
            [6500, 1],
        ]) {
            const b = fighter('星界召唤师', ms);
            b.ranks[2] = rank;
            const p = pen(),
                q = pen(),
                low = pen();
            starBeasts(p, b, sheet, false);
            starBeasts(q, b, sheet, true);
            drawStarPets(low, b, true);
            assert.deepEqual(
                p.coords,
                Array.from({ length: n }, (_, i) => {
                    const { x, y } = b.petAt(i);
                    return [x, y];
                }),
            );
            assert.deepEqual(q.coords, p.coords);
            assert.deepEqual(low.coords, p.coords);
            assert.equal(count(p, rank === 5 ? 156 : 0, 0), n);
            assert.equal(q.sprites.length, n);
            assert.equal(q.sprites[0][6], (rank === 5 ? 46 : 31) * 0.72);
            assert.equal(sample(b, true).sprites.length, n);
            b.hp = 0;
            assert.equal(sample(b).sprites.length, 0);
        }
});
test('JV08 星光每 110ms 启动一组，每兽八点，附着在实时位置', () => {
    for (const [ms, n] of [
        [0, 0],
        [1, 8],
        [111, 16],
        [221, 24],
        [1050, 16],
        [1160, 8],
        [1270, 0],
    ]) {
        const g = pen();
        starBeasts(g, fighter('星界召唤师', ms), sheet, false);
        assert.equal(count(g, 381, 176), n / 2);
    }
});
test('JV08 队友不绘本人演出。预警保留计时弧，结束、缺字段或死亡均清除', () => {
    for (const job of ['血怒战士', '御剑使', '元素术士', '星界召唤师']) {
        const b = fighter(job, 230);
        const g = pen();
        peerCrest(g, b, 0, 0, true);
        assert.equal(g.sprites.length, 0);
        assert.ok(g.arcs.some((a) => a[2] === 11));
        assert.equal(peerOpening(b, true), 0);
        for (const actor of [
            { job, hp: 1 },
            { job, hp: 1, awakened: 0 },
            { job, hp: 0, awakened: 5100 },
        ]) {
            const p = pen();
            peerCrest(p, actor, 0, 0, false);
            assert.equal(p.arcs.length, 0);
        }
    }
});
for (const platform of ['wx', 'tt']) {
    test('JV08 ' + platform + ' 高清按本人职业请求，过期回调、切场和内存告警不残留', async () => {
        const f = JSON.parse(readFileSync('build/subpackages/qiniu/manifest.json')).astral;
        assert.match(f.path, /^astral_[a-f0-9]{16}\.webp$/);
        assert.deepEqual([f.w, f.h, f.group], [512, 256, 'heroes']);
        const images = {},
            requests = [],
            pending = [];
        let memory;
        const hd = new Hd(
            {
                getStorageSync: () => '',
                getSystemInfoSync: () => ({ pixelRatio: 2 }),
                getNetworkType: (o) => o.success({ networkType: 'wifi' }),
                loadSubpackage: (o) => o.success(),
                onMemoryWarning: (fn) => (memory = fn),
                createImage: () => ({
                    set src(url) {
                        requests.push(url);
                        this.width = 512;
                        this.height = 256;
                        pending.push(this.onload);
                    },
                }),
            },
            { base: '', files: { astral: f } },
            platform,
            noop,
            noop,
        );
        hd.attach(images);
        const field = async (job) => {
            hd.update('field', true, undefined, [{ job: '星界召唤师' }], [], job);
            await tick();
        };
        await field('法师');
        assert.equal(requests.length, 0);
        await field('星界召唤师');
        assert.deepEqual(requests, ['packs/heroes/assets/' + f.path]);
        hd.update('bag', true);
        pending.shift()();
        await tick();
        assert.ok(!images.astral);
        await field('元素术士');
        pending.shift()();
        await tick();
        assert.ok(images.astral);
        memory();
        await field('元素术士');
        assert.ok(!images.astral);
        assert.equal(requests.length, 2);
    });
}

test('JV08 震地剩 350ms 在角色和星兽上层保留白弧，安全位不重画', () => {
    const b = fighter('星界召唤师', 560),
        g = pen(),
        e = b.enemies[0];
    e.warning = { ...b.player, type: 'slam', radius: 72, total: 1250, left: 350 };
    warningEdge(g, e, b.player);
    assert.equal(g.arcs.length, 1);
    assert.equal(g.arcs[0][2], 72);
    assert.equal(g.strokeStyle, '#fff');
    assert.ok(Math.abs(g.arcs[0][4] - g.arcs[0][3] - Math.PI * 2 * 0.72) < 1e-8);
    warningEdge(g, e, { x: b.player.x + 73, y: b.player.y });
    assert.equal(g.arcs.length, 1);
});
