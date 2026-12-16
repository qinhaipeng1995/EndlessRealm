// 将 tests/pace.mjs 的逐场 JSON 转成可复核的对照表，原始日志由调用者另存。
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const scenarios = new Set();
const means = (rows, key) =>
    (rows.reduce((v, r) => v + r[key], 0) / rows.length).toFixed(2);
console.log(
    '版本,随机序列,职业,策略,三级秒,首件秒,首次精英预警秒,倒地,空场秒,最长空场秒,峰值,拾取经验,击杀,末级,结束首领战,不足四秒,首领在场合计秒,各战在场秒',
);
for (const path of process.argv.slice(2)) {
    const tag = path
        .split(/[\\/]/)
        .pop()
        .replace(/^\.test-pace14-/, '')
        .replace(/\.log$/, '');
    assert.match(tag, /^[a-zA-Z0-9_]+$/);
    const rows = readFileSync(path, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.startsWith('{'))
        .map(JSON.parse);
    assert.ok(rows.length);
    const ids = new Set();
    for (const { stats: s, minutes, bosses } of rows) {
        assert.equal(minutes.length, 10);
        const key = [s.seed, s.job, s.mode].join(',');
        assert.ok(!ids.has(key));
        ids.add(key);
        const completed = bosses.filter((v) => v.end !== undefined);
        const times = completed.map((v) => v.duration);
        const last = minutes.at(-1);
        console.log(
            [
                tag,
                key,
                s.lv3,
                s.sword,
                s.firstSpecial,
                s.deaths,
                s.idle,
                s.longest,
                s.peak,
                s.xp,
                last[3],
                last[2],
                times.length,
                times.filter((n) => n < 4).length,
                times.reduce((a, b) => a + b, 0).toFixed(2),
                times.join('|'),
            ].join(','),
        );
    }
    if (scenarios.size) assert.deepEqual(ids, scenarios);
    else for (const id of ids) scenarios.add(id);
    for (const mode of ['站桩', '走位', '远行']) {
        const runs = rows.filter((r) => r.stats.mode === mode);
        const stats = runs.map((r) => r.stats);
        const fights = runs.flatMap((r) =>
            r.bosses.filter((v) => v.end !== undefined),
        );
        console.error(
            tag,
            mode,
            '空场秒',
            means(stats, 'idle'),
            '倒地合计',
            stats.reduce((a, s) => a + s.deaths, 0),
            '击杀',
            means(
                runs.map((r) => r.minutes.at(-1)),
                3,
            ),
            '经验',
            means(stats, 'xp'),
            '不足四秒',
            fights.filter((f) => f.duration < 4).length + '/' + fights.length,
            '平均在场秒',
            means(fights, 'duration'),
        );
    }
}
