import { LEVEL_SYNC as C } from '../configs/sync.ts';
import { dangerAt, type Position } from './world.ts';

export function syncLevelAt(p: Position, wave: number, level: number) {
    const danger = dangerAt(p);
    if (danger > C.lastDanger) return null;
    const limit = C.start + C.perWave * (wave - 1) + C.perDanger * (danger - 1);
    return level > limit ? limit : null;
}

// 同一区间内按实际属性连续增长，升级本身不会再追加惩罚。低值技能与弱装保持原值。
export function syncStat(
    raw: number,
    stat: 'attack' | 'defense',
    level: number,
    limit: number | null,
) {
    if (limit === null || level <= limit) return raw;
    const rule = C[stat];
    const baseline = rule.base + rule.step * (limit - C.start);
    if (raw <= baseline) return raw;
    const extra = raw - baseline;
    const span = rule.growth + limit - C.start;
    return baseline + (extra * span) / (extra + span);
}

export function teamBudget(max: number, boss: boolean) {
    return Math.max(
        1,
        Math.floor((max * (boss ? C.boss : C.ordinary)) / 10000),
    );
}
