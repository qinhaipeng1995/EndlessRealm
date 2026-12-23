import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { stepTeamWaves } from '../shared/waves.ts';
import {
    createParty,
    addMember,
    tickParty,
    restoreParty,
    TEAM,
} from '../shared/party.ts';
import { createGear, transact, gearStats } from '../shared/equipment.ts';
import {
    defeatInfo,
    protectionHint,
    protectionOption,
} from '../shared/survival.ts';
import { splitTraveler, enterTraveler } from '../server/traveler.mjs';
import { MiniSave } from '../client/mini/save.ts';

const idle = { x: 0, y: 0 };
const json = (v) => JSON.parse(JSON.stringify(v));
function prepare(b) {
    b.started = true;
    b.hp = 3;
    b.enemies.length = 1;
    Object.assign(b.enemies[0], {
        kind: 'guard',
        elite: true,
        x: b.player.x + 37,
        swing:{target:0,angle:Math.PI,left:50,total:260},
        y: b.player.y,
        hp: 320,
        max: 320,
        cooldown: 0,
    });
}
function equip(b) {
    b.level = 12;
    b.inventory = createGear(true, true);
    const gear = b.inventory;
    gear.items.push({
        ...gear.items[0],
        slot: 2,
        id: 2,
        affix: 'hp',
        amount: 2,
        set: 1,
    });
    gear.items.push({ ...gear.items[0], slot: 5, id: 3 });
    gear.next = 4;
}
test('实际致命伤害来自同帧最大来源，同值稳定，未命中槽和无敌帧不保留旧来源', () => {
    const b = new Battle('法师', 2026);
    prepare(b);
    const guard = b.enemies[0];
    const shot = {
        ...guard,
        swing:undefined,kind: 'spark',
        id: 88,
        elite: false,
        warning: {
            type: 'shot',
            x: 300,
            y: 345,
            total: 50,
            left: 50,
            radius: 10,
        },
    };
    b.enemies.push(
        shot,
        { ...guard, id: 89 },
        { ...guard, id: 90, kind: 'jelly' },
    );
    const sources = [];
    const points = [b.player, { x: 300, y: 345 }];
    const hits = stepTeamWaves(b, 50, points, sources);
    assert.equal(sources[0], guard);
    assert.equal(sources[1], shot);
    b.shield = 100;
    b.takeHit(hits[0], guard);
    assert.equal(b.defeat, null);
    b.shield = 0;
    b.takeHit(hits[0], guard);
    assert.deepEqual(b.defeat, { enemy: '琥珀近卫', move: 'touch', amount: 3 });
    stepTeamWaves(b, 50, points, sources);
    assert.equal(sources.length, 0);
    assert.ok(defeatInfo(b).tip.includes('绕开'));
    b.revive();
    assert.equal(b.defeat, null);
});
test('联机倒地后保存个人来源，重连与救援清除，伙伴无串写', () => {
    const p = createParty(42);
    const a = addMember(p, 1, '法师');
    const peer = addMember(p, 2, '剑士');
    prepare(a);
    a.enemies[0].swing.target=1;
    peer.player = { x: a.player.x - 36, y: a.player.y };
    tickParty(p, 50, { 1: idle, 2: idle });
    assert.equal(a.hp, 0);
    assert.equal(a.downMs, TEAM.down);
    assert.ok(a.defeat);
    assert.equal(peer.defeat, null);
    const room = restoreParty(json(p));
    assert.deepEqual(room.members[1].defeat, a.defeat);
    tickParty(room, TEAM.channel, { 1: idle, 2: { ...idle, rescue: true } });
    assert.ok(room.members[1].hp > 0);
    assert.equal(room.members[1].defeat, null);
});
test('单人读档和跨区保留致命记录，旧档与未知类型不显示错误提示', () => {
    const b = new Battle('法师', 2026);
    prepare(b);
    b.step(50, idle);
    const saved = json({ version: 1, platform: 'wx', battle: b });
    const read = () =>
        new MiniSave(
            { getStorageSync: () => JSON.stringify(saved) },
            'wx',
        ).load();
    assert.deepEqual(read().defeat, b.defeat);
    const { hero, visit } = splitTraveler(b);
    const other = enterTraveler(
        createParty(2026),
        1,
        '法师',
        json(hero),
        json(visit),
    );
    assert.deepEqual(other.defeat, b.defeat);
    saved.battle.defeat.move = 'unknown';
    assert.equal(defeatInfo(read()), undefined);
    delete saved.battle.defeat;
    assert.equal(read().defeat, null);
    assert.equal(read().hp, 0);
});
test('提示仅在低生命或满血保护期出现，推荐不换装，穿戴后重算，不以套装损失换防御', () => {
    const b = new Battle('剑士', 11);
    equip(b);
    const inv = b.inventory;
    const before = json(inv);
    assert.equal(protectionHint(b), undefined);
    b.hp = Math.floor(b.maxHealth * 0.45);
    assert.equal(protectionHint(b).piece.id, 2);
    assert.deepEqual(json(inv), before);
    b.shield = 3000;
    b.hp = b.maxHealth - 1;
    assert.equal(protectionHint(b), undefined);
    b.hp = b.maxHealth;
    assert.equal(protectionHint(b).piece.id, 2);
    assert.ok(transact(inv, b.level, inv.revision, 2, 'toggle').ok);
    assert.equal(protectionHint(b), undefined);
    inv.worn[5] = 3;
    inv.items.push({
        ...inv.items[2],
        id: 4,
        set: 1,
        slot: 5,
        affix: 'defense',
        amount: 1,
    });
    inv.next = 5;
    inv.items[1].set = 2;
    const worn = inv.worn.slice();
    worn[5] = 4;
    assert.ok(gearStats({ ...inv, worn }).attack < gearStats(inv).attack);
    assert.equal(protectionOption(inv, b.level), undefined);
});
