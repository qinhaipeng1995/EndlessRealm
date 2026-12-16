import test from 'node:test';
import assert from 'node:assert/strict';
import { createParty, addMember } from '../shared/party.ts';
import { awardGear, reserveSword } from '../shared/equipment.ts';
import { spawnDrops, nearbyDrops } from '../shared/drops.ts';
import { onDeath, recover } from '../shared/lost.ts';
import { splitTraveler, enterTraveler } from '../server/traveler.mjs';

function room(seed) {
    const p = createParty(seed);
    const base = addMember(createParty(seed), 1, '剑士');
    base.wave = seed;
    base.world.explored[seed + ',0'] = true;
    p.members[0] = base;
    return p;
}
const roundtrip = (state) => JSON.parse(JSON.stringify(state));

test('连续百次跨世界保留技能、穿戴、血量和技能冷却，地面与任务仅本地可见', () => {
    const a = room(12),
        b = room(27);
    let active = enterTraveler(a, 1, '法师');
    Object.assign(active, {
        level: 35,
        points: 2,
        job: '星界召唤师',
        hp: 23,
        shield: 750,
        energy: 90,
        awakened: 100,
        pulse: 11,
        attack: 160,
        fire: 150,
        bolt: 290,
        hurt: 170,
        iceReady: 5200,
        timer: 4500,
        companion: 130,
        moon: -160,
        frost: 2,
        pending: { id: 2, left: 10, angle: 1 },
        field: { x: 71, y: 75, pulses: 2, next: 4900 },
    });
    active.ranks[1] = 4;
    active.extras[2] = 3;
    active.world.nextProtection = 30000;
    active.world.claimed = { '5,0': true };
    active.world.patrol = { home: '0,0', stage: 1, kills: 2 };
    active.player = { x: 123, y: 456 };
    for (let i = 0; i < 12; i++) awardGear(active.inventory, 35, true, () => 0);
    active.inventory.worn[0] = 1;
    active.inventory.items[0].uid = 'starter';
    spawnDrops(active.drops, active.inventory, 35, true, 120, 450, 12, () => 0);
    const groundId = active.inventory.next - 1;
    onDeath(active.lost, active.inventory, active.player, () => 0);
    active.lost.deathMessage = null;
    assert.ok(active.lost.chests[0].items.length);
    const visits = new Map();
    let current = a;
    for (let i = 0; i < 100; i++) {
        const { hero, visit } = roundtrip(splitTraveler(active));
        visits.set(current, visit);
        delete current.members[1];
        current = current === a ? b : a;
        active = enterTraveler(current, 1, '法师', hero, visits.get(current));
        assert.equal(active, current.members[1]);
        assert.equal(active.wave, current.seed);
        assert.equal(active.world.explored, current.members[0].world.explored);
        assert.equal(active.enemies, current.members[0].enemies);
        assert.equal(active.waves, current.members[0].waves);
        assert.equal(active.pending, undefined);
        assert.equal(active.field, undefined);
        assert.deepEqual(splitTraveler(active).hero, hero);
        if (current === b) {
            assert.equal(active.world.patrol, undefined);
            assert.equal(active.world.claimed, undefined);
            assert.deepEqual(active.player, b.members[0].player);
            assert.equal(active.lost.chests.length, 0);
            assert.equal(nearbyDrops(active.drops, active.player).length, 0);
            if (i === 0) {
                awardGear(active.inventory, 35, true, () => 0);
                assert.equal(active.inventory.items.at(-1).id, groundId + 1);
            }
        } else {
            assert.deepEqual(active.player, { x: 123, y: 456 });
            assert.equal(active.world.patrol.kills, 2);
            assert.equal(active.world.claimed['5,0'], true);
            assert.equal(active.lost.chests.length, 1);
            assert.equal(
                nearbyDrops(active.drops, active.player).find((d) => d.piece)
                    .piece.id,
                groundId,
            );
        }
    }
    recover(active.lost, active.inventory, active.player);
    assert.equal(active.inventory.items.length, 13);
    assert.equal(new Set(active.inventory.items.map((p) => p.id)).size, 13);
    assert.equal(active.inventory.worn[0], 1);
    assert.equal(active.inventory.items[0].uid, 'starter');
});

test('快照与重入相互独立，救援不可继承已断开的读条，倒地计时保留', () => {
    const p = room(8);
    const original = enterTraveler(p, 1, '剑士');
    Object.assign(original, {
        hp: 0,
        downMs: 12850,
        rescuerSeat: 2,
        rescueMs: 1100,
    });
    const { hero, visit } = splitTraveler(original);
    assert.ok(
        !(
            'explored' in visit.world ||
            'inventory' in visit ||
            'player' in hero
        ),
    );
    original.player.x++;
    original.inventory.gold++;
    const restored = enterTraveler(p, 2, '剑士', hero, visit);
    assert.equal(restored.downMs, 12850);
    assert.equal(restored.hp, 0);
    assert.equal(restored.rescueMs, 0);
    assert.equal(restored.rescuerSeat, 0);
    assert.equal(restored.inventory.gold, 0);
    restored.inventory.gold = 4;
    restored.player.x++;
    assert.equal(hero.inventory.gold, 0);
    assert.notEqual(visit.player.x, restored.player.x);
});

test('旧装备布尔标记和缺少角色的世界记录迁移，初始武器不会重复创建', () => {
    const p = room(5);
    const old = enterTraveler(p, 1, '剑士', { gear: true, equipped: true });
    assert.equal(old.inventory.worn[0], 1);
    spawnDrops(old.drops, old.inventory, 30, true, 190, 330, 0, () => 0);
    const { visit } = splitTraveler(old);
    const b = enterTraveler(p, 2, '剑士', undefined, visit);
    assert.equal(b.inventory.next, 3);
    assert.equal(reserveSword(b.inventory).id, 1);
    assert.equal(reserveSword(b.inventory), undefined);
});

test('世界不符、重复实例、未知版本及占用席位都不会覆盖已有成员', () => {
    const p = room(3);
    const b = enterTraveler(p, 1, '剑士');
    awardGear(b.inventory, 35, true, () => 0);
    b.inventory.items[0].uid = 'A';
    spawnDrops(b.drops, b.inventory, 35, true, 195, 345, 0, () => 0);
    nearbyDrops(b.drops, b.player)[0].piece.uid = 'A';
    const { hero, visit } = splitTraveler(b);
    assert.throws(() => enterTraveler(p, 1, '法师'), /席位/);
    assert.throws(() => enterTraveler(p, 2, '剑士', hero, visit), /重复/);
    assert.throws(
        () => enterTraveler(p, 2, '剑士', { ...hero, inventory: null }),
        /装备/,
    );
    assert.throws(() => enterTraveler(p, 2, '剑士', { version: 2 }), /版本/);
    assert.throws(() => enterTraveler(room(7), 2, '剑士', hero, visit), /种子/);
    assert.equal(p.members[1], b);
    assert.equal(p.members[2], undefined);
});
