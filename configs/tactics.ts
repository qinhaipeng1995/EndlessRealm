export const TACTICS = {
    version: 1,
    reviewMs: 300,
    minLeadMs: 600,
    maxLeadMs: 1200,
    flank: 68,
    range: 420,
    // 万分比。远程怪由刷新表独立排布，不为满足配额改写种类。
    tiers: [
        { level: 1, intercept: 500, flank: 500, block: 500, limit: 1 },
        { level: 10, intercept: 1500, flank: 1000, block: 1000, limit: 2 },
        { level: 30, intercept: 2000, flank: 1500, block: 1000, limit: 3 },
    ],
} as const;
