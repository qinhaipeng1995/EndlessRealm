import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scene } from './fbScenes.mjs';
import { requestService, applyService, eligible, place } from '../shared/services.ts';
import { applyPartyAction, gearPreview } from '../shared/partyActions.ts';
import {
    station,
    baseAt,
    foot,
    inside,
    registerVictory,
    updateShelter,
} from '../shared/boundaries.ts';
import { localAction, visitClock } from '../client/mini/visit.ts';
import { applyGear } from '../client/mini/gearCommand.ts';
import { MiniSave } from '../client/mini/save.ts';
import { readShop, counter, recipe, strengthen } from '../shared/workshop.ts';
import {
    restoreGear,
    bagSize,
    pieceName,
    transact,
    createGear,
    pieceStats,
} from '../shared/equipment.ts';
import { capture, frontKey, FRONT_SIZE } from '../shared/fronts.ts';
import { campAt } from '../shared/camps.ts';
import { spawnDrops } from '../shared/drops.ts';
import { fly } from '../shared/enemyProjectiles.ts';
import { addMember, createParty, tickParty, restoreParty } from '../shared/party.ts';
import { splitTraveler } from '../server/traveler.mjs';
import { Battle } from '../shared/battle.ts';
const call = (b, verb, args = {}, random = () => 0) =>
    applyService(b, requestService(b, { verb, ...args }), random);
