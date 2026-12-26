// MAP01 R1，等级段左闭右开。收益以百分数累计，随机掉率始终用万分比比较。
export const MAP_PROGRESS = {
    version: 1,
    levels: [1, 10, 20, 30, 45, 60, 80],
    returns: [100, 80, 55, 35, 20],
    notice: 5000,
    followRadius: 240,
    followers: 6,
} as const;

export function mapTier(level: number) {
    for (let i = MAP_PROGRESS.levels.length - 1; i > 0; --i)
        if (level >= MAP_PROGRESS.levels[i]) return i;
    return 0;
}

export function rewardRate(level: number, tier: number) {
    return MAP_PROGRESS.returns[Math.min(4, Math.max(0, mapTier(level) - tier))] ?? 100;
}
