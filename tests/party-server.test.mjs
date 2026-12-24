import {atCamp,strengthenAtCamp} from './fbFixtures.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { startPartyServer } from '../server/party.mjs';
import { DatabaseSync } from 'node:sqlite';
import { gearPreview } from '../shared/partyActions.ts';
import { createParty, addMember } from '../shared/party.ts';
import { createGear } from '../shared/equipment.ts';

function seat(server, id, platform = 'wx', room = '314159') {
    let ticket;
    return async (op = 'poll', props = {}, code = 200) => {
        const res = await fetch(server.url + '/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ eliteVersion: 2,
                platform,
                room,
                seat: id,
                op,
                ticket,
                ...props,
            }),
        });
        const snapshot = await res.json();
        assert.equal(res.status, code, snapshot.error);
        if (op === 'join') ticket = snapshot.ticket;
        return snapshot;
    };
}
test('新战场拒绝未声明招式版本和不兼容的客户端，不占座', async (t) => {
    const s = await startPartyServer();
    t.after(() => s.close());
    for (const platform of ['wx','tt']) {
        const join = seat(s,1,platform);
        for (const eliteVersion of [undefined,1]) {
            const r = await join('join',{job:'剑士',eliteVersion},409);
            assert.match(r.error,/版本不同/);
        }
        assert.equal((await join('join',{job:'剑士'})).eliteVersion,2);
        await join('leave');
    }
});
test('本站页面白名单、禁缓存及六位房号', async (t) => {
    const s = await startPartyServer();
    t.after(() => s.close());
    assert.match(s.url, /^http:\/\/127\.0\.0\.1:\d+$/);
    const html = await (await fetch(s.url + '/')).text();
    const sheets = Array.from(
        html.matchAll(/href="(client\/[a-z_]+\.css)"/g),
        (m) => '/' + m[1],
    );
    assert.ok(sheets.includes('/client/pickup.css'));
    for (const path of [
        '/',
        '/index.html',
        '/client/play.js?v=1',
        ...sheets,
        '/client/assets/icons/coin.svg',
        ...['clue', 'gate', 'open', 'cache'].map(
            (name) => '/client/assets/ruin_' + name + '.svg',
        ),
    ]) {
        const res = await fetch(s.url + path);
        assert.equal(res.status, 200, path);
        assert.equal(res.headers.get('cache-control'), 'no-store');
        await res.arrayBuffer();
    }
    for (const path of [
        '/server/party.mjs',
        '/shared/battle.ts',
        '/client/main.ts',
        '/server/.party.sqlite',
        '/docs/gallery.html',
    ]) {
        assert.equal((await fetch(s.url + path)).status, 404);
    }
    assert.equal(
        (await fetch(s.url, { headers: { Origin: 'https://example.com' } }))
            .status,
        403,
    );
    await seat(s, 1, 'wx', '12345')('join', {}, 400);
    await seat(s, 1, 'wx', 314159)('join', {}, 400);
    await seat(s, 1, 'other')('join', {}, 400);
    await seat(s, 5)('join', {}, 400);
    await seat(s, 2)('join', { job: '无效' }, 400);
});
test('同房四席可见，过期、替换和离线原因不同，停止输入后不漂移', async (t) => {
    // 仅控制服务器步进，保留真实 HTTP 入房和重连。避免发出快照后、收到响应前多跑一步。
    t.mock.timers.enable({ apis: ['setInterval'] });
    let time = 0;
    const s = await startPartyServer({ now: () => time });
    t.after(() => s.close());
    const [host, friend, third, fourth] = [1, 2, 3, 4].map((id) => seat(s, id));
    await Promise.all([
        host('join'),
        friend('join', { job: '法师' }),
        third('join'),
        fourth('join'),
    ]);
    const start = await host();
    assert.equal(start.peers.length, 3);
    assert.ok(
        start.peers.every((p) => p.seat !== 1 && !p.inventory && !p.ticket),
    );
    const replacement = seat(s, 2);
    assert.equal(
        (await replacement('join', { job: '剑士' })).battle.job,
        '法师',
    );
    assert.match((await friend('poll', {}, 409)).error, /接替/);
    await host('move', { x: 1200, y: 0, seq: 2 });
    await host('move', { x: -1, y: 0, seq: 1 });
    t.mock.timers.tick(180);
    time = 400;
    const after = await replacement();
    const leader = after.peers.find((p) => p.seat === 1);
    assert.ok(leader.player.x > start.battle.player.x);
    assert.equal(leader.moving, false);
    t.mock.timers.tick(130);
    const stop = await host();
    assert.equal(stop.battle.player.x, leader.player.x);
    await host('leave');
    assert.match((await host('poll', {}, 409)).error, /关闭/);
    time += 4400;
    assert.match((await third('poll', {}, 409)).error, /超时/);
    const before = await replacement();
    assert.equal(before.peers.length, 0);
    t.mock.timers.tick(130);
    assert.ok((await replacement()).tick > before.tick);
    const last = await replacement();
    time += 5000;
    assert.match((await replacement('poll', {}, 409)).error, /超时/);
    t.mock.timers.tick(110);
    assert.equal((await replacement('join')).tick, last.tick);
});
test('同一指令跨重连及重启不重放；同房异平台、异房同席、同房异席独立', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'dawn-party-'));
    const db = join(dir, 'world.sqlite');
    let s = await startPartyServer({ db });
    t.after(async () => {
        await s.close();
        await rm(dir, { recursive: true, force: true });
    });
    const navigate = {
        requestId: 'waypoint-1',
        action: { type: 'navigate', target: { x: 220, y: 395 } },
    };
    const clear = {
        requestId: 'waypoint-2',
        action: { type: 'navigate', target: null },
    };
    const host = seat(s, 1);
    await host('join', { job: '法师' });
    const placed = await host('act', navigate);
    assert.deepEqual(placed.battle.world.waypoint, navigate.action.target);
    assert.equal(placed.error, '');
    for (const player of [
        seat(s, 1, 'tt'),
        seat(s, 1, 'wx', '031415'),
        seat(s, 2),
    ]) {
        const other = await player('join');
        assert.equal(other.battle.world.waypoint, undefined);
        assert.equal(other.battle.job, '剑士');
        assert.ok((await player('act', navigate)).battle.world.waypoint);
    }
    const reply = await host('act', {
        requestId: 'skill',
        action: { type: 'learn', index: 0, spent: 1 },
    });
    assert.ok(reply.error);
    await host('act', clear);
    await host('join');
    assert.equal(
        (await host('act', navigate)).battle.world.waypoint,
        undefined,
    );
    await host('act', { ...navigate, action: clear.action }, 400);
    await s.close();
    s = await startPartyServer({ db });
    const back = seat(s, 1);
    const restored = await back('join');
    assert.equal(restored.battle.job, '法师');
    assert.equal(restored.battle.world.seed, placed.battle.world.seed);
    assert.equal(restored.peers.length, 0);
    assert.equal(
        (await back('act', navigate)).battle.world.waypoint,
        undefined,
    );
    assert.ok((await seat(s, 1, 'tt')('join')).battle.world.waypoint);
});
test('装备强化成功与回执原子落库，同一确认并发和重启后仅扣一次', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'dawn-gear-'));
    const db = join(dir, 'world.sqlite');
    let s = await startPartyServer({ db });
    t.after(async () => {
        await s.close();
        await rm(dir, { recursive: true, force: true });
    });
    await s.close();
    const state = createParty(20),
        hero = addMember(state, 1, '剑士');
    hero.level = 10;
    hero.inventory = createGear(true, true);
    hero.inventory.gold = 2000;
    hero.inventory.stones = 200;
    atCamp(hero);
    const fixture = new DatabaseSync(db);
    fixture
        .prepare('INSERT INTO rooms VALUES(?,?)')
        .run('wx:314159', JSON.stringify(state));
    fixture.close();
    s = await startPartyServer({ db });
    const a = seat(s, 1);
    await a('join');
    const enhance = {
        requestId: 'confirmed',
        action: strengthenAtCamp(hero),
    };
    const replies = await Promise.all([a('act', enhance), a('act', enhance)]);
    for (const result of replies) {
        assert.equal(result.error, '');
        assert.equal(result.battle.inventory.items[0].plus, 1);
        assert.equal(result.battle.inventory.gold,1950);
        assert.equal(result.battle.inventory.workshop.essence,9);
    }
    await s.close();
    s = await startPartyServer({ db });
    const restored = seat(s, 1);
    await restored('join');
    const again = await restored('act', enhance);
    assert.equal(again.error, '');
    assert.deepEqual(again.battle.inventory, replies[0].battle.inventory);
});
