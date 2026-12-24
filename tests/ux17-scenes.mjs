import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';
import { stepWaves } from '../shared/waves.ts';
import { terrainHash } from '../shared/world.ts';
import { counter } from '../shared/workshop.ts';

export function sample(mode) {
    let seed = 2026;
    if (['shop', 'spring', 'trial'].includes(mode)) {
        while (
            terrainHash(seed, 0, 0) % 3 !== ['shop', 'spring', 'trial'].indexOf(mode) ||
            !(terrainHash(seed, 0, 0) & 4)
        )
            seed++;
    }
    const b = new Battle('剑士', seed);
    Object.assign(b, {
        started: true,
        front: '0,0',
        level: 18,
        inventory: createGear(true, true),
        player: { x: 195, y: 393 },
    });
    const s = b.inventory;
    s.gold = 260;
    counter(s).supply[0] = 2;
    b.wave = 4;
    b.enemies = [];
    stepWaves(b, 0);
    b.enemies = [];
    b.waves.left = 24000;
    if (['boss', 'elder', 'queen', 'rage', 'loss', 'atlas'].includes(mode)) {
        b.wave = mode === 'elder' ? 10 : mode === 'queen' ? 15 : 5;
        stepWaves(b, 0);
        b.enemies = b.enemies.filter((e) => e.boss);
        Object.assign(b.enemies[0], { x: 222, y: 220, cooldown: 1800 });
        if (mode === 'rage' || mode === 'loss') {
            b.enemies[0].hp = Math.ceil(b.enemies[0].max * 0.42);
            b.enemies[0].enraged = true;
        }
        if (mode === 'loss') {
            b.hp = 0;
            b.defeat = { enemy: '果冻王', move: 'slam', amount: 9 };
        }
        if (mode === 'atlas') {
            b.bossRecords.king.count = 1;
            b.fastest = { king: 13250 };
            b.milestones = 15;
            for (const key of ['1,0', '1,-1', '0,1', '-1,1', '-1,0']) b.world.explored[key] = true;
            b.world.waypoint = { x: 85, y: 234 };
        }
    }
    if (mode === 'gear' || mode === 'risk') {
        const add = (slot, armor, wear = true) => {
            const id = s.next++;
            s.items.push({
                ...s.items[0],
                id,
                set: 1,
                slot,
                level: 18,
                armor,
                plus: wear ? 0 : 4,
                amount: 0,
            });
            if (wear) s.worn[slot] = id;
        };
        if (mode === 'gear') {
            for (const i of [1, 2, 4]) add(i, 'light');
            add(0, undefined, false);
        } else {
            add(1, 'heavy');
            add(2, 'heavy');
            add(3, 'cloth');
            add(4, 'cloth');
            add(5);
            add(3, 'heavy', false);
        }
        b.player = { x: 94, y: 213 };
        s.gold = 9999;
        counter(s).essence = 800;
    }
    if (mode === 'awake') {
        b.level = 32;
        b.job = '御剑使';
        b.energy = 100;
        b.awaken();
        b.wave = 17;
        stepWaves(b, 0);
        b.enemies.length = Math.min(7, b.enemies.length);
        b.ranks = [2, 2, 2];
        b.extras[0] = 2;
        for (let i = 0; i < b.enemies.length; i++) {
            const e = b.enemies[i],
                angle = (i * 6.28) / b.enemies.length;
            Object.assign(e, {
                x: 195 + 110 * Math.cos(angle),
                y: 393 + 104 * Math.sin(angle),
                hp: 500,
                max: 500,
                cooldown: 2400,
            });
        }
    }
    return b;
}
