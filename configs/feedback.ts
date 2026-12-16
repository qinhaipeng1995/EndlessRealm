export const FEEDBACK = {
    version: 4,
    bountyMs: 6500,
    rareFrom: 3,
    pickupMs: 3600,
    rareMs: 6200,
    // 防御差距过小时不显示相性，避免轻微减伤刷屏。
    defenseGap: 25,
    chainMs: 3000,
    showAt: 3,
    goldAt: 10,
    crowd: 24,
    regular: { hit: 16, burst: 16, pet: 12 },
    quiet: { hit: 7, burst: 7, pet: 5 },
} as const;