const win = (b, ...args) => assert.equal(call(b, ...args), '');
test('A01,A03 营地按脚底，敌人、飞弹和伤害不穿入，出界不赠盾', () => {
    const b = scene(),
        c = campAt(b.world, 0, 0);
    b.player = { x: c.x, y: c.y + 112 - 28 };
    assert.ok(station(b));
    b.enemies[0].x = c.x;
    b.enemies[0].y = c.y;
    const hp = b.hp;
    b.shield = 0;
    b.step(16, { x: 0, y: 0 });
    b.takeHit(500);
    assert.equal(b.hp, hp);
    assert.ok(!b.enemies.some((e) => baseAt(b.world, e)));
    const shots = [{ x: c.x - 120, y: c.y, vx: 1000, vy: 0, left: 500, damage: 90 }];
    const damage = [0];
    fly(shots, [{ x: c.x + 120, y: c.y }], 250, damage, [], b.world);
    assert.deepEqual([shots.length, damage[0]], [0, 0]);
    b.player.y += 1;
    assert.ok(!station(b));
    assert.equal(b.shield, 0);
});
test('A03 首领跨战区丢失追击，返回仍有原波次', () => {
    const b = scene('route'),
        key = b.front;
    const old = b.enemies[0];
    old.boss = true;
    b.player = { x: 195 + FRONT_SIZE / 2 + 7, y: 345 };
    b.step(35, { x: 0, y: 0 });
    assert.notEqual(b.front, key);
    assert.ok(b.resting[key].enemies.includes(old));
    assert.ok(b.enemies.every((e) => inside(e, b.player)));
    assert.ok(!b.enemies.includes(old));
    b.player = { x: 224, y: 390 };
    b.step(20, { x: 0, y: 0 });
    assert.equal(b.wave, 3);
});
test('A04 第四波预告选择再留一波，按波间时间进入第五波', () => {
    const b = scene('boss');
    b.enemies = [];
    b.shield = 1e5;
    for (let i = 0; i < 199; i++) {
        b.step(50, { x: 0, y: 0 });
        if(b.route?.left!==undefined) assert.equal(localAction(b,{type:'postpone'},()=>true),'');
    }
    assert.equal(b.route.delayed,true);
    assert.equal(b.wave, 4);
    b.step(50, { x: 0, y: 0 });
    assert.equal(b.wave, 5);
    assert.ok(b.enemies.some((e) => e.boss && e.kind === 'king'));
});
test('A05 同级绑定、同级回退与手选出生地、满血、遗失箱导航与保护', () => {
    const b = scene('death');
    b.world.boundCamp = '2,0';
    b.revive();
    assert.equal(station(b), '2,0');
    assert.equal(b.hp, b.maxHealth);
    assert.equal(b.shield, 8000);
    assert.ok(b.world.waypoint);
    b.hp = 0;
    b.world.boundCamp = '3,9';
    b.revive();
    assert.equal(station(b), '2,0');
    b.hp = 0;
    b.revive(true);
    assert.equal(station(b), '0,0');
});
test('A06 保留升级点可换装，写入失败无变化', () => {
    const b = scene('bag');
    const p = b.inventory.items[10],
        before = structuredClone(b.inventory);
    const cmd = { action: 'toggle', id: p.id, revision: before.revision };
    assert.match(
        applyGear(b, cmd, () => false),
        /保存失败/,
    );
    assert.deepEqual(before, b.inventory);
    assert.equal(
        applyGear(b, cmd, () => true),
        '已穿戴',
    );
    assert.equal(b.points, 1);
});
test('B01 交易限位置，旧指令不可绕过，保护初始、锁定和穿戴', () => {
    const b = scene();
    const id = eligible(b)[0].id;
    for (const p of b.inventory.items.filter(
        (p) => p.id === 1 || p.locked || b.inventory.worn.includes(p.id),
    ))
        assert.ok(call(b, 'sell', { ids: [p.id] }));
    const a = requestService(b, { verb: 'sell', ids: [id] });
    b.player = { x: 221, y: 390 };
    assert.ok(applyPartyAction(b, a));
    for (const verb of ['salvage', 'enhance'])
        assert.ok(
            applyPartyAction(b, { type: 'gear', verb, id, preview: gearPreview(b.inventory, id) }),
        );
    assert.ok(call(b, 'dismantle', { ids: [id] }));
});
test('B02 B03 精灵个人掉落、限时、离圈失效，传送不带队', () => {
    const b = scene('fairy');
    assert.equal(readShop(b.inventory).shards[0], 30);
    assert.ok(station(b));
    visitClock(b, 49999);
    assert.ok(station(b));
    visitClock(b, 10001);
    assert.equal(place(b), '');
    assert.equal(b.shield, 2400);
    const c = scene('fairy');
    c.player.x += 240;
    updateShelter(c);
    c.player.x -= 240;
    assert.ok(!station(c));
    const d = scene('fairy'),
        other = scene('route');
    win(d, 'port', { destination: '0,0' });
    assert.equal(station(d), '0,0');
    assert.equal(place(other), '');
});
test('B04 B05 卖 36 金币或拆 3 精粹，防重复、失效与回滚', () => {
    for (const verb of ['sell', 'dismantle']) {
        const b = scene(),
            ids = eligible(b).map((p) => p.id);
        assert.equal(ids.length, 2);
        const a = requestService(b, { verb, ids }),
            old = JSON.stringify(b);
        assert.ok(localAction(b, a, () => false));
        assert.equal(JSON.stringify(b), old);
        assert.ok(call(b, verb, { ids: [ids[0], ids[0]] }));
        assert.equal(applyPartyAction(b, a), '');
        assert.ok(applyPartyAction(b, a));
        assert.equal(bagSize(b.inventory), 10);
        assert.equal(b.inventory.gold, verb === 'sell' ? 1716 : 1680);
        assert.equal(readShop(b.inventory).essence, verb === 'sell' ? 6 : 9);
    }
});
test('B06 稳妥、冒险掉级、恢复、转移、连续失败无加成及打磨一次', () => {
    const b = scene(),
        s = b.inventory,
        p = s.items[1],
        ids = [p.id],
        m = counter(s);
    m.essence = 100;
    s.gold = 20000;
    const read = () => b.inventory.items[1];
    assert.equal(pieceStats(p).attack, 38);
    win(b, 'strengthen', { ids }, () => 0.99);
    assert.equal(read().plus, 11);
    assert.equal(read().fail, 0);
    for (let j = 2; j <= 8; j++) {
        win(b, 'strengthen', { ids, path: 'risk' }, () => 0.99);
        assert.equal(read().plus, 10);
        assert.ok(read().recover);
        const snap = restoreGear(JSON.parse(JSON.stringify(b.inventory)));
        assert.equal(strengthen(snap.items[1]).essence, 0);
        const old = b.inventory.gold;
        win(b, 'strengthen', { ids }, () => 0.99);
        assert.equal(b.inventory.gold, old - 550);
        assert.equal(read().plus, 11);
        assert.equal(read().fail, 0);
    }
    assert.equal(strengthen(read()).odds, 1500);
    win(b, 'strengthen', { ids }, () => 0.15);
    assert.equal(read().plus,11);
    win(b, 'strengthen', { ids }, () => 0.1499);
    assert.equal(read().plus, 12);
    assert.equal(read().fail, 0);
    assert.equal(pieceStats(read()).attack, 40);
    win(b, 'polish', { ids });
    assert.equal(pieceStats(read()).attack, 41);
    assert.ok(call(b, 'polish', { ids }));
    const c = scene('fail'),
        dst = c.inventory.items[10];
    assert.ok(transact(c.inventory, 12, c.inventory.revision, dst.id, 'inherit').ok);
    assert.ok(dst.recover);
    assert.equal(dst.fail, 1);
    assert.ok(!c.inventory.items[1].recover);
});
test('B07 B08 B09 全 360 张配方的等级、甲种、品质和扣料', () => {
    for (let key = 0; key < 360; key++) {
        const b = scene(),
            r = recipe(key);
        b.inventory.gold = 5000;
        const m = counter(b.inventory);
        m.shards[r.set] = r.frags + 2;
        m.supply[r.index] = 0;
        win(b, 'buy', { key, amount: r.count });
        if (r.high) {
            assert.ok(call(b, 'forge', { key }));
            win(b, 'order', { key });
            for (const kind of ['king', 'elder', 'queen'].slice(0, r.q - 2))
                registerVictory(b, { x: 260, y: 390 }, kind);
            counter(b.inventory).shards[r.set] = r.frags + 2;
        }
        win(b, 'forge', { key });
        const p = b.inventory.items.at(-1),
            after = readShop(b.inventory);
        assert.equal(pieceName(p), r.name);
        assert.equal(p.quality, r.q);
        assert.equal(b.inventory.gold, 5000 - r.total);
        assert.equal(after.supply[r.index], 0);
        assert.equal(after.shards[r.set], 2);
        assert.equal(after.order, undefined);
        assert.equal(bagSize(restoreGear(b.inventory)), 13);
    }
});
test('B08 同阶胚不扣碎片，掉落高阶不发成品，满包和重复制作', () => {
    const b = scene('craft');
    win(b, 'forge', { key: 3, path: 'blank' });
    assert.equal(readShop(b.inventory).shards[0], 30);
    assert.equal(readShop(b.inventory).blanks[0], 0);
    const f = scene('full'),
        snapshot = JSON.stringify(f);
    assert.ok(call(f, 'forge', { key: 3 }));
    assert.equal(JSON.stringify(f), snapshot);
    const c = scene('craft');
    const a = requestService(c, { verb: 'forge', key: 3 });
    assert.equal(applyPartyAction(c, a), '');
    assert.ok(applyPartyAction(c, a));
    const receipt = spawnDrops(c.drops, c.inventory, 12, true, 190, 330, 50, () => 0.9999, 'king');
    assert.equal(receipt.pieceId, undefined);
    assert.equal(readShop(c.inventory).blanks[2], 1);
});
test('共享资产随角色，绑定随世界，单机双平台隔离和旧档兼容', () => {
    const b = scene('camp');
    win(b, 'bind');
    const { hero, visit } = splitTraveler(b);
    assert.equal(visit.world.boundCamp, '0,0');
    assert.equal(hero.inventory.workshop.essence, 6);
    const data = new Map();
    const host = { getStorageSync: (k) => data.get(k), setStorageSync: (k, v) => data.set(k, v) };
    const api = new MiniSave(host, 'wx');
    api.load();
    assert.ok(api.save(b));
    assert.equal(new MiniSave(host, 'wx').load().world.boundCamp, '0,0');
    assert.equal(new MiniSave(host, 'tt').load().world.boundCamp, undefined);
    const legacy = createGear();
    assert.equal(readShop(restoreGear(legacy)).essence, 0);
    assert.throws(() => restoreGear({ ...legacy, workshop: { ...readShop(legacy), essence: -1 } }));
});
test('四人分区、本人交易、重连保留状态', () => {
    const p = createParty(793);
    for (let i = 1; i <= 4; i++) {
        const b = addMember(p, i, '剑士');
        const seed = scene();
        b.inventory = seed.inventory;
        b.level = 12;
        b.player = { x: i === 1 ? 94 : i * 1400, y: i === 1 ? 213 : 350 };
    }
    const k = p.members[1];
    win(k, 'bind');
    win(k, 'sell', { ids: eligible(k).map((t) => t.id) });
    tickParty(p, 250, Object.fromEntries([1, 2, 3, 4].map((i) => [i, { x: 0, y: 0 }])));
    const copy = restoreParty(JSON.parse(JSON.stringify(p)));
    for (const b of Object.values(copy.members)) assert.equal(b.front, frontKey(b.player));
    assert.equal(copy.members[1].world.boundCamp, '0,0');
    assert.equal(copy.members[1].inventory.gold, 1716);
    assert.equal(copy.members[2].inventory.gold, 1680);
});
test('实战击杀触发精灵，个人装备胚与碎片随本人保留，不重复入账', (t) => {
    t.mock.method(Math, 'random', () => 0.9999);
    const b = scene('route');
    b.wave = b.waves.wave = 5;
    b.waves.phase = 'boss';
    b.enemies.length = 1;
    Object.assign(b.enemies[0], {
        kind: 'king',
        x: b.player.x + 35,
        y: b.player.y,
        boss: true,
        elite: true,
        hp: 1,
        max: 100,
        cooldown: 5000,
    });
    b.ranks[0] = 3;
    for (let i = 0; i < 50 && !b.world.spirit; i++) b.step(50, { x: 0, y: 0 });
    assert.equal(b.world.spirit.kind, 'king');
    assert.ok(station(b));
    assert.equal(readShop(b.inventory).blanks[2], 1);
    assert.equal(readShop(b.inventory).shards[0], 30);
    for (let i = 0; i < 10; i++) b.step(50, { x: 0, y: 0 });
    assert.equal(readShop(b.inventory).blanks[2], 1);
    assert.equal(readShop(b.inventory).shards[0], 30);
});
test('精灵失败与重试，过期回营，双击传送不重复移动', () => {
    const b = scene('fairy');
    const c = requestService(b, { verb: 'port', destination: '0,0' }),
        before = JSON.stringify(b);
    assert.ok(localAction(b, c, () => false));
    assert.equal(JSON.stringify(b), before);
    assert.equal(
        localAction(b, c, () => true),
        '',
    );
    assert.equal(station(b), '0,0');
    assert.ok(applyPartyAction(b, c));
    const d = scene('fairy'),
        a = requestService(d, { verb: 'sell', ids: [eligible(d)[0].id] });
    visitClock(d, 60001);
    assert.ok(applyPartyAction(d, a));
    assert.equal(d.inventory.gold, 1680);
});

