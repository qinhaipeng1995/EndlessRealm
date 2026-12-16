import { Battle } from '../shared/battle.ts';
import { CAP, cost } from '../configs/growth.ts';
import { spawnDrops } from '../shared/drops.ts';
import { MiniSave } from '../client/mini/save.ts';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const data = (f) =>
    readFileSync(f + '.txt', 'utf8')
        .trim()
        .split('\n')
        .map(JSON.parse);
const mean = (rows, fn) => rows.reduce((s, r) => s + fn(r), 0) / rows.length;
const rows = data('measured');
const live = mean(rows, (r) => r[18][4] - r[16][4]);
const restart = mean(
    [...data('sample60'), ...data('sample90')],
    (r) => 2 * r[15][4],
);
const early = mean(rows, (r) => r[8]) / 3600;
let total = 0,
    late = 0;
for (let l = 1; l < CAP; l++) {
    total += cost(l);
    if (l >= 30) late += cost(l);
}
console.log({
    total,
    late,
    early,
    live,
    restart,
    estimate: early + (late * 2) / (live + restart),
    fast: early + late / live,
    slow: early + late / restart,
});
const b = new Battle();
function grant(xp) {
    spawnDrops(
        b.drops,
        b.inventory,
        b.level,
        false,
        b.player.x,
        b.player.y,
        xp,
    );
    b.collect(150);
}
grant(total + 71);
assert.equal(b.level, CAP);
assert.equal(b.points, CAP - 1);
assert.equal(b.xp, 71);
const mem = new Map(),
    api = {
        getStorageSync: (k) => mem.get(k),
        setStorageSync: (k, v) => mem.set(k, v),
    };
const save = new MiniSave(api, 'wx');
save.load();
assert(save.save(b));
const c = save.load();
assert.deepEqual(c.offers, b.offers);
assert.equal(c.points, b.points);
assert.equal(c.xp, 71);
b.level = 110;
grant(9);
assert.equal(b.level, 110);
assert.equal(b.xp, 80);
b.advanceActor(8100, { x: 0, y: 0 });
grant(16);
assert.equal(b.xp, 80);
console.log('经验跨级、上限余量、旧等级、挂机、候选存档通过');
