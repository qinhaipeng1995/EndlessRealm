import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';

export function scenario(scene = 'auto') {
    const b = new Battle('剑士', 793);
    b.started = true;
    b.level = 20;
    b.ranks = [7, 6, 6];
    b.inventory = createGear(true, true);
    b.points = 0;
    b.front = '0,0';
    b.waves.left = 6500;
    b.waves.batch = 20;
    if (scene === 'revive') {
        b.shield = 0;
        b.hp = 0;
    } else if (scene === 'edge') {
        b.level = 10;
        b.ranks = [3, 3, 3];
        b.waves.left = 26500;
        b.player = { x: 1165, y: 160 };
        b.enemies.length = 1;
        const e = b.enemies[0];
        Object.assign(e, {
            x: 1102,
            y: 160,
            hp: 1500,
            max: 1500,
            age: 3000,
            arrival: 0,
            lootTier: 1,
        });
        b.step(50, { x: 0, y: 0 });
        b.step(50, { x: 1, y: 0 });
        b.enemies = b.enemies.filter((q) => q === e);
        b.waves.batch = 20;
        b.aim = Math.PI;
        if (e.pursuit?.origin !== '0,0' || b.front !== '1,0') throw Error('未完成追击交接');
    } else b.shield = 0;
    return b;
}
