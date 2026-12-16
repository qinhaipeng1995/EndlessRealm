import { GEAR } from '../configs/equipment.ts';
import type { GearState } from './equipment.ts';

export type Appearance = { sets: number[]; glow: number; qualities?: number[] };

// 每个快照都从实际穿戴生成独立的外观数据，避免把装备实例和背包传给队友。
export function appearance(s: GearState): Appearance {
    const sets = Array<number>(GEAR.slots.length).fill(-1);
    let glow = 0;
    let qualities: number[] | undefined;
    for (const item of s.items) {
        if (!item.id || s.worn[item.slot] !== item.id) continue;
        sets[item.slot] = item.set;
        qualities ??= Array<number>(sets.length).fill(0);
        qualities[item.slot] = item.quality;
        if (item.slot === 0) glow = item.plus;
    }
    return qualities ? { sets, glow, qualities } : { sets, glow };
}
