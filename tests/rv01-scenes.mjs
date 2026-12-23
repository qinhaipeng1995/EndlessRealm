import { Battle } from '../shared/battle.ts';

// 固定两处候选落点附近的敌人，复活后回到审图使用的晨曦谷中心。
export function scene(job = '剑士', shield) {
    const b = new Battle(job, 2026);
    b.level = 2;
    b.started = true;
    b.timer = 2400;
    b.xp = 1;
    b.waves.left = 15700;
    b.attack = 600;
    const spots = [
        [114, -136],
        [-122, -51],
        [-115, 132],
        [100, 113],
        [-28, -174],
        [145, 5],
    ];
    b.enemies.forEach((e, i) => {
        const [dx, dy] = spots[i];
        Object.assign(e, { x: 195 + dx, y: 345 + dy, kind: 'jelly' });
    });
    if (shield === undefined) {
        b.player = { x: 269, y: 458 };
        b.hp = 3;
        b.enemies[3].swing = { angle: Math.PI, left: 34, total: 260, target: 0 };
    } else {
        b.shield = shield;
        if (shield <= 1200) {
            b.level = 8;
            b.wave = 5;
            b.waves.phase = 'boss';
            b.enemies.length = 3;
            Object.assign(b.enemies[0], {
                kind: 'king',
                boss: true,
                elite: true,
                x: 312,
                y: 256,
                hp: 395,
                max: 540,
                warning: { x: 224, y: 357, radius: 72, left: 650, total: 1250, type: 'slam' },
            });
        }
    }
    return b;
}
