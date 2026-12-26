// MAP01 R1 只读复现。在项目根目录运行 node docs/art/map01/probe.mjs。
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
const archive = new URL('../../../build/integration_16_0_43/', import.meta.url);
const archived = existsSync(new URL('shared/battle.ts', archive));
const root = archived ? archive : new URL('../../../', import.meta.url);
const read = (name) => import(new URL('shared/' + name + '.ts', root));
const { Battle } = await read('battle');
const { BIOMES, createWorld, regionAt, centerOf } = await read('world');
const { safety, foot, baseAt, blockedLine } = await read('boundaries');
const { frontKey, FRONT_SIZE, capture } = await read('fronts');
const { campAt, nearbyCamp, discoveredCamps } = await read('camps');
const { createParty, addMember, tickParty, restoreParty } = await read('party');
const { spawnDrops } = await read('drops');
const { createGear, rollLoot } = await read('equipment');
const { playerOpen, isWalkable, safePlayer, FOOT, surface } = await read('navigation');
const { syncLevelAt } = await read('levelSync');
const idle = { x: 0, y: 0 },
    east = { x: 1, y: 0 };
let state = 793;
Math.random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const make = () => new Battle('剑士', 793);

// 只补足最后一点经验，走真实掉落吸附和升级流程。
const levels = [10, 20, 30, 45, 60, 80, 100].map((level) => {
    const b = make();
    b.level = level - 1;
    b.xp = b.goal - 1;
    const p = { ...b.player };
    spawnDrops(b.drops, b.inventory, b.level, false, p.x, p.y, 1, () => 0.9);
    b.step(50, east);
    assert.equal(b.level, level);
    const region = regionAt(b.world, b.player).name;
    assert.equal(region, '晨曦谷');
    b.takeHit(1e6);
    assert(b.revive());
    const home = nearbyCamp(b).key;
    assert.equal(home, '0,0');
    b.world.explored['2,0'] = true;
    b.world.boundCamp = '2,0';
    b.hp = 0;
    assert(b.revive());
    const bound = nearbyCamp(b).key;
    assert.equal(bound, '2,0');
    assert.equal(b.shield, 8000);
    return { level, region, home, bound, name: nearbyCamp(b).name };
});
const party = createParty(793),
    inputs = {};
const seats = [9, 30, 60, 100].map((level, i) => {
    const b = addMember(party, i + 1, i % 2 ? '法师' : '剑士');
    b.level = level;
    b.hp = 0;
    assert(b.revive());
    inputs[i + 1] = idle;
    return nearbyCamp(b).key;
});
tickParty(party, 50, inputs);
const resumed = restoreParty(JSON.parse(JSON.stringify(party)));
assert.deepEqual(
    Object.values(resumed.members).map((b) => nearbyCamp(b).key),
    seats,
);
const income = createGear(true, true);
const sample = Array.from({ length: 100 }, () => rollLoot(income, 60, false));
const loot = {
    gold: income.gold,
    stones: income.stones,
    levels: [...new Set(sample.filter(Boolean).map((p) => p.level))],
};
const sync = [1, 11, 24].map((wave) => ({ wave, level60: syncLevelAt(make().player, wave, 60) }));

// 从分界线左侧 5 单位实际向东走一帧。冻结比较用同一个敌人对象及原区时钟。
function cross(x) {
    const b = make(),
        e = b.enemies[0];
    b.player = { x: x - 5, y: 160 };
    b.front = frontKey(b.player);
    b.enemies = [e];
    Object.assign(e, { x: x - 50, y: 160, hp: 9999, max: 9999, age: 3000, arrival: 0 });
    assert(playerOpen(b.world, b.player) && isWalkable(b.world, e) && !safety(b));
    const name = () => [regionAt(b.world, b.player).name, b.front];
    const from = name(),
        t = b.waves.left;
    b.step(50, east);
    assert(b.player.x > x && !safety(b));
    const to = name(),
        active = b.enemies.includes(e);
    for (let i = 0; i < 39; i++) b.step(50, i < 8 ? east : idle);
    const old = from[1] === to[1] ? b : b.resting[from[1]];
    assert(old.enemies.includes(e));
    return { x, from, to, active, playerX: b.player.x, enemyX: e.x, elapsedMs: t - old.waves.left };
}
const crossings = [cross(780), cross(1170)];
assert(crossings[0].active && !crossings[1].active);
assert(crossings[0].enemyX > 780 && crossings[1].elapsedMs === 0);

function splitParty() {
    const p = createParty(793);
    const group = [1, 2, 3, 4].map((i) => addMember(p, i, '剑士'));
    const a = group[0],
        e = a.enemies[0];
    a.enemies.splice(1);
    Object.assign(e, { x: 1120, y: 160, hp: 9999, max: 9999, age: 3000, arrival: 0 });
    group.forEach((b, i) => {
        b.player = { x: 1165, y: 160 + 60 * i };
        b.front = frontKey(b.player);
        assert(playerOpen(b.world, b.player) && !safety(b));
    });
    p.fronts[a.front] = capture(a);
    const t = a.waves.left;
    tickParty(p, 50, { 1: east, 2: idle, 3: idle, 4: idle });
    const copy = restoreParty(JSON.parse(JSON.stringify(p)));
    const who = Object.values(copy.members).map((b) => b.enemies.some((m) => m.id === e.id));
    assert.deepEqual(who, [false, true, true, true]);
    assert.equal(t - copy.fronts['0,0'].waves.left, 50);
    return { who, originalElapsedMs: t - copy.fronts['0,0'].waves.left };
}
const split = splitParty();

