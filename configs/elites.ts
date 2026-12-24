export const ELITES = {
    version: 2,
    firstWave: 4,
    spacingMs: 10000,
    healthScale: 16500,
    rotation: ['quake', 'sweep', 'twin', 'ring', 'rush'],
    guide: ['quake', 'twin', 'rush', 'sweep', 'ring'],
    moves: {
        sweep: {
            name: '弧光横扫', hint: '侧移躲横扫', type: 'sweep',
            min: 37, range: 116, radius: 132, halfAngle: Math.PI / 4,
            warning: 1150, interval: 3500,
        },
        ring: {
            name: '空心雷环', hint: '贴近或退到圈外', type: 'ring',
            min: 80, range: 130, radius: 140, inner: 70,
            warning: 1350, interval: 3900,
        },
        quake: {
            name: '震地',
            hint: '走出震地圈',
            type: 'slam',
            warning: 1250,
            radius: 72,
            interval: 3300,
            range: 175,
        },
        twin: {
            name: '双星',
            hint: '远离两个落点',
            type: 'shot',
            warning: 1300,
            radius: 44,
            interval: 3500,
            range: 198,
            offset: 94,
        },
        rush: {
            name: '疾冲',
            hint: '侧移躲开冲锋',
            type: 'dash',
            warning: 1050,
            radius: 46,
            interval: 3100,
            range: 180,
        },
    },
} as const;
export type Affix = keyof typeof ELITES.moves;
