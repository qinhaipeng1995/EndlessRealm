import test from 'node:test';
import assert from 'node:assert/strict';
import { NEARBY as N } from '../configs/hazards.ts';
import {
    quota,
    rollDanger,
    advanceGround,
    visibleHazard,
    migrateGround,
} from '../shared/hazards.ts';
import { centerOf, createWorld, regionAt } from '../shared/world.ts';
import { foot } from '../shared/boundaries.ts';
import { surface, riverIndex, riverX } from '../shared/navigation.ts';
import { example } from './cScenes.mjs';
import { maintenance, wearFor } from '../shared/upkeep.ts';
import {
    gearStats,
    pieceStats,
    restoreGear,
    transact,
    salvagePreview,
} from '../shared/equipment.ts';
import { recommend, recycleList } from '../shared/loadout.ts';
import { requestService, applyService } from '../shared/services.ts';
import { readShop, counter } from '../shared/workshop.ts';
import { MiniSave } from '../client/mini/save.ts';
import { localAction } from '../client/mini/visit.ts';
import { TERRAIN_DANGER as C } from '../configs/hazards.ts';
import { planRoute } from '../shared/route.ts';
import { createParty, addMember, tickParty, restoreParty } from '../shared/party.ts';
import { capture } from '../shared/fronts.ts';
const stay = { x: 0, y: 0 },
    right = { x: 1, y: 0 };
