// 隐蔽陷阱：按世界种子确定格子，渲染层不画，踩中才触发瞬发伤害。
import { RULES } from '../configs/rules.ts';

export type TrapKind = keyof typeof RULES.traps.specs;
export type TrapHit = { kind: TrapKind; cell: string; damage: number };

const kinds = Object.keys(RULES.traps.specs) as TrapKind[];

function hash(seed: number, cx: number, cy: number) {
    return (
        (seed ^ Math.imul(cx, 0x9e3779b1) ^ Math.imul(cy, 0x85ebca77)) >>> 0
    );
}

export function trapCell(x: number, y: number) {
    const size = RULES.traps.cell;
    return Math.floor(x / size) + ',' + Math.floor(y / size);
}

// 只回答“这格有没有陷阱、是什么”，不含冷却；由调用方记录已触发的格子。
export function trapAt(seed: number, x: number, y: number): TrapKind | undefined {
    const size = RULES.traps.cell;
    const cx = Math.floor(x / size);
    const cy = Math.floor(y / size);
    const h = hash(seed, cx, cy);
    if ((h & 0xffff) / 0x10000 >= RULES.traps.density) return undefined;
    return kinds[(h >>> 16) % kinds.length];
}

export function trapDamage(kind: TrapKind, maxHp: number) {
    const ratio = RULES.traps.specs[kind].damage;
    return Math.max(1, Math.round(maxHp * ratio));
}

export function trapHit(seed: number, x: number, y: number, maxHp: number): TrapHit | undefined {
    const kind = trapAt(seed, x, y);
    if (!kind) return undefined;
    return { kind, cell: trapCell(x, y), damage: trapDamage(kind, maxHp) };
}

export function trapSpec(kind: TrapKind) {
    return RULES.traps.specs[kind];
}
