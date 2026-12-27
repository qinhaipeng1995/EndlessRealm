import {
    centerOf,
    regionAt,
    terrainHash,
    type Position,
    type WorldState,
} from './world.ts';

export type Landmark = Position & {
    kind: 'chest' | 'spring';
    key: string;
    label: string;
};
export type LandmarkReward = {
    gold: number;
    stones: number;
    heal: number;
    label: string;
};
const CHESTS = [
    '林间宝箱',
    '藤叶宝箱',
    '遗迹宝箱',
    '冰晶宝箱',
    '熔火宝箱',
    '龙骨宝箱',
    '深渊宝箱',
] as const;
export const LANDMARK_RULES = {
    radius: 32,
    chance: 5800,
    springChance: 3000,
    heal: 55,
    baseGold: 40,
    bonus: 15,
    cap: 12,
};
const RULES = LANDMARK_RULES;

export function landmarkAt(
    world: WorldState,
    cx: number,
    cy: number,
): Landmark | undefined {
    const key = cx + ',' + cy;
    if (world.claimed?.[key] || (cx === 0 && cy === 0)) return;
    const nearby = Math.max(Math.abs(cx), Math.abs(cy)) === 1;
    const h = terrainHash(world.seed ^ 0x26be72a9, cx, cy);
    if (!nearby && h % 10000 >= RULES.chance) return;
    const center = centerOf(cx, cy);
    // 东西入门宝箱，南北可补给。避开出生画面和相邻区块边界。
    const spring = nearby ? cx === 0 : (h >>> 12) % 10000 < RULES.springChance;
    const shift = terrainHash(h, cy, cx);
    return {
        key,
        x: center.x + (shift % 171) - 85,
        y: center.y + (nearby && cy ? cy * 64 : ((shift >>> 12) % 171) - 85),
        kind: spring ? 'spring' : 'chest',
        label: spring ? '治愈泉' : CHESTS[regionAt(world, center).index],
    };
}

// 本地世界的单次领取。联机时须由服务器连同资产增加原子提交。
export function collectLandmark(
    world: WorldState,
    player: Position,
    canHeal = true,
): LandmarkReward | undefined {
    const { cx, cy, danger } = regionAt(world, player);
    if (!cx && !cy) return;
    const item = landmarkAt(world, cx, cy);
    if (
        !item ||
        Math.hypot(player.x - item.x, player.y - item.y) > RULES.radius
    )
        return;
    const chest = item.kind === 'chest';
    if (!chest && !canHeal) return;
    (world.claimed ??= {})[item.key] = true;
    if (
        world.waypoint &&
        Math.hypot(world.waypoint.x - item.x, world.waypoint.y - item.y) <=
            RULES.radius
    )
        delete world.waypoint;
    const tier = Math.min(danger, RULES.cap);
    return {
        label: item.label,
        gold: chest ? RULES.baseGold + RULES.bonus * tier : 0,
        stones: chest ? 1 + Math.floor(tier / 3) : 0,
        heal: chest ? 0 : RULES.heal,
    };
}