function target(b) {
    return b.waves.ground.find((t) => Math.hypot(t.x - b.player.x, t.y - b.player.y) < 200);
}
function enter(b, x = 0) {
    const t = target(b);
    b.stepFrom = foot(b.player);
    b.player = { x: t.x + x, y: t.y - 28 };
    advanceGround([b], 1);
    return t;
}
function clock(b, ms) {
    advanceGround([b], ms);
    b.takeHit(0);
}
test('R3 · 六区权重、暗点限额、地形、近身距离与可复现性', () => {
    const hist = {};
    let placed = 0,
        hidden = 0,
        full = 0,
        sites = 0;
    const all = [
        [],
        ['mud', 'spike'],
        ['spike', 'rock'],
        ['ice', 'rock'],
        ['vent', 'lava', 'rock'],
        ['rock', 'spike'],
        ['spike', 'ice', 'rock', 'mud', 'vent', 'lava'],
    ];
    for (let i = 1; i <= 6; i++) {
        const counts = {};
        for (let n = 0; n < 10000; n++) {
            const k = rollDanger(i, n);
            counts[k] = (counts[k] ?? 0) + 1;
        }
        assert.deepEqual(Object.keys(counts).sort(), all[i].slice().sort());
        if (i === 4) assert.deepEqual(counts, { vent: 4500, lava: 3500, rock: 2000 });
    }
    for (let seed = 1; seed <= 20; seed++) {
        const b = example('care');
        b.enemies = [];
        for (let x = -6; x <= 6; x++)
            for (let y = -6; y <= 6; y++) {
                b.world = createWorld(seed);
                b.player = centerOf(x * 2, y * 2);
                b.player.y -= 28;
                const p = foot(b.player),
                    i = regionAt(b.world, p).index;
                delete b.waves.ground;
                delete b.waves.renewal;
                advanceGround([b], 10);
                const ts = b.waves.ground;
                assert.ok(
                    ts.length <= quota(b.world, p) &&
                        ts.filter((t) => t.hidden).length <= N.zones[i][2],
                );
                if (i) {
                    sites++;
                    full += Number(ts.length === quota(b.world, p));
                }
                for (const t of ts) {
                    const d = Math.hypot(t.x - p.x, t.y - p.y);
                    assert.ok(d >= 110 && d <= 260);
                    assert.ok(all[i].includes(t.kind));
                    assert.equal(regionAt(b.world, t).index, i);
                    assert.equal(surface(b.world, t.x, t.y), 0);
                    assert.ok(ts.every((v) => v === t || Math.hypot(v.x - t.x, v.y - t.y) >= 140));
                    if (t.hidden) {
                        assert.ok(!visibleHazard(t));
                        hidden++;
                    } else assert.equal(t.appear, 790);
                    placed++;
                    hist[t.kind] = (hist[t.kind] ?? 0) + 1;
                }
                delete b.waves.ground;
                delete b.waves.renewal;
                advanceGround([b], 10);
                assert.deepEqual(ts, b.waves.ground);
            }
    }
    console.log({ placed, hidden, full, sites, hist });
    assert.ok(placed > 250 && hidden > 10 && Object.keys(hist).length === 6);
});
test('R3 · 等待 3～6 秒，在移动后的最新位置补一个，30 秒内旧点不复用', () => {
    for (const k of ['spike', 'ice', 'rock', 'vent', 'plate', 'lava', 'mud']) {
        const b = example(k),
            t = target(b),
            start = { ...t };
        b.waves.renewal.retry = 30000;
        t.left = 1;
        enter(b);
        b.player.y += 80;
        for (let i = 0; i < 50 && t.phase !== 'spent'; i++) clock(b, 50);
        assert.equal(t.phase, 'spent', k);
        assert.ok(t.wait >= 3000 && t.wait <= 6000);
        b.player.x += 75;
        clock(b, t.wait - 1);
        assert.equal(b.waves.ground[0], t);
        for (let i = 0; i < 8 && b.waves.ground[0] === t; i++) clock(b, i ? 750 : 1);
        assert.equal(b.waves.ground.length, 1);
        const q = b.waves.ground[0];
        assert.notEqual(q, t, k);
        const d = Math.hypot(q.x - b.player.x, q.y - b.player.y - 28);
        assert.ok(d >= 110 && d <= 260 && Math.hypot(q.x - start.x, q.y - start.y) >= 80);
        assert.ok(b.waves.renewal.retired.length === 1);
    }
});
test('R3 · 持续地形多人共用，最后一人离开才消耗，首领警告暂停补位', () => {
    const b = example('lava'),
        other = example('lava'),
        t = target(b);
    b.combatSeat = 1;
    other.combatSeat = 2;
    other.waves = b.waves;
    for (const p of [b, other]) p.player.x = t.x;
    function tick(ms) {
        advanceGround([b, other], ms);
    }
    tick(50);
    b.player.x -= 75;
    tick(9000);
    assert.equal(t.wait, undefined);
    other.player.x += 70;
    tick(10);
    tick(N.fade);
    const delay = t.wait;
    assert.ok(delay >= 3000);
    assert.equal(b.waves.renewal.retired.length, 1);
    b.enemies = [
        {
            x: t.x + 300,
            y: t.y + 300,
            hp: 8,
            boss: true,
            warning: { ...t, radius: 78, type: 'slam' },
        },
    ];
    tick(7000);
    assert.equal(t.wait, delay);
    b.enemies = [];
    tick(delay);
    assert.equal(b.waves.ground.length, 1);
    assert.notEqual(b.waves.ground[0], t);
});
test('R3 · 等待存档可恢复且不因普通补位越过倒计时', () => {
    const b = example('spike'),
        t = enter(b);
    clock(b, 900);
    clock(b, 600);
    const delay = t.wait;
    clock(b, 1111);
    const store = new MiniSave(
        { getStorageSync: () => JSON.stringify({ battle: b, version: 1, platform: 'wx' }) },
        'wx',
    );
    const other = store.load();
    assert.ok(store.restored);
    assert.equal(other.waves.ground[0].wait, delay - 1111);
    other.waves.renewal.retry = 0;
    clock(other, 30);
    assert.ok(other.waves.ground.length <= quota(other.world, foot(other.player)));
    assert.ok(other.waves.ground[0].wait > 0);
});
test('C · 旧版探索和存档落点不投放，缺省新数值能恢复', () => {
    const b = example('spike'),
        t = target(b),
        r = regionAt(b.world, t),
        before = t.x;
    delete b.world.ground;
    delete b.waves.ground;
    for (const k of ['chillMs', 'lavaMs', 'groundHit', 'noteMs']) delete b[k];
    const save = new MiniSave(
        { getStorageSync: () => JSON.stringify({ battle: b, version: 1, platform: 'wx' }) },
        'wx',
    );
    const old = save.load();
    assert.ok(save.restored);
    assert.ok(migrateGround(old.world).skip[r.cx + ',' + r.cy]);
    old.step(30, stay);
    assert.ok(!old.waves.ground.some((u) => u.x === before && u.y === t.y));
});
for (const key of ['spike', 'rock', 'ice']) {
    test('C · 暗' + key + ' 不泄露、全时预警、一次命中与失效', () => {
        const b = example(key),
            t = target(b),
            r = C.rules[key],
            hp = b.hp;
        clock(b, 10000);
        assert.ok(!visibleHazard(t) && !b.world.danger?.some((q) => q.x === t.x && q.y === t.y));
        enter(b);
        assert.equal(t.phase, 'warn');
        assert.ok(Number.isFinite(b.exitAngle));
        assert.ok(b.world.danger.some((q) => q.x === t.x && q.y === t.y));
        clock(b, r.warn - 1);
        assert.equal(b.hp, hp);
        assert.equal(b.chillMs, 0);
        clock(b, 1);
        assert.equal(t.phase, 'active');
        const expected = hp - Math.round((hp * r.loss) / 100);
        assert.equal(b.hp, expected);
        if (key === 'ice') assert.equal(b.chillMs, 1200);
        b.hurt = 0;
        clock(b, r.active - 1);
        assert.equal(b.hp, expected);
        clock(b, 1);
        assert.equal(t.phase, 'spent');
        assert.ok(!visibleHazard(t));
        clock(b, 8000);
        assert.equal(b.hp, expected);
        assert.equal(b.chillMs, 0);
    });
    test('C · 暗' + key + ' 擦边、受保护、非移动和及时撤离', () => {
        const b = example(key),
            t = target(b),
            hp = b.hp;
        b.shield = 5000;
        enter(b);
        assert.equal(t.phase, 'idle');
        b.shield = 0;
        clock(b, 40);
        assert.equal(t.phase, 'idle');
        b.player.x -= 70;
        b.stepFrom = { x: t.x + 50, y: t.y + 74 };
        clock(b, 20);
        assert.equal(t.phase, 'idle');
        enter(b, 36);
        assert.equal(t.phase, 'warn');
        b.player.x += 105;
        clock(b, 1200);
        clock(b, 600);
        assert.equal(t.phase, 'spent');
        assert.equal(b.hp, hp);
        assert.equal(b.chillMs, 0);
    });
}
test('C · 实际行走、跨帧踩线、预警冲突、退路封堵', () => {
    const b = example('spike'),
        t = target(b);
    b.step(560, right);
    assert.equal(t.phase, 'warn');
    b.enemies = [{ ...t, hp: 9, warning: { ...t, type: 'slam', radius: 110 } }];
    clock(b, 900);
    assert.equal(t.phase, 'spent');
    assert.equal(b.hp, b.maxHealth);
    const c = example('rock'),
        q = target(c);
    c.staggerMs = 900;
    enter(c);
    assert.equal(q.phase, 'spent');
    const d = example('ice'),
        u = target(d);
    d.world.spirit = { ...u, until: d.timer + 9000 };
    enter(d);
    assert.notEqual(u.phase, 'warn');
});
test('C · 明刺、喷口无人时原地循环，使用后只替换一次', () => {
    for (const k of ['plate', 'vent']) {
        const b = example(k),
            t = target(b),
            r = C.rules[t.kind],
            hp = b.hp;
        t.left = 1;
        clock(b, 1);
        clock(b, r.warn);
        clock(b, r.active);
        assert.equal(t.phase, 'idle');
        assert.equal(t.left, 6000 - r.warn - r.active);
        t.left = 1;
        enter(b);
        assert.equal(t.phase, 'warn');
        clock(b, r.warn - 1);
        assert.equal(b.hp, hp);
        clock(b, 1);
        const diff = hp - b.hp;
        assert.equal(diff, Math.round(0.06 * hp));
        b.hurt = 0;
        clock(b, r.active);
        assert.equal(b.hp, hp - diff);
        assert.equal(t.phase, 'spent');
        assert.ok(t.wait >= 3000);
    }
});
test('C · 岩浆 800/1000、离开重计，沼泽和薄冰不叠乘', () => {
    const b = example('lava'),
        hp = b.hp,
        d = Math.round(0.04 * hp);
    enter(b);
    clock(b, 798);
    assert.equal(b.hp, hp);
    clock(b, 1);
    assert.equal(b.hp, hp - d);
    b.hurt = 0;
    clock(b, 999);
    assert.equal(b.hp, hp - d);
    clock(b, 1);
    assert.equal(b.hp, hp - 2 * d);
    b.player.x -= 95;
    clock(b, 20);
    assert.equal(b.lavaMs, 0);
    const c = example('mud');
    enter(c);
    assert.ok(c.inMud);
    c.chillMs = 300;
    const x = c.player.x;
    c.step(100, right);
    assert.ok(Math.abs(c.player.x - x - c.moveSpeed * 0.08) < 0.01);
    c.player.x += 90;
    clock(c, 201);
    assert.ok(!c.inMud && !c.chillMs);
});
test('C · 导航避开已知危险，不预知暗点', () => {
    const b = example('spike'),
        t = target(b),
        p = { ...b.player },
        goal = { ...p, x: t.x + 78 };
    assert.equal(planRoute(b.world, p, goal).length, 1);
    enter(b);
    const path = planRoute(b.world, p, goal);
    assert.ok(path.length > 1 && path.every((q) => Math.hypot(q.x - t.x, q.y + 28 - t.y) > 36));
});
test('C · 四人战区共享一次揭示，迟到者免判，重载不再武装', () => {
    const b = example('spike'),
        p = createParty(b.world.seed),
        t = target(b);
    for (let seat = 1; seat <= 4; seat++) {
        const peer = addMember(p, seat, '剑士');
        peer.player = { x: t.x - 24, y: t.y - 28 };
        peer.front = b.front;
        peer.hp = peer.maxHealth;
        peer.started = true;
        peer.world = b.world;
        peer.wave = b.wave;
        peer.waves = b.waves;
        peer.enemies = [];
    }
    p.fronts[b.front] = capture(b);
    tickParty(p, 50, { 1: right, 2: right, 3: right });
    assert.equal(t.phase, 'warn');
    assert.equal(t.warned, 14);
    tickParty(p, 920, { 1: stay, 2: stay, 3: stay, 4: stay });
    for (const [k, v] of Object.entries(p.members)) assert.equal(v.hp === v.maxHealth, k === '4');
    tickParty(p, 600, { 1: stay, 2: stay, 3: stay, 4: stay });
    const saved = restoreParty(JSON.parse(JSON.stringify(p)));
    assert.equal(target(saved.members[4]).phase, 'spent');
});
test('C · 45→36→0，初始接替，保持原件和装备保护', () => {
    const b = example('care'),
        s = b.inventory,
        p = s.items[1];
    delete p.used;
    delete p.usedMs;
    assert.equal(pieceStats(p).attack, 45);
    s.swaps = [{ slot: 0, old: s.items[10].id, current: p.id }];
    assert.equal(wearFor(s, 2399999), '');
    assert.equal(maintenance(p).dur, 21);
    assert.match(wearFor(s, 1), /20/);
    wearFor(s, 600000);
    assert.equal(pieceStats(p).attack, 36);
    wearFor(s, 1500000);
    assert.equal(maintenance(p).extra, 50);
    assert.equal(s.worn[0], p.id);
    wearFor(s, 30000);
    assert.equal(s.worn[0], 1);
    assert.equal(pieceStats(s.items[0]).attack, 12);
    assert.equal(pieceStats(p).attack, 0);
    assert.ok(s.swaps.length && s.items.includes(p));
    assert.ok(!transact(s, 20, s.revision, p.id, 'toggle').ok);
    assert.ok(!recommend(s, 20, b.job, 'balanced').includes(p.id));
    assert.ok(!recycleList(s, 20, b.job, false, -1).includes(p) && !salvagePreview(s).includes(p));
    assert.deepEqual(restoreGear(s), s);
    wearFor(s, 9999999);
    assert.equal(maintenance(s.items[0]).dur, 100);
    assert.equal(gearStats(s).attack, b.stats.attack);
});
test('C · 战斗计时按原件，不给闲置跑图或安全区计费', () => {
    const b = example('care'),
        p = b.inventory.items[1];
    b.step(30000, stay);
    assert.equal(p.used, 125);
    const c = example('spike');
    c.step(250, stay);
    assert.equal(c.inventory.items[1].usedMs, undefined);
    const d = example('low');
    for (let i = 0; i < 12; i++) d.step(50, stay);
    assert.equal(d.inventory.items[1].used, 80);
    assert.throws(() => restoreGear({ ...b.inventory, items: [{ ...p, used: 152 }] }));
});
test('C · 营地修理和精灵重铸一次扣费，写入失败不动资产', () => {
    for (const [key, verb, fee, n] of [
        ['care', 'repair', 125, 0],
        ['fairy', 'recast', 200, 2],
    ]) {
        const b = example(key),
            s = structuredClone(b.inventory),
            p = s.items[1];
        const cmd = requestService(b, { verb, ids: [p.id] });
        assert.match(
            localAction(b, cmd, () => false),
            /失败/,
        );
        assert.deepEqual(b.inventory, s);
        assert.equal(
            localAction(b, cmd, () => true),
            '',
        );
        assert.ok(applyService(b, cmd));
        assert.equal(b.inventory.gold, s.gold - fee);
        assert.equal(readShop(b.inventory).supply[0], readShop(s).supply[0] - n);
        delete p.used;
        delete p.usedMs;
        assert.deepEqual(b.inventory.items[1], p);
        assert.equal(b.inventory.worn[0], n ? 1 : p.id);
    }
});
test('C · 报废保护、资源差额和失效报价均无副作用', () => {
    const b = example('poor'),
        s = b.inventory,
        p = s.items[1];
    for (const verb of ['sell', 'repair', 'recast', 'strengthen']) {
        const before = structuredClone(s);
        assert.ok(applyService(b, requestService(b, { verb, ids: [p.id] })));
        assert.deepEqual(b.inventory, before);
    }
    s.gold = 999;
    const a = requestService(b, { verb: 'recast', ids: [p.id] });
    assert.match(applyService(b, a), /握芯/);
    counter(s).supply[0]++;
    assert.ok(applyService(b, a));
    assert.equal(s.gold, 999);
});
test('C · 硬直、保护和同帧择高，缺少提示能力不触发', () => {
    const b = example('spike'),
        t = target(b),
        hp = b.hp;
    b.groundReady = false;
    enter(b);
    assert.equal(t.phase, 'idle');
    b.groundReady = true;
    b.player.x -= 90;
    enter(b);
    b.shield = 2000;
    clock(b, 900);
    assert.equal(b.hp, hp);
    b.shield = 0;
    clock(b, 50);
    assert.equal(b.hp, hp);
    const d = example('spike');
    enter(d);
    advanceGround([d], 900);
    d.takeHit(1);
    assert.equal(d.hp, d.maxHealth - Math.round(d.maxHealth * 0.06));
    const e = example('spike');
    enter(e);
    e.hurt = 501;
    clock(e, 900);
    assert.equal(e.hp, e.maxHealth);
    const f = example('ice');
    f.world.ground.version = 999;
    enter(f);
    assert.equal(target(f).phase, 'idle');
});
test('C · 旧档满包且无初始件仍可保存，原位停用不丢件', () => {
    const b = example('limit'),
        s = b.inventory;
    s.items.shift();
    while (s.items.length < 48) s.items.push({ ...s.items[2], id: s.next++ });
    const p = s.items[0];
    wearFor(s, 1000);
    assert.ok(maintenance(p).broken);
    assert.equal(s.items.length, 48);
    assert.equal(s.worn[0], p.id);
    assert.equal(pieceStats(p).attack, 0);
    assert.deepEqual(restoreGear(s), s);
});
test('C · 暗机关预警中读档保留剩余时间，非法阶段走坏档保护', () => {
    const b = example('spike'),
        t = enter(b);
    clock(b, 500);
    const store = new MiniSave(
        { getStorageSync: () => JSON.stringify({ battle: b, version: 1, platform: 'wx' }) },
        'wx',
    );
    const old = store.load();
    assert.ok(store.restored);
    assert.equal(target(old).left, 400);
    clock(old, 400);
    assert.equal(target(old).phase, 'active');
    t.phase = '?';
    store.load();
    assert.ok(!store.writable);
});
