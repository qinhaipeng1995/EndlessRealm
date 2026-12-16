import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Battle, distance } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { WAVES } from '../configs/waves.ts';

const tag = process.argv[2] ?? 'after';
assert.ok(['before', 'after'].includes(tag));
const STEP = 50;
const MODES = ['站桩', '绕圈', '避险'];
const rows = [];

// 保持与 swarm-pace 一致的走位及选技顺序。
function steer(b, mode) {
    if (mode === '站桩') return { x: 0, y: 0 };
    const x = Math.cos(b.timer * 0.0016);
    const y = Math.sin(b.timer * 0.0016);
    if (mode === '避险') {
        const p = b.player;
        for (const { warning } of b.enemies) {
            if (!warning) continue;
            for (const q of [warning, ...(warning.extras ?? [])]) {
                if (distance(p, q) < warning.radius + 8)
                    return { x: p.x - q.x + x, y: p.y - q.y + y };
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
        const encounters = new Map();
        const strikes = new WeakSet();
        const take = b.takeHit.bind(b);
        // 观察点在首领落招之后、玩家反击之前，包含同一步被击杀的首领。
        b.takeHit = (amount) => {
            take(amount);
            if (b.waves.phase !== 'boss') return;
            const e = b.enemies.find((enemy) => enemy.boss);
            assert.ok(e && e.hp > 0);
            const key = [b.front, b.wave, e.id].join('/');
            if (!encounters.has(key)) {
                encounters.set(key, {
                    e,
                    wave: b.wave,
                    front: b.front,
                    level: b.level,
                    start: b.timer,
                    live: 0,
                    strikes: 0,
                    low: 0,
                    rage: 0,
                    deaths: 0,
                });
            }
            const fight = encounters.get(key);
            assert.equal(fight.e, e);
            fight.live += STEP;
            if (b.hp <= 0) fight.deaths++;
            if (e.strike && !strikes.has(e.strike)) {
                strikes.add(e.strike);
                fight.strikes++;
                if (e.hp * 2 <= e.max) fight.low++;
                // 统计真正使用强化判定的攻击，排除蓄力中途刚过半血的普通招式。
                if (e.strike.powered ?? e.enraged) fight.rage++;
            }
        };
        for (let ms = STEP; ms <= 600000; ms += STEP) {
            if (!b.hp) b.revive();
            b.step(STEP, steer(b, mode));
            if (!b.hp) continue;
            while (b.points) {
                const offers = b.offers;
                const picks = [0, 4, 2, 1].filter(
                    (i) => b.skills[i] < (i === 4 ? 1 : RULES.evolution),
                );
                const points = b.points;
                b.learn(picks.find((i) => offers.includes(i)) ?? offers[0]);
                assert.equal(b.points, points - 1);
            }
            if (b.level >= RULES.promotionAt && b.novice)
                b.promote(b.branches[1]);
            if (mode !== '站桩' && b.energy === 100) b.awaken();
            if (b.gear && !b.equipped) b.wear();
        }
        for (const f of encounters.values()) {
            const e = f.e;
            assert.ok(f.strikes <= (e.casts ?? 0));
            rows.push([
                seed,
                job,
                mode,
                f.front.replace(',', '/'),
                f.wave,
                e.id,
                WAVES.monsters[e.kind].name,
                f.start / 1000,
                f.level,
                f.live / 1000,
                e.casts ?? 0,
                f.strikes,
                f.low,
                f.rage,
                f.deaths,
                Number(e.hp <= 0),
                Math.max(0, e.hp),
                e.max,
            ]);
        }
    } finally {
        Math.random = random;
    }
}
for (const seed of [782, 29, 391, 2026])
    for (const job of ['剑士', '法师'])
        for (const mode of MODES) simulate(seed, job, mode);
assert.ok(rows.length);
const header =
    '种子,职业,策略,战区,波次,编号,首领,开战秒,开战等级,在场秒,蓄力次数,落招次数,半血及以下落招,狂暴落招,战中倒地,击杀,剩余生命,最大生命';
writeFileSync(
    'docs/boss_' + tag + '.csv',
    [header, ...rows.map((r) => r.join(','))].join('\n') + '\n',
    { flag: tag === 'before' ? 'wx' : 'w' },
);
for (const wave of new Set(rows.map((r) => r[4]))) {
    for (const mode of [...MODES, '全部']) {
        const group = rows.filter(
            (r) => r[4] === wave && (mode === '全部' || r[2] === mode),
        );
        if (!group.length) continue;
        const sum = (i) => group.reduce((total, row) => total + row[i], 0);
        const count = (i) => group.filter((r) => r[i] > 0).length;
        console.log(
            wave,
            mode,
            '场',
            group.length,
            '击杀',
            sum(15),
            '平均在场秒',
            (sum(9) / group.length).toFixed(2),
            '平均落招',
            (sum(11) / group.length).toFixed(2),
            '零落招',
            group.length - count(11),
            '半血出招场',
            count(12),
            '狂暴出招场',
            count(13),
            '倒地',
            sum(14),
        );
    }
}
