import {legacyDrop} from './fbFixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import {
    createParty,
    addMember,
    restoreParty,
    tickParty,
} from '../shared/party.ts';
import { createGear, awardGear, bagSize } from '../shared/equipment.ts';
import {
    bossDrops,
    visibleDrops,
    tickDrops,
    restoreDrops,
    nearbyDrops,
} from '../shared/drops.ts';
import { enterTraveler, splitTraveler } from '../server/traveler.mjs';
import { centerOf } from '../shared/world.ts';
import { Spoils } from '../client/mini/spoils.ts';
import { GEAR } from '../configs/equipment.ts';

const roundtrip = (state) => JSON.parse(JSON.stringify(state));
const receipt = (b) => b.effects.find((f) => f.kind === 'bounty')?.receipt;

test('四人同击首领，分别结算一次，拾取只移除本人掉落，读档不重发', (t) => {
    // 固定在成品档的掉落区间，单独覆盖个人拾取。高阶掉胚由 FB01 专项验证。
    t.mock.method(Math,'random',()=>0.84);
    const room = createParty(2026);
    const inputs = {};
    for (let i = 1; i <= 4; i++) {
        const b = addMember(room, i, i % 2 ? '法师' : '剑士');
        b.wave = b.waves.wave = 10;
        b.waves.phase = 'boss';
        b.level = 12;
        b.ranks[0] = 3;
        b.inventory = createGear(true, true);
        b.player = { x: 195, y: 345 };
        inputs[i] = { x: 0, y: 0 };
    }
    const mobs = room.members[1].enemies;
    mobs.length = 1;
    Object.assign(mobs[0], {
        kind: 'elder',
        boss: true,
        elite: true,
        hp: 1,
        max: 500,
        x: 195,
        y: 226,
        cooldown: 1000,
    });
    tickParty(room, 50, inputs);
    for (const b of Object.values(room.members)) {
        const r = receipt(b);
        assert.equal(r.source, 'elder');
        assert.equal(b.bossRecords.elder.count, 1);
        assert.equal(b.bossRecords.elder.qualities[r.quality], 1);
        assert.deepEqual([r.gold, r.stones, r.pieceId], [120, 5, 2]);
        assert.equal(b.inventory.cards[r.card], 1);
        assert.equal(b.inventory.kills, 1);
        const d = bossDrops(b.drops).get(r.pieceId);
        assert.equal(d.boss, 'elder');
        assert.ok(d.piece.quality >= GEAR.bossFloor);
    }
    const next = restoreParty(roundtrip(room));
    next.members[2].player = { x: 195, y: 226 };
    tickParty(next, 500, inputs);
    for (const [seat, b] of Object.entries(next.members)) {
        assert.equal(b.inventory.kills, 1);
        assert.equal(b.bossRecords.elder.count, 1);
        assert.equal(bossDrops(b.drops).size, seat === '2' ? 0 : 1);
        assert.equal(b.inventory.items.length, seat === '2' ? 2 : 1);
    }
});
test('首领装备可跨视野定位，未探索和普通远处掉落不进入快照，换世界后留在原地', () => {
    const a = createParty(2026),
        c = createParty(22);
    const b = enterTraveler(a, 1, '剑士');
    b.inventory = createGear(true, true);
    const at = centerOf(-6, 1);
    const index = bossDrops(b.drops);
    legacyDrop(
        b.drops,
        b.inventory,
        10,
        true,
        at.x,
        at.y,
        9,
        () => 0.9999,
        'queen',
    );
    legacyDrop(b.drops, b.inventory, 10, false, at.x, at.y, 1, () => 0);
    assert.equal(index.size, 1);
    assert.equal(bossDrops(visibleDrops(b.drops, b.player, b.world)).size, 0);
    b.world.explored['-6,1'] = true;
    const snap = visibleDrops(b.drops, b.player, b.world);
    assert.equal(nearbyDrops(snap, at).length, 1);
    assert.equal(bossDrops(roundtrip(snap)).get(2).boss, 'queen');
    const { hero, visit } = roundtrip(splitTraveler(b));
    delete a.members[1];
    const other = enterTraveler(c, 1, '剑士', hero);
    assert.equal(bossDrops(other.drops).size, 0);
    const back = enterTraveler(
        a,
        1,
        '剑士',
        roundtrip(splitTraveler(other)).hero,
        visit,
    );
    assert.equal(bossDrops(back.drops).get(2).piece.quality, 5);
});
test('满包可照常收经验，跨格吸附后重载只领取一次，旧档不伪造来源', () => {
    const b = new Battle();
    for (let i = 0; i < 40; i++) awardGear(b.inventory, 10, true, () => 0);
    const d = b.drops;
    const r = legacyDrop(
        d,
        b.inventory,
        10,
        true,
        171,
        345,
        9,
        () => 0.99,
        'king',
    );
    const p = { x: 125, y: 345 };
    assert.equal(tickDrops(d, b.inventory, p, 50).xp, 0);
    assert.equal(tickDrops(d, b.inventory, p, 50).xp, 9);
    assert.equal(bossDrops(d).get(r.pieceId).x, 171);
    b.inventory.worn[0] = 1;
    tickDrops(d, b.inventory, p, 50);
    assert.ok(bossDrops(d).get(r.pieceId).x < 160);
    const restored = restoreDrops(roundtrip(d), b.inventory);
    const index = bossDrops(restored);
    const raw = roundtrip(d);
    delete nearbyDrops(raw, p)[0].boss;
    assert.equal(bossDrops(restoreDrops(raw, b.inventory)).size, 0);
    assert.deepEqual(tickDrops(restored, b.inventory, p, 50).picked, [
        r.pieceId,
    ]);
    assert.equal(index.size, 0);
    assert.equal(bagSize(b.inventory), 40);
    assert.deepEqual(tickDrops(restored, b.inventory, p, 50).picked, []);
});
test('回执受遮挡时保留，吸附后改为背包，重连旧事件不重播', () => {
    const b = new Battle('法师', 2026);
    b.level = 12;
    b.started = true;
    b.timer = 100;
    const ui = new Spoils();
    ui.observe(b, true, 0);
    b.timer += 50;
    const r = legacyDrop(
        b.drops,
        b.inventory,
        12,
        true,
        245,
        345,
        9,
        () => 0,
        'king',
    );
    b.effects.push({ kind: 'bounty', time: 0, receipt: r });
    assert.equal(ui.observe(b, false, 50), true);
    ui.show(false);
    b.timer += 9000;
    b.effects = [];
    ui.observe(b, false, 9000);
    ui.show(true);
    assert.ok(ui.hit(195, 496));
    b.settle(150, 1);
    ui.observe(b, false, 150);
    assert.deepEqual(ui.open(), { action: 'bag', pieceId: r.pieceId });
    b.effects.push({ kind: 'bounty', time: 200, receipt: r });
    ui.observe(b, true, 0);
    ui.observe(b, false, 0);
    ui.show(true);
    assert.equal(ui.visible, false);
});
