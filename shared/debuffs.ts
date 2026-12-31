// 十种 debuff 的纯逻辑：叠层、被控减免、持续伤害、自我流失与属性修正。
import { RULES } from '../configs/rules.ts';

export type DebuffKind = keyof typeof RULES.debuffs.specs;
export type ActiveDebuff = { kind: DebuffKind; ms: number; stacks: number };

type Spec = {
    name: string;
    control?: boolean;
    ms: number;
    dps?: number;
    stack: number;
    move?: number;
    taken?: number;
    dealt?: number;
    vision?: number;
    floor?: number;
    selfDps?: number;
};

const specs = RULES.debuffs.specs as Record<DebuffKind, Spec>;

export function debuffName(kind: DebuffKind) {
    return specs[kind].name;
}

export function applyDebuff(
    list: readonly ActiveDebuff[],
    kind: DebuffKind,
    ms?: number,
    tenacity = RULES.debuffs.tenacity,
): ActiveDebuff[] {
    const spec = specs[kind];
    let duration = ms ?? spec.ms;
    if (spec.control) duration = Math.round(duration * (1 - Math.min(0.8, Math.max(0, tenacity))));
    duration = Math.max(120, duration);
    const out = list.map((d) => ({ ...d }));
    const hit = out.find((d) => d.kind === kind);
    if (!hit) out.push({ kind, ms: duration, stacks: 1 });
    else {
        hit.ms = Math.max(hit.ms, duration);
        hit.stacks = Math.min(spec.stack, hit.stacks + 1);
    }
    return out;
}

// 返回扣血后状态：dot 为持续伤害，decay 为狂暴/血崩的自我流失（不低于 floor 比例）。
export function tickDebuffs(
    list: readonly ActiveDebuff[],
    ms: number,
    maxHp: number,
    hp: number,
) {
    let dot = 0;
    let decay = 0;
    const out: ActiveDebuff[] = [];
    for (const d of list) {
        const spec = specs[d.kind];
        const active = Math.min(ms, d.ms);
        dot += ((spec.dps ?? 0) * d.stacks * active) / 1000;
        if (spec.selfDps) {
            const floor = maxHp * (spec.floor ?? 0.5);
            const room = Math.max(0, hp - decay - floor);
            decay += Math.min(room, (maxHp * spec.selfDps * active) / 1000);
        }
        const left = d.ms - ms;
        if (left > 0) out.push({ ...d, ms: left });
    }
    return { list: out, dot: Math.round(dot), decay: Math.round(decay) };
}

export type DebuffMods = {
    immobile: boolean;
    move: number;
    taken: number;
    dealt: number;
    vision: number;
};

export function debuffMods(list: readonly ActiveDebuff[]): DebuffMods {
    let immobile = false;
    let move = 1;
    let taken = 1;
    let dealt = 1;
    let vision = 1;
    for (const d of list) {
        const spec = specs[d.kind];
        if (spec.control) immobile = true;
        if (spec.move) move = Math.min(move, spec.move);
        if (spec.taken) taken += spec.taken;
        if (spec.dealt) dealt *= spec.dealt;
        if (spec.vision) vision = Math.min(vision, spec.vision);
    }
    return { immobile, move, taken, dealt, vision };
}

export function hasDebuff(list: readonly ActiveDebuff[], kind: DebuffKind) {
    return list.some((d) => d.kind === kind);
}

export function sanitizeDebuffs(raw: unknown): ActiveDebuff[] {
    if (!Array.isArray(raw)) return [];
    const out: ActiveDebuff[] = [];
    for (const item of raw) {
        const d = item as ActiveDebuff;
        if (!d || typeof d.kind !== 'string' || !(d.kind in specs)) continue;
        const ms = Number(d.ms);
        if (!Number.isFinite(ms) || ms <= 0) continue;
        out.push({
            kind: d.kind,
            ms: Math.min(ms, 60000),
            stacks: Math.max(1, Math.min(specs[d.kind].stack, Number(d.stacks) || 1)),
        });
    }
    return out;
}
