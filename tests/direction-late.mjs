import { writeFileSync } from 'node:fs';
const results = [];
for (const version of ['trial', 'direction']) {
    const { Battle } = await import(
        '../build/combat_impact/' + version + '/shared/battle.ts'
    );
    const { stepWaves } = await import(
        '../build/combat_impact/' + version + '/shared/waves.ts'
    );
    for (const job of ['剑士', '法师'])
        for (const mode of ['站桩', '绕圈']) {
            const result = { version, job, mode, hits: 0, kills: 0, down: 0 };
            for (const seed of [782, 2026, 391, 29]) {
                let state = seed;
                Math.random = () =>
                    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) /
                    4294967296;
                const b = new Battle(job, seed);
                b.started = true;
                b.enemies = [];
                b.wave = 21;
                stepWaves(b, 0);
                b.level = 32;
                b.ranks = [5, 5, 7];
                b.extras = [3, 3, 3, 1, 2];
                b.frost = 2;
                b.promote(job === '剑士' ? '御剑使' : '星界召唤师');
                b.hp = b.maxHealth;
                b.shield = 2000;
                for (let i = 0; i < 600; i++) {
                    b.step(
                        50,
                        mode === '站桩'
                            ? { x: 0, y: 0 }
                            : { x: Math.cos(i * 0.08), y: Math.sin(i * 0.08) },
                    );
                    if (b.effects.some((f) => f.kind === 'hurt' && !f.time))
                        result.hits++;
                    if (!b.hp) {
                        result.down++;
                        break;
                    }
                }
                result.kills += b.kills;
            }
            results.push(result);
            console.log(result);
        }
}
writeFileSync(
    'build/combat_impact/direction/late.json',
    JSON.stringify(results, null, 4),
);
