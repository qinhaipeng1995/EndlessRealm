import { scene } from './fbScenes.mjs';
import { Battle } from '../shared/battle.ts';
import { createWaves, stepWaves } from '../shared/waves.ts';
import { deposit, livingBoss } from '../shared/incentives.ts';
export function adBattle(n = 3) {
    if (n === 1) {
        const b = new Battle('剑士', 793);
        Object.assign(b, {
            started: true,
            front: '0,0',
            player: { x: 195, y: 393 },
            enemies: [],
            waves: createWaves(),
            wave: 5,
        });
        stepWaves(b, 0);
        const boss = livingBoss(b);
        boss.hp = Math.floor(0.42 * boss.max);
        b.hp = 0;
        b.defeat = { enemy: '果冻王', move: 'slam', amount: 50 };
        return b;
    }
    const b = scene(n === 5 ? 'bag' : 'camp');
    const s = b.inventory;
    s.workshop.essence = 3;
    if (n !== 5) {
        const items = [s.items.pop(), s.items.pop()];
        b.lost.chests.push({ id: 1, x: 354, y: 213, items, stones: 8 });
        b.lost.next = 2;
        deposit(b, { key: '793/0,0/5/12', wave: 5, kind: 'king' });
    }
    return b;
}
