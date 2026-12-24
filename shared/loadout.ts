import {disabled} from './upkeep.ts';
import { GEAR } from '../configs/equipment.ts';
import {
    addSetStats, protectedGear, pruneSwaps, mastery, masteryBase, masteryBonus, pieceStats, type GearState, type Piece,
} from './equipment.ts';

import { lighter, load } from './weight.ts';

export type Mode = 'balanced' | 'attack' | 'survival';
export type Quick = {
    type: 'quick';
    context?: string;
    include?: number[];
    confirmedOld?: boolean;
    mode: Mode | 'recycle';
    rare: boolean;
    slot: number;
    quality?: number;
    preview: string;
};
const modes: Mode[] = ['balanced', 'attack', 'survival'];
type Plan = {
    worn: number[];
    counts: number[];
    trained: number;
    base: ReturnType<typeof pieceStats>;
    score: number;
    changes: number;
};

function better(next: Plan, old?: Plan) {
    return !old || next.score > old.score ||
        (next.score === old.score && next.changes < old.changes);
}

export function recommend(s: GearState, level: number, job: string, mode: Mode): number[] {
    const type = mastery(job);
    // 分数统一乘五，比较时没有小数误差。
    const score = (v: ReturnType<typeof pieceStats>) =>
        v.attack * (mode === 'attack' ? 50 : 25) +
        (v.defense * 10 + v.hp * 2) * (mode === 'survival' ? 2 : 1);
    const choices = s.worn.map((id, slot) => {
        const worn = s.items.find((p) => p.id === id);
        if (worn?.locked) return [worn];
        const list = s.items.filter((p) => !disabled(p) && p.slot === slot && (p.id === id || p.level <= level));
        return list.length ? list : [undefined];
    });
    const zero = { attack: 0, defense: 0, hp: 0 };
    let states = new Map<string, Plan>();
    states.set('', { worn: [], counts: [0, 0, 0], score: 0, changes: 0, trained: 0, base: zero });
    for (const [slot, options] of choices.entries()) {
        const next = new Map<string, Plan>();
        for (const p of options) {
            const trained = Number(!!type && p?.armor === type);
            const part = p ? pieceStats(p) : zero;
            const points = score(part);
            const extra = trained && p ? masteryBase(p, part, job) : zero;
            const id = p?.id ?? 0;
            for (const state of states.values()) {
                const n = state.trained + trained;
                const counts = state.counts.slice();
                if (p) counts[p.set]++;
                const base = trained ? {
                    attack: state.base.attack + extra.attack,
                    defense: state.base.defense + extra.defense,
                    hp: state.base.hp + extra.hp,
                } : state.base;
                // 最后一件防具确定前，精通基数不同的组合仍有可能反超。
                const key = slot < 4 ? [ ...counts, n, base.attack, base.defense, base.hp ].join(',')
                    : counts.join(',');
                const candidate = {
                    worn: [...state.worn, id], counts, trained: n, base,
                    score: state.score + points + (slot === 4 ? score(masteryBonus(base, n)) : 0),
                    changes: state.changes + Number(id !== s.worn[slot]),
                };
                if (better(candidate, next.get(key))) next.set(key, candidate);
            }
        }
        states = next;
    }
    let best: Plan | undefined;
    for (const state of states.values()) {
        state.score += score(addSetStats({ ...zero }, state.counts));
        if (better(state, best)) best = state;
    }
    return best?.worn ?? s.worn.slice();
}

export function recycleList(
    s: GearState, level: number, job: string, rare: boolean, slot: number, quality = -1,
    include: readonly number[] = [],
): Piece[] {
    if (level < GEAR.unlock.salvage) return [];
    const total = load(s);
    const keep = new Set([1, ...s.worn, ...modes.flatMap((mode) => recommend(s, level, job, mode))]);
    return s.items.filter((p) =>
        ((!protectedGear(s, p.id) && !lighter(s,p,job,total)) || include.includes(p.id)) &&
        !disabled(p) && !keep.has(p.id) && !p.locked && !p.polished && !p.plus && !p.fail && !p.enchant &&
        p.quality <= (rare ? 2 : 1) && (quality === -1 || p.quality === quality) &&
        (slot === -1 || p.slot === slot));
}

// 全包实例即装备版本，排除击杀自动增加的金币、材料与相关流水号。
export function quickPreview(
    s: GearState, level: number, job: string, mode: Quick['mode'],
    rare: boolean, slot: number, quality = -1, include: readonly number[] = [],
): string {
    return JSON.stringify([level, job, mode, rare, slot, quality, s.worn, s.items.map((p) => [
        p.id, p.uid, p.slot, p.set, p.quality, p.level, p.plus, p.fail, p.affix,
        p.amount, p.enchant, !!p.locked, p.armor, p.polished, p.recover, p.used,
    ]), s.swaps?.map(v => [v.slot, v.old, v.current]), include]);
}

export function applyQuick(s: GearState, level: number, job: string, a: Quick): string {
    if (s.revision === Number.MAX_SAFE_INTEGER) return '装备版本已达上限';
    const q = a.quality === undefined ? -1 : a.quality;
    if ((a.mode !== 'recycle' && !modes.includes(a.mode)) ||
        typeof a.rare !== 'boolean' || !Number.isInteger(a.slot) || a.slot < -1 || a.slot > 7 ||
        !Number.isInteger(q) || q < -1 || q > 2 || (q === 2 && !a.rare))
        return '筛选条件无效';
    const include = a.include === undefined ? [] : a.include;
    if (!Array.isArray(include) || include.length > 8 || (include.length &&
        (a.mode !== 'recycle' || a.confirmedOld !== true || new Set(include).size !== include.length ||
        include.some(id => !protectedGear(s, id) && !s.items.some(p=>p.id===id && lighter(s,p,job)))))) return '请确认刚换下的装备';
    if (quickPreview(s, level, job, a.mode, a.rare, a.slot, q, include) !== a.preview)
        return '装备已变化，请重新确认';
    if (a.mode === 'recycle') {
        const list = recycleList(s, level, job, a.rare, a.slot, q, include);
        if (include.some(id => !list.some(p => p.id === id))) return '受保护的装备不可分解';
        if (!list.length) return '没有可快捷分解的装备';
        const stones = list.reduce((sum, p) => sum + p.quality + 1, s.stones);
        if (!Number.isSafeInteger(stones)) return '材料数量已达上限';
        const removed = new Set(list);
        s.items = s.items.filter((p) => !removed.has(p));
        s.stones = stones;
    } else {
        const worn = recommend(s, level, job, a.mode);
        if (worn.every((id, slot) => id === s.worn[slot])) return '暂无可提升装备';
        s.worn = worn;
    }
    pruneSwaps(s);
    s.revision++;
    return '';
}