test('正式强化逐档边界，兼容旧档四连败，失败始终按基础概率判定', () => {
    const rates = [100,100,100,100,100,70,60,50,40,30,22,15,10,7,5];
    for (const [level, rate] of rates.entries()) {
        const b = scene();
        b.inventory.items[1].plus = level;
        b.inventory.items[1].fail = level < 5 ? 0 : 4;
        b.inventory.gold = 20000;
        counter(b.inventory).essence = 100;
        b.inventory = restoreGear(JSON.parse(JSON.stringify(b.inventory)));
        const read = () => b.inventory.items[1], ids = [read().id];
        if (rate < 100) {
            for (let n = 0; n < 6; n++) {
                const before = b.inventory.gold, mats = readShop(b.inventory).essence;
                const quote = strengthen(read());
                assert.equal(quote.odds, rate * 100);
                win(b, 'strengthen', { ids }, () => rate / 100);
                assert.equal(read().plus, level);
                assert.equal(read().fail, 0);
                assert.equal(b.inventory.gold, before - quote.gold);
                assert.equal(readShop(b.inventory).essence, mats - quote.essence);
                b.inventory = restoreGear(JSON.parse(JSON.stringify(b.inventory)));
            }
        }
        win(b, 'strengthen', { ids }, () => (rate * 100 - 1) / 10000);
        assert.equal(read().plus, level + 1);
        assert.equal(read().fail, 0);
        if (level === 14) assert.match(call(b, 'strengthen', { ids }), /满级/);
    }
});
