import { UPKEEP as U } from '../configs/hazards.ts';
import { GEAR } from '../configs/equipment.ts';
import { type Piece, type GearState, pruneSwaps, bagSize } from './equipment.ts';
import type { Battle } from './battle.ts';

export function maintenance(p: Piece) {
    const used = p.id === 1 || p.slot !== 0 ? 0 : (p.used ?? 0);
    const dur = Math.max(0, U.full - used),
        extra = Math.max(0, used - U.full),
        broken = extra > U.limit;
    return {
        dur,
        extra,
        broken,
        fee: broken ? U.recast : used * U.gold,
        cores: broken ? U.cores : 0,
    };
}
export const disabled = (p: Piece) => p.slot === 0 && (p.used ?? 0) > U.full + U.limit;
export const stableItem = (key: string, value: unknown) => (key === 'usedMs' ? undefined : value);
export function wearFor(s: GearState, ms: number) {
    if (!s.worn[0] || s.worn[0] === 1 || !(ms > 0)) return '';
    const p = s.items.find((q) => q.id === s.worn[0]);
    if (!p || disabled(p)) return '';
    const time = (p.usedMs ?? 0) + ms;
    const points = Math.floor((time + 1e-7) / U.interval);
    p.usedMs = Math.max(0, time - U.interval * points);
    if (!points) return '';
    const old = p.used ?? 0;
    p.used = Math.min(U.full + U.limit + 1, old + points);
    s.revision++;
    if (disabled(p)) {
        delete p.usedMs;
        const spare = s.items.some((q) => q.id === 1 && q.slot === 0);
        // 异常旧档没有初始件且背包已满，原位停用，避免生成复制品或挤出其他装备。
        s.worn[0] = spare ? 1 : bagSize(s) >= GEAR.capacity ? p.id : 0;
        pruneSwaps(s);
        return spare ? '原件待重铸 · 已换初始武器' : '原件待重铸 · 请换武器';
    }
    if (p.used === U.full + U.limit) return '磨损 50 · 再磨损 1 点停用';
    if (old < U.full && p.used >= U.full) return '耐久耗尽 · 本件攻击降低 20%';
    if (old < U.full - U.reminder && p.used >= U.full - U.reminder)
        return '耐久剩 20 · 可找锻造师修理';
    return '';
}
// 玩家进入普攻或技能交战范围且有活目标才累计，同一逻辑步只记一次。
export function upkeep(b: Battle, ms: number) {
    if (!b.hp || !b.started || !b.wornTarget()) return;
    const rev = b.inventory.revision;
    const note = wearFor(b.inventory, ms);
    if (rev !== b.inventory.revision) {
        b.hp = Math.min(b.hp, b.maxHealth);
        b.checkpoint++;
    }
    if (note) {
        b.wearNote = note;
        b.noteMs = 3800;
    }
}
