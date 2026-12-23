import { createParty, addMember, tickParty } from '../shared/party.ts';
import { visibleDrops } from '../shared/drops.ts';
import { distance } from '../shared/battle.ts';
import assert from 'node:assert/strict';
import { cost } from '../configs/growth.ts';
function simulate(size, spread, initial) {
    let seed = initial;
    const old = Math.random;
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    try {
        const p = createParty(initial);
        const team = Array.from({ length: size }, (_, i) =>
            addMember(p, i + 1, i % 2 ? '法师' : '剑士'),
        );
        const center = team.map((b, i) =>
            spread ? { x: 195 - 390 * i, y: 345 } : { x: 195, y: 345 },
        );
        if (spread) team.forEach((b, i) => (b.player = { ...center[i] }));
        const ms = 50,
            frames = 12000;
        let swings = 0,
            skills = 0;
        const actions = new WeakSet();
        let elapsed = 0,
            damage = 0,
            hits = 0,
            empty = 0,
            peak = 0,
            fallen = 0,
            fight = 0;
        const boss = [],
            durations = [],
            bytes = [];
        for (let i = 0; i < frames; i++) {
            const inputs = {};
            for (const [j, b] of team.entries()) {
                if (!b.hp && !b.downMs) {
                    b.revive();
                    fallen++;
                }
                while (b.points && b.hp) b.learn(b.offers[(b.level + j) % 2]);
                if (b.gear && !b.equipped) b.wear();
                if (b.level >= 15 && b.novice) b.promote(b.branches[j % 2]);
                if (b.energy === 100) b.awaken();
                const angle = (i * ms) / 780 + (2 * Math.PI * j) / size;
                const q = {
                    x: center[j].x + 100 * Math.cos(angle),
                    y: center[j].y + 100 * Math.sin(angle),
                };
                const t = team.find((a) => a.downMs > 0 && distance(a.player, b.player) < 240);
                const dest = t?.player ?? q;
                const help = !!t && distance(b.player, t.player) < 60;
                inputs[j + 1] = help
                    ? { x: 0, y: 0, rescue: true }
                    : { x: dest.x - b.player.x, y: dest.y - b.player.y };
            }
            const t = performance.now();
            const prev = team.map((b) => b.hp);
            tickParty(p, ms, inputs);
            for (const e of team[0].enemies) {
                const normal =
                    e.swing ?? (e.strike?.type === 'touch' && !e.basic ? e.strike : null);
                const special = e.warning ?? e.cast;
                if (normal && !actions.has(normal)) {
                    actions.add(normal);
                    swings++;
                }
                if (special && !actions.has(special)) {
                    actions.add(special);
                    skills++;
                }
            }
            elapsed += ms;
            for (const [i, b] of team.entries())
                if (b.hp < prev[i]) {
                    damage += prev[i] - b.hp;
                    hits++;
                }
            if (team[0].wave > 10) break;
            durations.push(performance.now() - t);
            const a = team[0];
            if (a.waves.phase === 'fight') {
                fight += ms;
                if (!a.enemies.length) empty += ms;
            }
            if (a.waves.phase === 'boss') {
                if (boss.at(-1)?.wave !== a.wave) boss.push({ wave: a.wave, ms: 0 });
                boss.at(-1).ms += ms;
            }
            peak = Math.max(peak, a.enemies.length);
            if (i % 200 === 0)
                bytes.push(
                    Buffer.byteLength(
                        JSON.stringify({
                            ...a,
                            drops: visibleDrops(a.drops, a.player),
                        }),
                    ),
                );
        }

        for (const b of team) {
            assert.ok(p.fronts[b.front]);
            assert.equal(p.fronts[b.front].wave, b.wave);
            assert.equal(p.fronts[b.front].enemies, b.enemies);
        }
        durations.sort((a, b) => a - b);
        const levels = team.map((b) => b.level);
        return {
            initial,
            size,
            spread,
            levels,
            swings,
            skills,
            elapsed,
            damage,
            hits,
            xpMin: Math.round(
                (team.reduce(
                    (s, b) =>
                        s +
                        b.xp +
                        Array.from({ length: b.level - 1 }, (_, i) => cost(i + 1)).reduce(
                            (x, y) => x + y,
                            0,
                        ),
                    0,
                ) *
                    60000) /
                    size /
                    elapsed,
            ),
            dropsMin: Math.round(
                (team.reduce((s, b) => s + b.drops.next - 1, 0) * 60000) / size / elapsed,
            ),
            fronts: Object.fromEntries(Object.entries(p.fronts).map(([k, f]) => [k, f.wave])),
            wave: team[0].wave,
            peak,
            fallen,
            emptyPct: Math.round((1000 * empty) / fight) / 10,
            bossSec: boss.map((b) => b.ms / 1000),
            simulationP95ms: +durations[Math.floor(durations.length * 0.95)].toFixed(3),
            maxSelfKiB: Math.round(Math.max(...bytes) / 1024),
        };
    } finally {
        Math.random = old;
    }
}
for (let size of [1, 4]) console.log(JSON.stringify(simulate(size, false, 2026)));
