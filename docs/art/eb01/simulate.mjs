// EB01 只读数值实验。Node 24，根目录执行 node docs/art/eb01/simulate.mjs 66 29
// 每组参数用独立进程，仅读取归档。--sample 只打印种子 2026 的一组轨迹。
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

const half = Number(process.argv[2] ?? 38);
const tolerance = Number(process.argv[3] ?? 5);
const sample = process.argv.includes('--sample');
const bank = process.argv.includes('--bank');
const approach = Number(process.argv[4] && !process.argv[4].startsWith('--') ? process.argv[4] : 160);
assert(Number.isInteger(approach) && approach >= 160 && approach <= 320);
assert(Number.isInteger(half) && half >= 38 && half <= 96);
assert(Number.isInteger(tolerance) && tolerance >= 5 && tolerance <= 64);
const baseline = new URL('../../../build/integration_16_0/', import.meta.url);
const changes = new Map([
    [new URL('shared/navigation.ts', baseline).href, ['BRIDGE_HALF = 38;', 'BRIDGE_HALF = ' + half + ';']],
    [new URL('shared/waves.ts', baseline).href, ['e.y - e.via.y) < 5', 'e.y - e.via.y) < ' + tolerance]],
]);
const hook = registerHooks({
    load(url, context, next) {
        if (!changes.has(url)) return next(url, context);
        const [term, number] = changes.get(url);
        const source = readFileSync(new URL(url), 'utf8');
        assert.equal(source.split(term).length, 2, '归档版本不符，请复核数字位置');
        changes.delete(url);
        let trial = source.replace(term, number);
        if (url.endsWith('/navigation.ts')) {
            const old = 'Math.abs(x - from.x) < 160';
            assert.equal(source.split(old).length, 2);
            trial = trial.replace(old, 'Math.abs(x - from.x) < ' + approach);
        }
        return { shortCircuit: true, format: 'module-typescript', source: trial };
    },
});
const { createWorld } = await import(new URL('shared/world.ts', baseline));
const { createWaves, stepWaves } = await import(new URL('shared/waves.ts', baseline));
const nav = await import(new URL('shared/navigation.ts', baseline));
hook.deregister();
assert.equal(changes.size, 0);

const results = [];
function measure(seed, i, k, dir, mixed) {
    const world = createWorld(seed);
    const by = nav.bridgeY(i, k), bx = nav.riverX(seed, i, by), s = nav.bridgeSlope(i, k);
    const ry = by + 220, rx = nav.riverX(seed, i, ry);
    const player = nav.safePlayer(world, bank
        ? { x: rx + dir * 120, y: ry }
        : { x: bx + dir * 180, y: by + dir * s * 110 });
    const enemies = Array.from({ length: 12 }, (_, n) => ({
        id: n + 1,
        kind: mixed ? ['shell', 'jelly', 'sprinter', 'jelly'][n % 4] : 'jelly',
        elite: mixed && n === 4,
        hp: 10, max: 10, flash: 0, depth: 0, cooldown: 0,
        ...nav.safePoint(world, bank ? {
            x: rx - dir * (96 + Math.floor(n / 4) * 46),
            y: ry + ((n % 4) - 1.5) * 46,
        } : {
            x: bx - dir * (106 + Math.floor(n / 4) * 46),
            y: by - s * dir * 96 + ((n % 4) - 1.5) * 46,
        }),
    }));
    const a = { world, player, wave: 1, waves: { ...createWaves(), wave: 1, batch: 80 }, enemies };
    const passed = new Set(), shore = new Set(), frames = [];
    let end = 0, six = 0, count = 0, ashore = 0;
    for (let t = 0; t <= (sample ? 300 : 500); t++) {
        if (t) stepWaves(a, 50);
        assert.equal(enemies.length, 12);
        for (const e of enemies) {
            assert(nav.isWalkable(world, e));
            const channel = nav.riverX(seed, i, e.y);
            const across = (e.x - channel) * dir;
            if (across >= nav.CHANNEL) shore.add(e.id);
            if (bank ? across >= 58 : (e.x - bx) * dir >= 58 && (!Number.isFinite(channel) || across >= nav.CHANNEL))
                passed.add(e.id);
        }
        if (sample && t % 5 === 0)
            frames.push([passed.size, ...enemies.flatMap(e => [Math.round(e.x - bx), Math.round(e.y - by)])]);
        if (t === 120) six = passed.size;
        if (t === 0) assert.equal(passed.size, 0);
        if (t === 300) {
            count = passed.size;
            ashore = shore.size;
        }
        if (passed.size === 12 && !end) end = t * 50;
        if (t >= 300 && end) break;
    }
    if (process.argv.includes('--positions') && !end)
        console.log(seed, i, k, dir, mixed, enemies.filter(e => !passed.has(e.id)).map(e =>
            [e.id, Math.round(e.x - bx), Math.round(e.y - by), Math.round(e.via?.x - bx)]));
    if (sample) console.log(JSON.stringify(frames));
    results.push({seed, i, k, dir, mixed, six, count, ashore, after25: passed.size, shore25: shore.size, end});
}
if (sample) {
    measure(2026, 0, 0, 1, false);
} else {
    for (const seed of [0, 17, 51, 206, 2026, 4294967295])
        for (const [i, k] of [[0, 0], [0, 1], [-2, -4], [2, 4]])
            for (const dir of [-1, 1])
                for (const mixed of [false, true]) measure(seed, i, k, dir, mixed);
    console.log('半宽', half, '到达半径', tolerance, '寻桥距离', approach);
    for (const [key, rows] of [
        ['果冻', results.filter(r => !r.mixed)],
        ['混编', results.filter(r => r.mixed)],
        ['合计', results],
    ]) {
        const arrivals = rows.filter(r => r.end).map(r => r.end).sort((a,b) => a-b);
        console.log(key, {
            total: rows.length * 12,
            at6s: rows.reduce((n,r) => n + r.six, 0),
            at15s: rows.reduce((n,r) => n + r.count, 0),
            ashore15: rows.reduce((n,r) => n + r.ashore, 0),
            ashore25: rows.reduce((n,r) => n + r.shore25, 0),
            all15: arrivals.filter(t => t <= 15000).length, trials: rows.length,
            at25s: rows.reduce((n,r) => n + r.after25, 0),
            slowestFullMs: arrivals.at(-1),
        });
    }
    console.log(results.filter(r => !r.mixed && r.seed === 2026 && r.i === 0 && r.k === 0));
    if (process.argv.includes('--detail')) console.table(results.filter(r => !r.end));
}
