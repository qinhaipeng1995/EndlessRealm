// 区域：安全区 / 衔接区 / 怪物区，以及四角强度。仅数据与判定，地图落位由世界生成决定。
import { RULES } from '../configs/rules.ts';

export type Zone = 'safe' | 'buffer' | 'monster';
export type Corner = 'safe' | 'physical' | 'magic' | 'control';

const lane = RULES.regions.lane as readonly Zone[];

export function laneZone(index: number): Zone {
    return lane[((index % lane.length) + lane.length) % lane.length];
}

// 跨区规则：只能经衔接区过渡；怪物区回安全区需要当前波次已清。
export function canCross(from: Zone, to: Zone, cleared = true) {
    if (from === to) return true;
    if (to === 'buffer') return true;
    if (to === 'monster') return from === 'buffer';
    if (to === 'safe') return from === 'buffer' && (!RULES.regions.returnNeedsClear || cleared);
    return false;
}

export function cornerAt(x: number, y: number, width: number, height: number): Corner {
    const right = x >= width / 2;
    const bottom = y >= height / 2;
    if (right && bottom) return 'safe';
    if (!right && bottom) return 'physical';
    if (right && !bottom) return 'magic';
    return 'control';
}

export type CornerMods = { damage: number; resist: number; control: number };

export function cornerMods(corner: Corner): CornerMods {
    const r = RULES.regions;
    if (corner === 'physical') return { damage: r.physicalDamage, resist: 0, control: 1 };
    if (corner === 'magic') return { damage: 1, resist: r.magicResist, control: 1 };
    if (corner === 'control') return { damage: 1, resist: 0, control: r.controlMs };
    return { damage: 1, resist: 0, control: 1 };
}

// 怪不能越出怪物区；安全区/衔接区对怪视为禁区。
export function enemyAllowed(zone: Zone) {
    return zone === 'monster';
}

export function spawnCorner() {
    return RULES.regions.corners.safe;
}
