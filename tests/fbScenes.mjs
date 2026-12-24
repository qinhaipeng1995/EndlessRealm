import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';
import { counter } from '../shared/workshop.ts';
import { registerVictory } from '../shared/boundaries.ts';
import { onDeath } from '../shared/lost.ts';
import { CAMPS } from '../configs/camps.ts';
import { CONTACT } from '../configs/contact.ts';
export function scene(key = 'camp') {
    const b = new Battle('剑士', 793);
    b.started = true;
    b.level = 12;
    b.timer = 5000;
    b.front = '0,0';
    b.wave = b.waves.wave = 3;
    Object.assign(b.world, {
        explored: {
            '0,0': true,
            '1,0': true,
            '2,0': true,
            '0,1': true,
            '0,-1': true,
            '1,1': true,
            '-1,0': true,
        },
        completed: { '0,0': true },
    });
    const s = (b.inventory = createGear(true, false));
    function add(slot, quality, set = 0, plus = 0, wear = false) {
        const p = { ...s.items[0], slot, set, level: 12, quality, plus, id: s.next++ };
        if (slot > 0 && slot <= 4) p.armor = 'cloth';
        s.items.push(p);
        if (wear) s.worn[slot] = p.id;
        return p;
    }
    const sword = add(0, 3, 0, 11, true);
    for (let i = 1; i < 8; i++) add(i, 3, 0, 0, true);
    add(1, 0);
    add(0, 1, 2);
    for (let i = 0; i < 9; i++) {
        const p = add((i + 3) % 8, 2, i % 3);
        p.locked = i !== 5;
    }
    s.gold = 1680;
    s.stones = 12;
    const m = counter(s);
    m.shards[0] = 27;
    m.essence = 6;
    m.supply[0] = 8;
    m.blanks[0] = 1;
    b.hp = b.maxHealth;
    b.player = { x: 94, y: 213 };
    b.enemies = b.enemies.filter((e) => Math.hypot(e.x - b.player.x, e.y - b.player.y) > 115);
    if (key === 'bag') b.points = 1;
    if (key === 'fail') {
        sword.plus = 10;
        sword.fail = 1;
        sword.recover = true;
        m.essence = 3;
        s.gold -= 600;
    }
    if (key === 'craft' || key === 'full') {
        m.shards[0] = 30;
        m.order = { key: 3, mask: 1 };
        m.supply[0] = 12;
        s.gold = 1600;
    }
    if (key === 'full') for (let i = 0; i < 28; i++) add(i % 8, 0);
    if (['route', 'boss', 'death', 'fairy'].includes(key)) {
        b.player = { x: 224, y: 390 };
        b.aim = -1.9;
        b.enemies.forEach((e, i) => {
            e.x = [97, 330, 100, 313, 246, 138][i];
            e.y = [289, 300, 430, 486, 544, 564][i];
            e.hp = e.max = 255;
        });
        if (key === 'route') b.world.waypoint = { x: 94, y: 241 };
        if (key === 'boss') {
            b.wave = b.waves.wave = 4;
            b.waves.left = 10000 - CONTACT.rest;
        }
        if (key === 'death') {
            b.hp = 0;
            b.defeat = { enemy: '果冻王', move: 'slam', amount: 50 };
            b.world.boundCamp = '0,0';
            onDeath(b.lost, s, b.player, () => 0.2);
        }
        if (key === 'fairy') {
            b.wave = b.waves.wave = 5;
            b.waves.phase = 'rest';
            b.enemies = [];
            m.order = { key: 3, mask: 0 };
            registerVictory(b, { x: 182, y: 300 }, 'king');
        }
    }
    return b;
}
export const modes = {
    camp: '营地与交易',
    route: '地图指路',
    boss: '首领预报',
    death: '复活找回',
    bag: '保留升级点',
    fairy: '精灵服务',
    fail: '掉级恢复',
    craft: '材料齐全',
    full: '满包保护',
};
