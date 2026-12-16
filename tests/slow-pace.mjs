import { simulate } from './pace.mjs';
import { simulate as original } from '../../../tests/pace.mjs';
for (const seed of [782, 99, 23])
    for (const job of ['剑士', '法师'])
        for (const travel of [false, true]) {
            const {
                stats: s,
                minutes: m,
                bosses: b,
            } = (process.argv[3] === 'old' ? original : simulate)(
                true,
                seed,
                job,
                travel,
            );
            console.log(
                JSON.stringify([
                    seed,
                    job,
                    s.mode,
                    s.lv3,
                    s.sword,
                    s.lv5,
                    s.lv10,
                    s.lv15,
                    s.lv30,
                    s.combo,
                    s.deaths,
                    s.idle,
                    b[0]?.start,
                    b[0]?.duration,
                    ...m.filter((a) => [10, 30, 60, 90, 120].includes(a[0])),
                ]),
            );
        }
