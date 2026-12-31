// 物资重量与负重：矿石最重，材料/碎片 1-2，负重随等级每 10 级 +15。
import { RULES } from '../configs/rules.ts';

export type MaterialKind = 'ore' | 'ore_heavy' | 'material' | 'fragment';

export function capacity(level: number) {
    const steps = Math.floor(Math.max(1, level) / 10);
    return RULES.materials.baseCapacity + steps * RULES.materials.capacityPer10;
}

// 材料重量由名称确定性地落在 1-2，避免同一材料在背包里重量漂移。
export function materialWeight(name: string) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return RULES.materials.materialMin + (h % (RULES.materials.materialMax - RULES.materials.materialMin + 1));
}

export function itemWeight(kind: MaterialKind, name = '') {
    if (kind === 'ore') return RULES.materials.oreWeight;
    if (kind === 'ore_heavy') return RULES.materials.oreHeavyWeight;
    if (kind === 'fragment') return RULES.materials.fragmentWeight;
    return materialWeight(name);
}

export type LoadItem = { kind: MaterialKind; name?: string; count: number };

export function usedWeight(items: readonly LoadItem[]) {
    return items.reduce((sum, it) => sum + itemWeight(it.kind, it.name) * it.count, 0);
}

// 可强化次数：负重余量能放几块矿石就强化几次，同时不超过持有的矿石数量。
export function enhanceAttempts(level: number, load: readonly LoadItem[]) {
    const room = Math.max(0, capacity(level) - usedWeight(load));
    return Math.floor(room / RULES.materials.oreWeight);
}

export function canEnhance(level: number, used: number, ores: number) {
    return ores > 0 && used + RULES.materials.oreWeight <= capacity(level);
}

export function plusCap() {
    return RULES.materials.maxPlus;
}
