export const ELITES = {
    version: 1,
    firstWave: 4,
    spacingMs: 10000,
    healthScale: 16500,
    rotation: ['quake', 'twin', 'rush'],
    moves: {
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
