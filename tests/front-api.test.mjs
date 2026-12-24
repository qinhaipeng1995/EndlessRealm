import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startPartyServer } from '../server/party.mjs';
import { WAVES } from '../configs/waves.ts';

const home = { x: 195, y: 345 };
const east = { x: home.x + 1950, y: home.y };
const place = { platform: 'wx', room: '112233', job: '剑士' };
const a = { account: '701001', seat: 1 };
const b = { account: '701002', seat: 2 };

async function fixture(t) {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const dir = await mkdtemp(join(tmpdir(), 'endless-front-'));
    const db = join(dir, 'test.sqlite');
    let server, sql;
    t.after(async () => {
        sql?.close();
        await server?.close();
        await rm(dir, { recursive: true, force: true });
    });
    const tickets = new Map();
    async function restart() {
        await server?.close();
        tickets.clear();
        server = await startPartyServer({ db, now: () => 0 });
    }
    await restart();
    sql = new DatabaseSync(db);
    async function request(who, op = 'poll', input = {}) {
        const res = await fetch(server.url + '/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ eliteVersion: 2,
                ...place,
                ...who,
                ...input,
                op,
                ticket: tickets.get(who),
            }),
        });
        const body = await res.json();
        assert.equal(res.status, 200, body.error);
        assert.ok(!body.error, body.error);
        if (op === 'join') tickets.set(who, body.ticket);
        if (op === 'leave') tickets.delete(who);
        return body.battle;
    }
    // 仅移动离线角色的访问坐标，不预设或修改任何波次、敌人和区域存档。
    function relocate(who, player) {
        assert.ok(!tickets.has(who));
        const person = [place.platform, who.account, place.job].join(':');
        const key = place.platform + ':' + place.room;
        const result = sql
            .prepare(
                "UPDATE visits SET state=json_set(state,'$.player',json(?)) WHERE person=? AND place=?",
            )
            .run(JSON.stringify(player), person, key);
        assert.equal(result.changes, 1);
    }
    await request(a, 'join');
    await request(b, 'join');
    await request(b, 'leave');
    relocate(b, east);
    return { request, restart, relocate, tick: (ms) => t.mock.timers.tick(ms) };
}

function checkLocal(battle, key) {
    assert.equal(battle.front, key);
    assert.ok(battle.enemies.length > 0);
    for (const enemy of battle.enemies)
        assert.ok(
            Math.abs(enemy.x - battle.player.x) < 800,
            '收到其他区域的怪物',
        );
}

test('账号房分头探索，两地怪潮独立推进，空区暂停，服务重启后各自恢复', async (t) => {
    const { request, restart, tick } = await fixture(t);
    // 持续绕出生点移动，避免静止失去经验和升级回复。
    const duration = WAVES.fightMs + WAVES.restMs + 500;
    for(let ms=0; ms<duration; ms+=250){
        await request(a,'move',{seq:ms+1,x:Math.cos(ms/625),y:Math.sin(ms/625)});
        tick(Math.min(250,duration-ms));
    }
    await request(a,'move',{seq:duration+1,x:0,y:0});
    await request(b, 'join');
    tick(100);
    const first = await request(a);
    const second = await request(b);
    checkLocal(first, '0,0');
    checkLocal(second, '1,0');
    assert.equal(first.wave, 2);
    assert.equal(second.wave, 1);
    assert.notEqual(first.waves.left, second.waves.left);
    tick(200);
    const origin = await request(a);
    const remote = await request(b);
    assert.equal(origin.waves.left, first.waves.left - 200);
    assert.equal(remote.waves.left, second.waves.left - 200);
    await request(a, 'leave');
    tick(450);
    const active = await request(b);
    assert.equal(active.waves.left, remote.waves.left - 450);
    await restart();
    // 先加载远处，再加载出生区，检查是否错误地以首位玩家覆盖全世界。
    const reloadedEast = await request(b, 'join');
    const reloadedHome = await request(a, 'join');
    assert.deepEqual(reloadedEast.enemies, active.enemies);
    assert.deepEqual(reloadedHome.enemies, origin.enemies);
    assert.deepEqual(reloadedEast.waves, active.waves);
    assert.deepEqual(reloadedHome.waves, origin.waves);
    tick(50);
    for (const [who, prior] of [
        [a, origin],
        [b, active],
    ]) {
        const after = await request(who);
        checkLocal(after, prior.front);
        assert.equal(after.wave, prior.wave);
        assert.equal(after.waves.left, prior.waves.left - 50);
        assert.deepEqual(
            after.enemies.map((e) => e.id),
            prior.enemies.map((e) => e.id),
        );
    }
});

test('重新会合时共享同一批敌人和单倍时钟，重返无人区继续上次进度', async (t) => {
    const { request, relocate, tick } = await fixture(t);
    tick(1000);
    await request(b, 'join');
    tick(200);
    const remote = await request(b);
    checkLocal(remote, '1,0');
    await request(b, 'leave');
    relocate(b, home);
    const origin = await request(a);
    await request(b, 'join');
    tick(250);
    const leader = await request(a);
    const friend = await request(b);
    checkLocal(friend, '0,0');
    assert.equal(leader.waves.left, origin.waves.left - 250);
    assert.deepEqual(friend.waves, leader.waves);
    assert.deepEqual(friend.enemies, leader.enemies);
    await request(b, 'leave');
    relocate(b, east);
    await request(b, 'join');
    tick(50);
    const resumed = await request(b);
    checkLocal(resumed, '1,0');
    assert.equal(resumed.waves.left, remote.waves.left - 50);
    assert.deepEqual(
        resumed.enemies.map((e) => e.id),
        remote.enemies.map((e) => e.id),
    );
});
