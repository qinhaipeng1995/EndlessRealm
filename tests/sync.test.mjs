import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { startSync } from '../server/sync.mjs';

function client(server, id) {
    let ticket;
    return async (op = 'poll', extra = {}, status = 200) => {
        const reply = await fetch(server.url + '/room', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id, ticket, op, ...extra }),
        });
        assert.equal(reply.status, status);
        const state = await reply.json();
        if (op === 'join') ticket = state.ticket;
        return state;
    };
}
async function waitWave(request, wave, teammate) {
    for (let i = 0; i < 140; i++) {
        await sleep(100);
        // 联机阶段两人都要轮询。慢机器上只轮询房主会让好友超过离线时限。
        const [s] = await Promise.all([request(), teammate?.()]);
        if (s.wave >= wave) return s;
    }
    assert.fail('未进入第' + wave + '波');
}
test('好友共同击杀、独立领取、离线继续、重启恢复', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'dawn-sync-'));
    const file = join(dir, 'trial.sqlite');
    let server = await startSync({ file });
    t.after(async () => {
        await server.close();
        await rm(dir, { recursive: true, force: true });
    });
    const host = client(server, 1),
        friend = client(server, 2);
    await Promise.all([host('join'), friend('join')]);
    assert.deepEqual(
        (await host()).players.map((p) => p.id),
        [1, 2],
    );
    await Promise.all([
        host('move', { seq: 1, x: 170, y: 260 }),
        friend('move', { seq: 2, x: 220, y: 260 }),
    ]);
    await friend('move', { seq: 1, x: 0, y: 0 });
    const first = await waitWave(host, 2, friend);
    const second = await friend();
    assert.equal(first.wave, second.wave);
    assert.equal(first.drop, 10);
    assert.equal(second.drop, 10);
    assert.equal(second.players[1].x, 220);
    assert.equal(first.players[1].gold, undefined);
    const claims = await Promise.all([
        host('claim', { dropWave: 1 }),
        host('claim', { dropWave: 1 }),
    ]);
    assert.ok(claims.every((s) => s.gold === 10 && s.drop === 0));
    assert.equal((await friend()).drop, 10);
    await host('leave');
    const solo = await waitWave(friend, 3);
    assert.equal(solo.players.length, 1);
    assert.equal(solo.drop, 20);
    assert.equal((await friend('claim', { dropWave: 1 })).drop, 20);
    await friend('leave');
    await server.close();
    server = await startSync({ file });
    const h = await client(server, 1)('join'),
        f = await client(server, 2)('join');
    assert.equal(h.gold, 10);
    assert.equal(h.drop, 0);
    assert.equal(f.wave, 3);
    assert.equal(f.drop, 20);
});
test('四席上限、旧连接失效、无人时暂停', async (t) => {
    let time = 0;
    const server = await startSync({ now: () => time });
    t.after(() => server.close());
    const clients = [1, 2, 3, 4].map((i) => client(server, i));
    await Promise.all(clients.map((c) => c('join')));
    await client(server, 5)('join', {}, 400);
    const replacement = client(server, 1);
    assert.equal((await replacement('join')).players.length, 4);
    await clients[0]('poll', {}, 409);
    await replacement('move', { seq: 1, x: 195, y: 245 });
    await sleep(150);
    time = 5000;
    await replacement('poll', {}, 409);
    const s = await replacement('join');
    assert.equal(s.players.length, 1);
    assert.ok(s.players[0].y < 490 && s.players[0].y > 245);
    await replacement('leave');
    await sleep(150);
    assert.equal((await replacement('join')).revision, s.revision);
});
