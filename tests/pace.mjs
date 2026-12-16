import { Battle, distance } from '../shared/battle.ts';
import { nearbyDrops } from '../shared/drops.ts';
import { WAVES } from '../configs/waves.ts';
import { damageToEnemy } from '../shared/waves.ts';
import { GEAR } from '../configs/equipment.ts';
import { pathToFileURL } from 'node:url';

const step = 50,
    seconds = 600;
const round = (n) => Math.round(n * 100) / 100;
function movement(b, active, travel) {
    if (!active) return { x: 0, y: 0 };
    // 小幅绕圈，优先离开危险区，随后靠近尚未被吸附的经验与装备。
    const t = b.timer / 1000;
    const x = Math.cos(t * 1.6),
        y = Math.sin(t * 1.6);
    const p = b.player;
    const dodge = b.enemies.find(
        (e) => e.warning && distance(e.warning, p) < e.warning.radius + 8,
    );
    if (dodge)
        return { x: p.x - dodge.warning.x + x, y: p.y - dodge.warning.y + y };
    if (travel && t > 60 && t % 5 < 3.5) return { x: Math.sin(t * 2), y: -1 };
    if (t % 4 < 1.4) {
        const candidates = nearbyDrops(b.drops, p, 255).filter(
            (d) =>
                distance(p, d) >
                (d.piece ? GEAR.ground.gearRadius : GEAR.ground.orbRadius),
        );
        candidates.sort((a, b) => distance(p, a) - distance(p, b));
        if (candidates.length)
            return { x: candidates[0].x - p.x, y: candidates[0].y - p.y };
    }
    return { x, y };
}
export function simulate(active, seed, job, travel = false, observe) {
    const initialSeed = seed;
    const random = Math.random;
    Math.random = () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    try {
        const b = new Battle(job);
        b.started = true;
        const stats = {
            seed: initialSeed,
            job,
            mode: travel ? '远行' : active ? '走位' : '站桩',
            lv2: null,
            lv3: null,
            sword: null,
            firstHit: null,
            specials: { quake: 0, twin: 0, rush: 0 },
            firstSpecial: null,
            deaths: 0,
            firstDeath: null,
            peak: 0,
            idleByWave: [0, 0, 0, 0],
            idle: 0,
            longest: 0,
            xp: 0,
        };
        let idle = 0;
        const byArea = new Map();
        const bosses = [],
            minutes = [];
        for (let i = 1; i <= (seconds * 1000) / step; i++) {
            const t = (i * step) / 1000;
            if (!b.hp) b.revive();
            const priorKills = b.kills;
            b.step(step, movement(b, active, travel));
            if (b.effects.some((f) => f.kind === 'hurt')) stats.firstHit ??= t;
            for (const e of b.enemies)
                if (
                    e.affix &&
                    e.warning &&
                    e.warning.left === e.warning.total
                ) {
                    stats.specials[e.affix]++;
                    stats.firstSpecial ??= t;
                }
            if (!b.hp) {
                stats.deaths++;
                stats.firstDeath ??= t;
            }
            while (b.points)
                b.learn(b.offers[b.level % 5 === 0 ? 2 : b.level % 2]);
            if (b.level >= 15 && b.novice) b.promote(b.branches[1]);
            if (active && b.energy === 100) b.awaken();
            if (b.level >= 2) stats.lv2 ??= t;
            if (b.level >= 3) stats.lv3 ??= t;
            if (b.gear && !b.equipped) {
                b.wear();
                stats.sword ??= t;
            }
            observe?.(b, t);
            const id = b.front + '/' + b.wave;
            if (b.enemies.some((e) => e.boss)) {
                if (!byArea.has(id)) {
                    const entry = {
                        front: b.front,
                        wave: b.wave,
                        start: t,
                        duration: 0,
                    };
                    bosses.push(entry);
                    byArea.set(id, entry);
                }
                const fight = byArea.get(id);
                fight.duration = round(fight.duration + step / 1000);
            } else if (byArea.has(id) && !byArea.get(id).end)
                byArea.get(id).end = t;
            stats.peak = Math.max(stats.peak, b.enemies.length);
            if (
                b.kills === priorKills &&
                !b.enemies.length &&
                b.waves.phase === 'fight'
            ) {
                stats.idleByWave[
                    b.wave === 1 ? 0 : b.wave <= 4 ? 1 : b.wave <= 12 ? 2 : 3
                ] += step;
                stats.idle += step;
                idle += step;
                stats.longest = Math.max(stats.longest, idle);
            } else idle = 0;
            for (const f of b.effects)
                if (f.kind === 'pickup' && f.time === 0) stats.xp += f.amount;
            if (t % 60 === 0)
                minutes.push([
                    t / 60,
                    b.wave,
                    b.level,
                    b.kills,
                    stats.xp,
                    b.inventory.items.length,
                    stats.deaths,
                ]);
        }
        stats.idleByWave = stats.idleByWave.map((ms) => ms / 1000);
        stats.idle /= 1000;
        stats.longest /= 1000;
        stats.regions = Object.keys(b.resting).length + 1;
        stats.saveKiB = Math.ceil(Buffer.byteLength(JSON.stringify(b)) / 1024);
        return { stats, minutes, bosses };
    } finally {
        Math.random = random;
    }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
for (const k of Object.keys(WAVES.monsters))
    console.log(
        k,
        damageToEnemy({ kind: k }, 100),
        damageToEnemy({ kind: k }, 100, 'elemental'),
    );
console.log('分钟、波、等级、击杀、经验、入包件数、倒地');
for (const seed of process.argv.length > 2
    ? process.argv.slice(2).map(Number)
    : [782])
    for (const job of ['剑士', '法师'])
        for (const [active, travel] of [
            [false, false],
            [true, false],
            [true, true],
        ])
            console.log(JSON.stringify(simulate(active, seed, job, travel)));
}
