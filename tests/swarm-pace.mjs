import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Battle, distance } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { SKILLS } from '../configs/skills.ts';

// before 保留为 V0.9.0-dev.9 的基线，重跑时只更新当前版本数据。
const tag = process.argv[2] ?? 'after';
assert.equal(tag, 'after');
const STEP = 50;
const SEEDS = [782, 29, 391, 2026];
const MODES = ['站桩', '绕圈', '避险'];
const JOBS = ['剑士', '法师'];
const rows = [];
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
        let near = 0,
            stacked = 0,
            deaths = 0,
            xp = 0,
            firstCombo,
            firstBasic;
        for (let ms = STEP; ms <= 600000; ms += STEP) {
            if (!b.hp) b.revive();
            b.step(STEP, steer(b, mode));
            if (!b.hp) {
                deaths++;
                continue;
            }
            // 对每只近场存活敌人，全场搜索邻居，避免 250 边界漏记。
            if (ms % 250 === 0) {
                for (const e of b.enemies) {
                    if (e.hp <= 0 || distance(e, b.player) > 250) continue;
                    near++;
                    if (
                        b.enemies.some(
                            (q) =>
                                q !== e &&
                                q.hp > 0 &&
                                (e.x - q.x) ** 2 + (e.y - q.y) ** 2 < 400,
                        )
                    )
                        stacked++;
                }
            }
            for (const f of b.effects)
                if (f.kind === 'pickup' && !f.time) xp += f.amount;
            // 先凑烈焰环与生命之泉，再优先普攻、闪电，其余按出现顺序。
            while (b.points) {
                const offers = b.offers;
                const picks = [0, 4, 2, 1].filter(
                    (i) => b.skills[i] < (i === 4 ? 1 : RULES.evolution),
                );
                const points = b.points;
                b.learn(picks.find((i) => offers.includes(i)) ?? offers[0]);
                assert.equal(b.points, points - 1);
                if (b.ranks[2] >= RULES.evolution) firstBasic ??= ms / 1000;
                if (
                    firstCombo === undefined &&
                    SKILLS.automatic.some((i) => b.evolved(i))
                )
                    firstCombo = ms / 1000;
            }
            if (b.level >= RULES.promotionAt && b.novice)
                b.promote(b.branches[1]);
            if (mode !== '站桩' && b.energy === 100) b.awaken();
            if (b.gear && !b.equipped) b.wear();
        }
        assert.ok(near > 0);
        return [
            seed,
            job,
            mode,
            near,
            stacked,
            +((100 * stacked) / near).toFixed(3),
            firstCombo ?? '',
            firstBasic ?? '',
            deaths,
            b.level,
            b.kills,
            xp,
            b.inventory.gold,
            b.inventory.items.length,
        ];
    } finally {
        Math.random = random;
    }
}
for (const seed of SEEDS)
    for (const job of JOBS)
        for (const mode of MODES) rows.push(simulate(seed, job, mode));
const header =
    '随机种子,职业,模式,近场样本,重叠样本,重叠百分比,首次组合进化秒,首次普攻进化秒,倒地,等级,击杀,拾取经验,金币,持有装备';
writeFileSync(
    'docs/swarm_' + tag + '.csv',
    [header, ...rows.map((row) => row.join(','))].join('\n') + '\n',
);
for (const mode of [...MODES, '合计']) {
    const group = rows.filter((r) => r[2] === mode || mode === '合计');
    const sum = (i) => group.reduce((n, row) => n + Number(row[i]), 0);
    const mean = (i) => +(sum(i) / group.length).toFixed(2);
    console.log(mode, {
        runs: group.length,
        stacked: +((sum(4) * 100) / sum(3)).toFixed(3),
        combo: group.filter((r) => r[6] !== '').length,
        first: group.every((r) => r[6] !== '') ? mean(6) : null,
        deaths: sum(8),
        level: mean(9),
        kills: mean(10),
        xp: mean(11),
        gold: mean(12),
        gear: mean(13),
    });
}
