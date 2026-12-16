export const LEVEL_SYNC = {
    version: 1,
    lastDanger: 4,
    start: 15,
    perWave: 2,
    perDanger: 8,
    attack: { base: 45, step: 2, growth: 30 },
    defense: { base: 24, step: 1, growth: 24 },
    // 低等级同伴在场时，所有超等级角色一帧内对单个目标的伤害预算，万分比。
    ordinary: 4800,
    boss: 800,
} as const;
