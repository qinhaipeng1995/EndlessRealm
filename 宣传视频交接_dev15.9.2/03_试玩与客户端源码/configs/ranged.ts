export const RANGED = {
    version: 1,
    limit: 5,
    charging: 2,
    cap: 18,
    range: 215,
    stop: 142,
    hit: 14,
    duration: 1650,
    bean: { name: '豆荚团子', hp: 32, attack: 8, speed: 38, physical: 0, elemental: 0,
        cast: 680, interval: 2600, velocity: 202, spread: [0] },
    bat: { name: '月光蝙蝠', hp: 29, attack: 6, speed: 43, physical: 0, elemental: 0,
        cast: 880, interval: 3400, velocity: 172, spread: [-0.38, 0, 0.38] },
} as const;
