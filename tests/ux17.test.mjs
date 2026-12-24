import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sample } from './ux17-scenes.mjs';
import { Battle } from '../shared/battle.ts';
import { roadside, district, outfit } from '../shared/expedition.ts';
import { requestService, applyService } from '../shared/services.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { EffectBudget } from '../client/feedback.ts';
import { Trial } from '../client/mini/expeditionTrial.ts';
import { localAction } from '../client/mini/visit.ts';
import { startPartyServer } from '../server/party.mjs';

test('UX17 整套差额含四件门槛、整套防御和速度，预览不更换实物', () => {
    const b = sample('gear'),
        s = b.inventory,
        raw = JSON.stringify(s);
    const [from, to] = outfit(s, s.items.at(-1), b.job, 0);
    assert.equal(JSON.stringify(s), raw);
    assert.deepEqual([from.sets[1], to.sets[1]], [3, 4]);
    assert.deepEqual([from.mass, to.mass], [20, 20]);
    assert.deepEqual(
        to.values.map((n, i) => n - from.values[i]),
        [11, 0, 30, 0],
    );
    assert.equal(to.values[3], 158);
    const heavy = sample('risk').inventory;
    const [a, c] = outfit(heavy, heavy.items.at(-1), b.job, 0);
    assert.deepEqual([a.mass, c.mass, c.values[3]], [28, 34, 155]);
});

test('UX17 不同来源、合招、终结、跨目标和超窗不合字，不修改事件', () => {
    const start = {
        kind: 'hit',
        sourceSkill: 1,
        targetId: 22,
        channel: 'elemental',
        amount: 5,
        time: 0,
        x: 0,
        y: 0,
    };
    const fx = new EffectBudget();
    for (const props of [
        { time: 120 },
        { time: 121 },
        { sourceSkill: 2 },
        { targetId: 23 },
        { channel: 'physical' },
        { amount: 100 },
        { stage: 3 },
    ]) {
        const e = { ...start, ...props };
        fx.begin(true, [start, e], true, 30);
        assert.equal(fx.read(start).amount, props.time === 120 ? 10 : 5);
    }
    const special = { ...start, sourceSkill: 10 };
    fx.begin(true, [special, { ...special, time: 40 }], true, 30);
    assert.equal(fx.read(special).hits, undefined);
    assert.equal(start.amount, 5);
});

test('UX17 只认亲历首次出现至击败且有贡献，无伤不追溯旧档', () => {
    for (const scenario of ['present', 'late', 'hurt', 'friend']) {
        const b = sample('boss'),
            e = b.enemies[0];
        if (scenario !== 'late') b.observeBoss(false);
        if (scenario === 'hurt') b.takeHit(9);
        if (scenario === 'friend') b.rewardAt(e, b.player);
        else {
            e.x = b.player.x;
            e.y = b.player.y - 10;
            b.strike(e, 25);
            b.journal.elapsed += 1830;
            b.strike(e, 9999);
        }
        assert.equal(!!((b.milestones ?? 0) & 16), scenario === 'present');
        assert.equal(b.fastest?.king, scenario === 'friend' ? undefined : 1830);
    }
});

test('UX17 九区发现只统计当地，战区按在场首领取值，保留原导航', () => {
    const b = sample('atlas'),
        raw = JSON.stringify(b.world.waypoint);
    b.world.explored['101,100'] = true;
    const d = district(b);
    assert.equal(d.seen, 6);
    assert.equal(d.targets[0].wave, 5);
    assert.equal(JSON.stringify(b.world.waypoint), raw);
    b.enemies[0].hp = 0;
    assert.equal(district(b).targets.length, 0);
});

test('UX17 商人单次报价与保存失败回滚，跨区、超买、服务越界和余额不足均拒绝', () => {
    const b = sample('shop'),
        request = () => requestService(b, { verb: 'buy', key: 0, amount: 1 }),
        q = request();
    assert.equal(roadside(b).kind, 0);
    assert.match(q.source, /^trail:/);
    assert.match(
        localAction(b, q, () => false),
        /保存失败/,
    );
    assert.equal(b.inventory.gold, 260);
    for (const fake of [{ key: 1 }, { amount: 2 }, { verb: 'strengthen', ids: [1] }])
        assert.ok(applyService(b, requestService(b, { ...q, ...fake })));
    b.player.x += 390;
    assert.ok(applyService(b, q));
    b.player.x -= 390;
    assert.equal(
        localAction(b, q, () => true),
        '',
    );
    assert.ok(applyService(b, q));
    assert.equal(b.inventory.gold, 240);
    assert.equal(b.inventory.workshop.supply[0], 3);
    b.inventory.gold = 17;
    assert.match(applyService(b, request()), /金币不足/);
    b.enemies = [{ warning: {} }];
    assert.equal(roadside(b), undefined);
    assert.equal(roadside(sample('boss')), undefined);
});

test('UX17 30 秒试炼与三首领练习均隔离角色、金币、耐久和纪录', () => {
    const b = sample('gear'),
        raw = JSON.stringify(b);
    for (const i of [-1, 0, 1, 2]) {
        const t = new Trial(b, i);
        if (i >= 0) assert.equal(t.b.enemies[0].kind, ['king', 'elder', 'queen'][i]);
        else t.b.shield = 60000;
        t.move(266, 313);
        t.advance(30000);
        if (i === -1) {
            assert(t.done);
            assert.equal(t.b.timer, 30000);
        }
        assert.equal(JSON.stringify(b), raw);
        assert.notEqual(t.b.inventory, b.inventory);
    }
});

test('UX17 四人房集合使用服务端坐标，十五秒到期，重复投递不续时也不覆盖队友路线', async (t) => {
    let now = 500;
    const server = await startPartyServer({ now: () => now });
    t.after(() => server.close());
    const tickets = {};
    async function send(seat, op = 'poll', extra = {}) {
        const res = await fetch(server.url + '/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                eliteVersion: 2,
                room: '453892',
                platform: 'wx',
                ticket: tickets[seat],
                seat,
                op,
                ...extra,
            }),
        });
        const state = await res.json();
        assert.equal(res.status, 200, state.error);
        if (op === 'join') tickets[seat] = state.ticket;
        return state;
    }
    for (let i = 1; i <= 4; i++) await send(i, 'join');
    const original = (
        await send(2, 'act', {
            requestId: 'route',
            action: { type: 'navigate', target: { x: 442, y: 415 } },
        })
    ).battle.world.waypoint;
    const invitation = { requestId: 'group', action: { type: 'rally', x: 11111, y: -222222 } };
    const first = await send(1, 'act', invitation);
    for (let i = 2; i <= 4; i++) {
        const packet = await send(i);
        assert.deepEqual(packet.peers.find((v) => v.seat === 1).rally, first.battle.player);
        if (i === 2) assert.deepEqual(packet.battle.world.waypoint, original);
    }
    for (let step = 1; step <= 5; step++) {
        now += 3000;
        for (let i = 1; i <= 4; i++) await send(i);
        if (step === 2) await send(1, 'act', invitation);
    }
    assert.equal((await send(2)).peers.find((v) => v.seat === 1).rally, undefined);
    assert.ok(applyPartyAction(new Battle(), { type: 'rally' }));
});