// 来回走 20 次，检查能否借过线刷出奖励、抹掉伤势或清除毒池。
function oscillate() {
    const b = make(),
        e = b.enemies[0];
    b.front = '0,0';
    b.player = { x: 1165, y: 160 };
    b.enemies = [e];
    Object.assign(e, { x: 1090, y: 160, hp: 37, max: 90, age: 3000, arrival: 0 });
    b.waves.pools = [{ x: 1090, y: 160, id: 1, from: { x: 880, y: 160 }, left: 4000 }];
    b.pending = { id: e.id, angle: 0, left: 100 };
    let changes = 0;
    const t = b.waves.left;
    for (let i = 0; i < 40; i++) {
        const last = b.front;
        b.step(50, i % 2 ? { x: -1, y: 0 } : east);
        if (last !== b.front) changes++;
        if (!i) {
            assert.equal(b.pending, undefined);
            assert.equal(b.resting[last].waves.pools, undefined);
        }
    }
    assert.equal(changes, 40);
    assert.equal(b.enemies.filter((m) => m.id === e.id).length, 1);
    assert.equal(e.hp, 37);
    assert.equal(b.inventory.kills, 0);
    return { changes, enemyHP: e.hp, kills: b.inventory.kills, elapsedMs: t - b.waves.left };
}
const repeats = oscillate();

// 只更改纵坐标，敌人位于正前方，放大血量以保留整个取样窗口。
function seam(y) {
    const b = make(),
        e = b.enemies[0];
    Object.assign(b, { player: { x: 196, y }, started: true, enemies: [e], shield: 0 });
    Object.assign(e, { x: 227, y, hp: 9999, max: 9999, arrival: 0, age: 3000 });
    assert(playerOpen(b.world, b.player) && isWalkable(b.world, e) && !safety(b) && !baseAt(b.world, e));
    const start = b.hp;
    for (let i = 0; i < 30; i++) b.step(50, idle);
    return {
        y,
        body: frontKey(b.player),
        sole: frontKey(foot(b.player)),
        dealt: 9999 - e.hp,
        taken: start - b.hp,
    };
}
const line = 345 + FRONT_SIZE / 2;
const strip = Array.from({ length: FOOT + 1 }, (_, i) => seam(line - 1 - FOOT + i));
assert(strip[0].dealt > 0 && strip.slice(1).every((v) => v.dealt === 0 && v.taken > 0));

// 未探索时只查生成器，不修改 explored。统计每个种子是否至少有一个合格营地。
const seeds = 2048;
const control = { blocked: 0, open: 0, exampleBlocked: 0, exampleOpen: 0 };
const coverage = BIOMES.map(({ name }) => ({
    name,
    any: 0,
    sameAsHomeFront: 0,
    guaranteedBiomeRing: 0,
}));
const gaps = [];
for (let seed = 1; seed <= seeds; seed++) {
    const w = createWorld(seed);
    assert.equal(discoveredCamps(w).length, 1);
    // level-sync.test.mjs 的固定远区对照点。随机种子可能把它放进安全圈。
    const b = new Battle('剑士', seed);
    b.player = centerOf(5, 0);
    b.level = 80;
    b.inventory = createGear(true, true);
    b.ranks = [22, 0, 22];
    b.extras[2] = 20;
    const e = { ...b.enemies[0], ...b.player, x: b.player.x + 70, hp: 3000, max: 3000 };
    b.enemies = [e];
    b.pending = { id: e.id, left: 0, angle: 0 };
    const blocked = safety(b) || blockedLine(w, foot(b.player), e);
    b.act();
    assert.equal(b.effects.filter((f) => f.kind === 'hit').length, blocked ? 0 : 2);
    if (blocked) {
        control.blocked++;
        control.exampleBlocked ||= seed;
    } else {
        control.open++;
        control.exampleOpen ||= seed;
    }
    const flags = new Uint8Array(7);
    for (let x = -12; x <= 12; x++)
        for (let y = -12; y <= 12; y++) {
            const c = campAt(w, x, y);
            if (!c) continue;
            const p = safePlayer(w, { x: c.x, y: c.y - FOOT });
            const { index } = regionAt(w, p);
            if (index !== regionAt(w, c).index || baseAt(w, foot(p))?.key !== c.key || !playerOpen(w, p))
                continue;
            flags[index] |= 1;
            if (frontKey(p) === '0,0') flags[index] |= 2;
            if (Math.max(Math.abs(x), Math.abs(y)) === 2 * index) flags[index] |= 4;
        }
    flags.forEach((f, i) => {
        if (f & 1) coverage[i].any++;
        if (f & 2) coverage[i].sameAsHomeFront++;
        if (f & 4) coverage[i].guaranteedBiomeRing++;
        if (f & 1) return;
        // 只估算缺营地时是否有地形可用。未验证遗迹、机关和活动怪物。
        const r = 2 * i;
        let options = 0;
        for (let x = -r; x <= r; x++)
            for (let y = -r; y <= r; y++) {
                if (Math.max(Math.abs(x), Math.abs(y)) !== r) continue;
                const c = centerOf(x, y),
                    p = { x: c.x, y: c.y - 87 - FOOT };
                if (
                    regionAt(w, p).index === i &&
                    frontKey(p) === frontKey(foot(p)) &&
                    playerOpen(w, p) &&
                    surface(w, p.x, p.y + FOOT) === 0 &&
                    !baseAt(w, foot(p))
                )
                    options++;
            }
        gaps.push({ seed, index: i, options });
    });
}
console.log(
    JSON.stringify(
        {
            archived,
            levels,
            seats,
            loot,
            sync,
            crossings,
            split,
            repeats,
            seam: [strip[0], strip[1], strip.at(-1)],
            asymmetricSamples: strip.length - 1,
            seeds,
            coverage,
            control,
            gaps,
        },
        null,
        4,
    ),
);
