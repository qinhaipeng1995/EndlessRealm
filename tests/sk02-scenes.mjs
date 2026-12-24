import { Battle } from '../shared/battle.ts';

export function example(
    job = '剑士',
    level = job === '剑士' ? 9 : 8,
    pending = true,
) {
    const b = new Battle(job, 2026);
    const picks =
        level === 21
            ? '10081083813830138301'
            : job === '剑士'
              ? '00282313'
              : '1128238';
    for (let n = 2; n <= level; n++) {
        b.level = n;
        b.points++;
        if (n === level && pending) break;
        const id = +picks[n - 2];
        if (!b.offers.includes(id)) throw Error(job + ' ' + n);
        b.learn(id);
    }
    b.started = true;
    b.waves.left = 23000;
    b.wave = 3;
    b.timer = 1200;
    // 错开初始技能起手，留出选卡和观察时间。后续冷却由实际战斗驱动。
    const sword = job === '剑士';
    b.attack = 2450;
    b.bolt = sword ? 3900 : 1590;
    b.fire = sword ? 1200 : 3700;
    b.moon = sword ? 1820 : 3100;
    b.iceReady = b.timer + (sword ? 4200 : 1250);
    const spots =
        job === '剑士'
            ? [
                  [109, -57],
                  [-138, -62],
                  [122, 125],
                  [-82, 117],
                  [23, -176],
                  [-22, 211],
              ]
            : [
                  [91, -61],
                  [123, -107],
                  [138, -40],
                  [-124, 44],
                  [81, 169],
                  [-82, -157],
              ];
    for (const [i, e] of b.enemies.entries()) {
        const [x, y] = spots[i];
        Object.assign(e, {
            kind: 'jelly',
            x: b.player.x + x,
            y: b.player.y + y,
            hp: 2400,
            max: 2400,
        });
    }
    return b;
}

export function full(job = '剑士') {
    const b = example(job, 21, false);
    if (b.activeGroup !== 0) b.switchPair(0, b.pairVersion, 21);
    return b;
}
