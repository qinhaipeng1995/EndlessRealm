// 固定属性和波数进行杀怪吞吐对照，锁血免除死亡后的停表，禁止自动换装。
import { Battle } from '../shared/battle.ts';
import { BIOMES, centerOf, regionAt } from '../shared/world.ts';
import { frontKey, freshFront, attach } from '../shared/fronts.ts';
import { safePlayer } from '../shared/navigation.ts';
import { baseAt, foot } from '../shared/boundaries.ts';
import { createGear } from '../shared/equipment.ts';
const rows = [];
for (const [index, { name }] of BIOMES.entries()) {
    let kills = 0,
        gold = 0,
        stones = 0,
        runs = 0;
    for (const job of ['剑士', '法师'])
        for (const seed of [11, 793, 1986]) {
            let seq = seed;
            Math.random = () => (seq = (Math.imul(seq, 1664525) + 1013904223) >>> 0) / 4294967296;
            const b = new Battle(job, seed);
            const r = index * 2;
            for (let k = -r; k <= r; k++) {
                const p = safePlayer(b.world, centerOf(r, k));
                if (!baseAt(b.world, foot(p))) {
                    b.player = p;
                    break;
                }
            }
            if (regionAt(b.world, b.player).index !== index) throw Error(name);
            const { cx, cy } = regionAt(b.world, b.player);
            b.world.claimed = { [cx + ',' + cy]: true };
            b.started = true;
            b.level = 60;
            b.ranks = [19, 20, 20];
            b.inventory = createGear(true, true);
            b.inventory.auto = { version: 1, wear: 0, salvage: 0 };
            b.shield = 1e6;
            attach(b, frontKey(b.player), freshFront(b));
            for (let i = 0; i < 600; i++) b.step(50, { x: 0, y: 0 });
            runs++;
            kills += b.kills;
            gold += b.inventory.gold;
            stones += b.inventory.stones;
        }
    rows.push({ name, kills, gold, stones, runs });
}
console.log(JSON.stringify(rows));
