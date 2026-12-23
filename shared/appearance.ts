import { GEAR } from '../configs/equipment.ts';
import type { Armor, GearState } from './equipment.ts';

export type Appearance = {
    sets: number[];
    glow: number;
    qualities?: number[];
    armor?: (Armor | undefined)[];
};

// 每个快照都从实际穿戴生成独立的外观数据，避免把装备实例和背包传给队友。
export function appearance(s: GearState, local = false): Appearance {
    const sets = Array<number>(GEAR.slots.length).fill(-1);
    let glow = 0;
    let qualities: number[] | undefined;
    let armor: Appearance['armor'];
    for (const item of s.items) {
        if (!item.id || s.worn[item.slot] !== item.id) continue;
        sets[item.slot] = item.set;
        qualities ??= Array<number>(sets.length).fill(0);
        qualities[item.slot] = item.quality;
        // 甲种只在本人战斗及试穿视图读取，公开快照仍只发送旧外观。
        if (local && item.armor && item.slot >= 1 && item.slot <= 4) {
            armor ??= Array(sets.length).fill(undefined);
            armor![item.slot] = item.armor;
        }
        if (item.slot === 0) glow = item.plus;
    }
    if (armor) return { sets, glow, qualities, armor };
    return qualities ? { sets, glow, qualities } : { sets, glow };
}
