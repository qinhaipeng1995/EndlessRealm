// ER16-A：模拟只写入独立目录。before 只能在旧快照内运行，避免拿新代码覆盖基线。
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Battle, distance } from '../shared/battle.ts';
import { spreadSwarm } from '../shared/swarm.ts';
import { RULES } from '../configs/battle.ts';

const TAG = process.argv[2] ?? 'after';
assert.match(TAG, /^(before|after|trial\d+)$/);
const OUT = 'build/dev16/ER16-A/metrics/';
if (TAG === 'before') assert.ok(import.meta.url.endsWith(OUT + 'tests/dev16-pace.mjs'));
mkdirSync(OUT, { recursive: true });
const STEP = 50;
const MODES = ['站桩', '绕圈', '避险', '逆转', '折返'];
const rows = [];

function steer(b, mode) {
    if (mode === '站桩') return { x: 0, y: 0 };
    const x = Math.cos(b.timer * 0.0016);
    const y = Math.sin(b.timer * 0.0016);
    if (mode === '逆转') return { x, y: -y };
    if (mode === '折返') return { x: b.timer % 3000 < 1500 ? 1 : -1, y: 0 };
    if (mode === '避险') {
        for (const { warning } of b.enemies) {
            if (!warning) continue;
            for (const q of [warning, ...(warning.extras ?? [])]) {
                if (distance(b.player, q) < warning.radius + 8)
                    return { x: b.player.x - q.x + x, y: b.player.y - q.y + y };
            }
        }
    }
    return { x, y };
}

function simulate(seed, job, mode) {
    const random = Math.random;
    let state = seed;
    Math.random = () =>
        (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    try {
        const b = new Battle(job, seed);
        b.started = true;
        let near = 0, stacked = 0, deaths = 0;
        for (let ms = STEP; ms <= 600000; ms += STEP) {
            if (!b.hp) b.revive();
            b.step(STEP, steer(b, mode));
            if (!b.hp) {
                deaths++;
                continue;
            }
            // 与 swarm-pace 相同，每 250ms 采样一次，邻居不受近场边界限制。
            if (ms % 250 === 0) {
                for (const e of b.enemies) {
                    if (e.hp <= 0 || distance(e, b.player) > 250) continue;
                    near++;
                    if (b.enemies.some((q) => q !== e && q.hp > 0 &&
                        (e.x - q.x) ** 2 + (e.y - q.y) ** 2 < 400)) stacked++;
                }
            }
            while (b.points) {
                const offers = b.offers;
                const picks = [0, 4, 2, 1].filter(
                    (i) => b.skills[i] < (i === 4 ? 1 : RULES.evolution),
                );
                const points = b.points;
                b.learn(picks.find((i) => offers.includes(i)) ?? offers[0]);
                assert.equal(b.points, points - 1);
            }
            if (b.level >= RULES.promotionAt && b.novice) b.promote(b.branches[1]);
            if (mode !== '站桩' && b.energy === 100) b.awaken();
            if (b.gear && !b.equipped) b.wear();
        }
        assert.ok(near > 0);
        rows.push({ seed, job, mode, near, stacked, deaths, level: b.level, kills: b.kills });
    } finally {
        Math.random = random;
    }
}

function summarize(modes) {
    const group = rows.filter((r) => modes.includes(r.mode));
    const sum = (key) => group.reduce((n, row) => n + row[key], 0);
    return {
        runs: group.length, near: sum('near'), stacked: sum('stacked'),
        percent: 100 * sum('stacked') / sum('near'),
        deaths: sum('deaths'), kills: sum('kills'),
    };
}

// 独立开阔地夹具。以每秒 70 单位追逐绕圈的目标，逐帧监测同一对怪。
// 不生成地形、预警、攻击与死亡事件，避免把消失或换波当作分离。
function openField(count) {
    const enemies = Array.from({ length: count }, (_, i) => ({
        id: i + 1, hp: 1, kind: 'jelly',
        x: Math.cos(i * 2.4) * 28 * Math.sqrt(i),
        y: Math.sin(i * 2.4) * 28 * Math.sqrt(i),
    }));
    const inspect = count === 40;
    const run = new Uint32Array(count * count);
    let longestMs = 0;
    const timings = [];
    for (let tick = 0; tick < 600; tick++) {
        const x = 65 * Math.cos(tick * 0.08);
        const y = 65 * Math.sin(tick * 0.08);
        for (const e of enemies) {
            const d = Math.hypot(x - e.x, y - e.y);
            if (d <= 26) continue;
            const scale = Math.min(d - 26, 70 * STEP / 1000) / d;
            e.x += (x - e.x) * scale;
            e.y += (y - e.y) * scale;
        }
        const t = performance.now();
        spreadSwarm(enemies, STEP);
        if (tick >= 100) timings.push(performance.now() - t);
        if (!inspect) continue;
        for (let i = 0; i < count; i++) {
            for (let j = i + 1; j < count; j++) {
                const k = i * count + j;
                run[k] = distance(enemies[i], enemies[j]) < 20 ? run[k] + STEP : 0;
                longestMs = Math.max(longestMs, run[k]);
            }
        }
    }
    assert.ok(enemies.every((e, i) => e.id === i + 1 && Number.isFinite(e.x + e.y)));
    timings.sort((a, b) => a - b);
    return { count, longestMs: inspect ? longestMs : null,
        medianMs: timings[249], p95Ms: timings[474] };
}

const field = [40, 200, 500].map(openField);
console.table(field);
for (const seed of [782, 29, 391, 2026])
    for (const job of ['剑士', '法师'])
        for (const mode of MODES) simulate(seed, job, mode);

const summary = Object.fromEntries(MODES.map((mode) => [mode, summarize([mode])]));
summary.常规 = summarize(MODES.slice(0, 3));
summary.全部 = summarize(MODES);
console.table(summary);
writeFileSync(OUT + TAG + '.json', JSON.stringify({ field, summary, rows }, null, 4) + '\n',
    { flag: TAG === 'before' ? 'wx' : 'w' });
if (TAG === 'after') {
    assert.ok(summary.常规.percent < 0.2, '常规走位重叠率未达标');
    assert.ok(field[0].longestMs <= 500, '开阔地持续重叠超时');
}
