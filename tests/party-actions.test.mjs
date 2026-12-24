import {requestService,eligible} from '../shared/services.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createParty, addMember, tickParty } from '../shared/party.ts';
import { createGear, awardGear } from '../shared/equipment.ts';
import {
    applyPartyAction as act,
    batchPreview,
    gearPreview,
} from '../shared/partyActions.ts';
import { itinerary, campAt } from '../shared/camps.ts';
import {
    createDrops,
    spawnDrops,
    visibleDrops,
    nearbyDrops,
} from '../shared/drops.ts';
test('联机技能池、点数顺序、职业与觉醒由服务端判定', () => {
    const b = addMember(createParty(12), 1, '法师');
    b.level = 2;
    b.points = 1;
    const cmd = { type: 'learn', index: 0, spent: 1 };
    assert.ok(act(b, { ...cmd, index: 8 }));
    assert.equal(act(b, cmd), '');
    assert.ok(act(b, cmd));
    assert.equal(b.ranks[0], 1);
    b.level = 30;
    b.energy = 100;
    assert.ok(act(b, { type: 'promote', job: '御剑使' }));
    assert.equal(act(b, { type: 'promote', job: '元素术士' }), '');
    assert.equal(act(b, { type: 'awaken' }), '');
    assert.equal(b.energy, 0);
    assert.ok(act(b, { type: 'awaken' }));
    b.hp = 0;
    b.downMs = 5000;
    assert.ok(act(b, { type: 'revive' }));
    b.downMs = 0;
    assert.equal(act(b, { type: 'revive' }), '');
    assert.equal(b.hp, b.maxHealth);
});
test('装备确认不受拾取金币影响，拒绝过期穿戴和新加入批量清单的物品', () => {
    const b = addMember(createParty(7), 2, '剑士');
    b.level = 20;
    const s = (b.inventory = createGear(true, false));
    const equip = {
        type: 'gear',
        verb: 'toggle',
        id: 1,
        preview: gearPreview(s, 1),
    };
    s.gold += 150;
    s.revision++;
    assert.equal(act(b, equip), '');
    assert.equal(s.worn[0], 1);
    assert.ok(act(b, equip));
    awardGear(s, 20, false, () => 0);
    const bulk = { type: 'batch', preview: batchPreview(s) };
    awardGear(s, 20, false, () => 0);
    assert.ok(act(b, bulk));
    assert.equal(s.items.length, 3);
    assert.match(act(b, { ...bulk, preview: batchPreview(s) }), /分解台/);
    b.player={x:94,y:213};
    assert.match(act(b,requestService(b,{verb:'dismantle',ids:[2,3]})),/保护/);
    assert.equal(s.items.length, 3);
    // 已穿件比待分解件强，新分解台重报价后可处理。
    s.items[0].plus = 3;
    s.revision++;
    assert.equal(act(b,requestService(b,{verb:'dismantle',ids:eligible(b).map(p=>p.id)})), '');
    assert.equal(b.inventory.items.length, 1);
    assert.equal(b.inventory.workshop.essence,2);
});
test('守烽火的附近伙伴获得协作进度与觉醒，仅一人计入击杀', () => {
    const party = createParty(1),
        a = addMember(party, 1, '剑士'),
        b = addMember(party, 2, '法师');
    const dest = itinerary(a.world, campAt(a.world, 0, 0)).points[1];
    for (const member of [a, b]) {
        member.player = { ...dest };
        member.level = 30;
        member.world.patrol = { home: '0,0', stage: 2, kills: 0 };
    }
    a.enemies.length = 1;
    Object.assign(a.enemies[0], { hp: 1, x: dest.x + 32, y: dest.y });
    a.pending = { id: a.enemies[0].id, angle: 0, left: 0 };
    tickParty(party, 50, { 1: { x: 0, y: 0 }, 2: { x: 0, y: 0 } });
    assert.equal(a.kills + b.kills, 1);
    for (const member of [a, b]) {
        assert.equal(member.world.patrol.kills, 1);
        assert.ok(member.energy > 0);
    }
});
test('传输裁剪不丢远处战利品，营地校验位置与未探索目标', () => {
    const b = addMember(createParty(63), 1, '剑士');
    b.level = 5;
    b.started = true;
    const d = createDrops();
    spawnDrops(d, b.inventory, 5, true, 1000, 1200, 9);
    assert.equal(
        nearbyDrops(visibleDrops(d, b.player), { x: 1000, y: 1200 }).length,
        0,
    );
    assert.equal(nearbyDrops(d, { x: 1000, y: 1200 }).length, 2);
    assert.ok(act(b, { type: 'accept', origin: '0,0' }));
    b.player = { x: 94, y: 241 };
    assert.equal(act(b, { type: 'accept', origin: '0,0' }), '');
    assert.ok(act(b, { type: 'travel', origin: '0,0', target: '2,0' }));
    assert.ok(act(b, { type: 'turnIn', origin: '0,0' }));
});
test('仅新出场怪物随附近人数缩放，普通波时钟不变', () => {
    function wave(x) {
        const p = createParty(29),
            a = addMember(p, 1, '剑士');
        if (x) {
            const b = addMember(p, 2, '法师');
            b.player.x = x;
        }
        a.waves.phase = 'rest';
        a.waves.left = 50;
        a.waves.batch = 0;
        a.enemies.length = 0;
        tickParty(
            p,
            50,
            x
                ? { 1: { x: 0, y: 0 }, 2: { x: 0, y: 0 } }
                : { 1: { x: 0, y: 0 } },
        );
        return [a.enemies.length, a.enemies[0].max, a.waves.left];
    }
    const solo = wave(0),
        near = wave(240),
        far = wave(1200);
    assert.deepEqual(solo, far);
    assert.ok(near[0] > solo[0] && near[1] > solo[1]);
    assert.equal(near[2], solo[2]);
});
