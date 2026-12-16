import { writeFileSync } from 'node:fs';
const data = [];
for (const version of ['trial', 'direction']) {
    const { simulate } = await import(
        '../build/combat_impact/' + version + '/tests/pace.mjs'
    );
    for (const travel of [false, true])
        for (const job of ['剑士', '法师']) {
            const row = {
                version,
                travel,
                job,
                kills: 0,
                deaths: 0,
                hits: 0,
                casts: 0,
                late: 0,
                maxWave: 0,
            };
            for (const seed of [782, 2026, 391]) {
                const { minutes, stats } = simulate(
                    true,
                    seed,
                    job,
                    travel,
                    (b, t) => {
                        row.maxWave = Math.max(row.maxWave, b.wave);
                        for (const f of b.effects)
                            if (!f.time) {
                                if (f.kind === 'hurt') row.hits++;
                                if (f.kind === 'star' || f.kind === 'arc')
                                    row.casts++;
                            }
                    },
                );
                row.kills += minutes.at(-1)[3];
                row.late += minutes.at(-1)[3] - minutes[4][3];
                row.deaths += stats.deaths;
            }
            data.push(row);
            console.log(JSON.stringify(row));
        }
}
writeFileSync(
    'build/combat_impact/direction/pace.json',
    JSON.stringify(data, null, 4),
);
