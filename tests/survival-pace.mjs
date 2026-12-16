import { simulate } from './pace.mjs';
import { protectionOption, protectionHint } from '../shared/survival.ts';
import { applyGear } from '../client/mini/gearCommand.ts';
import assert from 'node:assert/strict';

const seeds = [782, 17, 42, 91, 191, 291, 391, 491];
console.log(
    '策略,随机序列,职业,倒地,首次倒地秒,击杀,等级,换装,有改善装备时倒地,致命类型,致命敌人,倒地时间',
);
for (const mode of ['原样', '复活后', '拾取后', '按提示']) {
    for (const seed of seeds)
        for (const job of ['剑士', '法师']) {
            let deaths = [],
                lastRev = -1,
                changes = 0,
                available = 0,
                revived = false,
                lastChange = -Infinity;
            const { stats, minutes } = simulate(
                true,
                seed,
                job,
                true,
                (b, t) => {
                    if (!b.hp) {
                        assert.ok(b.defeat);
                        deaths.push({ ...b.defeat, t });
                        revived = true;
                        if (protectionOption(b.inventory, b.level)) available++;
                        return;
                    }
                    const check =
                        mode === '按提示'
                            ? t - lastChange >= 15 && protectionHint(b)
                            : mode === '复活后'
                              ? revived
                              : mode === '拾取后' &&
                                lastRev !== b.inventory.revision;
                    revived = false;
                    lastRev = b.inventory.revision;
                    if (!check || b.points) return;
                    const option = protectionOption(b.inventory, b.level);
                    if (!option) return;
                    assert.equal(
                        applyGear(
                            b,
                            {
                                action: 'toggle',
                                id: option.piece.id,
                                revision: b.inventory.revision,
                            },
                            () => true,
                        ),
                        '已穿戴',
                    );
                    changes++;
                    lastChange = t;
                    lastRev = b.inventory.revision;
                },
            );
            assert.equal(deaths.length, stats.deaths);
            const list = (key) => deaths.map((d) => d[key]).join('|');
            console.log(
                [
                    mode,
                    seed,
                    job,
                    deaths.length,
                    stats.firstDeath,
                    minutes.at(-1)[3],
                    minutes.at(-1)[2],
                    changes,
                    available,
                    list('move'),
                    list('enemy'),
                    list('t'),
                ].join(','),
            );
        }
}
