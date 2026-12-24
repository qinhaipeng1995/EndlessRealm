import {disabled} from './upkeep.ts';
import { GEAR as C } from '../configs/equipment.ts';
import {
    autoGear, bagSize, comparePiece, gearStats, masteryCount,
    type GearState, type Piece,
} from './equipment.ts';
import { limit, load, weigh } from './weight.ts';
import { recommend } from './loadout.ts';
import type { Drop } from './drops.ts';

export type AutoCommand = {
    type: 'autoGear';
    key: 'wear' | 'salvage';
    enabled: boolean;
    version: number;
    confirmed?: boolean;
};
export type PickupAction = 'fill' | 'upgrade' | 'keep' | 'salvage';
export type Decision = { action: PickupAction; detail?: string };
type Arrival = Drop & { piece: Piece };

export function changeAuto(s: GearState, level: number, c: AutoCommand) {
    const current = autoGear(s);
    if (level < C.firstLevel || !Number.isSafeInteger(level)) return '3 级开启自动处理';
    if ((c.key !== 'wear' && c.key !== 'salvage') || typeof c.enabled !== 'boolean' ||
        (c.key === 'salvage' && c.enabled && c.confirmed !== true))
        return '请先确认自动分解';
    if (c.version !== current.version || !Number.isSafeInteger(current.version + 1) ||
        !Number.isSafeInteger(s.revision + 1) || c.enabled === !!current[c.key])
        return '设置已变化，请重新确认';
    const version = current.version + 1;
    s.auto = { ...current, version, [c.key]: c.enabled ? version : 0 };
    s.revision++;
    return '';
}

function measure(s: GearState, job: string) {
    const counts = C.sets.map(() => 0);
    for (const p of s.items) if (s.worn[p.slot] === p.id) counts[p.set]++;
    return {
        weight: load(s), stats: gearStats(s, job),
        trained: masteryCount(s, job),
        tiers: counts.map(n => C.setBonus.filter(k => n >= k).length),
    };
}

function trial(s: GearState, job: string, p: Piece, base: ReturnType<typeof measure>) {
    const worn = s.worn.slice();
    worn[p.slot] = p.id;
    const next = measure({ ...s, worn, items: [...s.items, p] }, job);
    const { attack, defense, hp } = next.stats;
    const a = attack - base.stats.attack, d = defense - base.stats.defense, h = hp - base.stats.hp;
    const {loss, held} = weigh(s,p,job,base.weight);
    const gain = a > 0 || d > 0 || h > 0;
    return {
        blocked: loss > 0 || held > 0,
        useful: loss < 0 || gain || next.trained > base.trained ||
            next.tiers.some((n, i) => n > base.tiers[i]),
        safe: gain && a >= 0 && d >= 0 && h >= 0 &&
            (base.trained < 4 || next.trained === 4) &&
            next.tiers.every((n, i) => n >= base.tiers[i]),
        score: a * 25 + d * 10 + h * 2,
    };
}

// 只规划本批地面物件。试算包含整批，让两件一起才起效的推荐套装也受保护。
export function planGear(s: GearState, raw: Drop[], level: number, job: string) {
    const decisions = new Map<number, Decision>();
    const pref = autoGear(s);
    if (level < C.firstLevel || (!pref.wear && !pref.salvage)) return decisions;
    const arrivals = raw.filter((it): it is Arrival =>
        !!it.piece && !!it.autoVersion && it.autoVersion <= pref.version &&
        (it.piece.slot < 1 || it.piece.slot > 4 || !!it.piece.armor) &&
        it.piece.level <= level && !it.piece.locked && !it.piece.plus &&
        !it.piece.fail && !it.piece.enchant);
    if (!arrivals.length) return decisions;
    const pool = {
        ...s, worn: s.worn.slice(),
        items: s.items.concat(raw.map(it => it.piece!)),
    };
    // 比较时只看已穿和候选单件，避免大量掉落时每次扫描全包。
    const outfit = { ...pool, items: s.items.filter(p => s.worn[p.slot] === p.id) };
    let base = measure(outfit, job);
    let free = C.capacity - bagSize(s);
    const chosen = new Set<number>();
    // 调用方按品质、地面编号排序。在同部位同品质中比较全身收益，同分保留先到者。
    const wearable = arrivals.filter(it => !disabled(it.piece!) && pref.wear && it.autoVersion! >= pref.wear);
    const available = new Set<Drop>(wearable);
    const deferred = new Set<number>();
    const noImprovement = new Set<number>();
    for (const it of raw) {
        const p = it.piece!;
        if (decisions.has(p.id)) continue;
        const old = s.items.find(item => item.id === pool.worn[p.slot]);
        if (chosen.has(p.slot) || !available.has(it) ||
            (old && (old.locked || free <= 0 || p.quality < old.quality))) {
            free--;
            continue;
        }
        const group = p.slot * C.qualities.length + p.quality;
        if (noImprovement.has(group)) {
            free--;
            continue;
        }
        let best: Piece | undefined, score = -Infinity;
        for (const other of wearable) {
            if (other.id < it.id) continue;
            const q = other.piece;
            if (q.slot !== p.slot || q.quality !== p.quality) continue;
            const change = trial(outfit, job, q, base);
            if (old && !change.safe) continue;
            if (change.blocked) {
                deferred.add(q.id);
                continue;
            }
            if (change.score > score) {
                best = q;
                score = change.score;
            }
        }
        if (!best) {
            noImprovement.add(group);
            free--;
            continue;
        }
        decisions.set(best.id, {
            action: old ? 'upgrade' : 'fill',
            detail: comparePiece(pool, best, job),
        });
        if (old) free--;
        if (best !== p) free--;
        pool.worn[p.slot] = best.id;
        chosen.add(p.slot);
        outfit.items.push(best);
        base = measure(outfit, job);
        noImprovement.clear();
    }
    let protectedIds: Set<number> | undefined;
    let stones = s.stones;
    for (const it of arrivals) {
        const p = it.piece;
        if (decisions.has(p.id)) continue;
        const useful = deferred.has(p.id) || !pool.worn[p.slot] || trial(outfit, job, p, base).useful;
        if (useful) {
            const w = weigh(outfit,p,job,base.weight);
            decisions.set(p.id, w.held && available.has(it)
                ? {action:'keep', detail:'穿后余 '+(limit(job)-w.after)+' 点，空槽预留 '+w.held+' 点'}
                : {action:'keep'});
            continue;
        }
        if (disabled(p) || !pref.salvage || it.autoVersion! < pref.salvage || p.id === 1 ||
            !Object.hasOwn(C.mastery, job) ||
            p.quality !== 0 || !Number.isSafeInteger(stones + 1)) continue;
        if (!protectedIds) {
            protectedIds = new Set<number>();
            for (const mode of ['balanced', 'attack', 'survival'] as const)
                for (const id of recommend(pool, level, job, mode)) protectedIds.add(id);
        }
        if (protectedIds.has(p.id)) continue;
        decisions.set(p.id, { action: 'salvage' });
        stones++;
    }
    return decisions;
}
