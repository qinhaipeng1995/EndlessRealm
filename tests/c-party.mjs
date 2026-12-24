import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { startPartyServer } from '../server/party.mjs';
import { example } from './cScenes.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { requestService } from '../shared/services.ts';
import { capture } from '../shared/fronts.ts';
import { advanceGround } from '../shared/hazards.ts';
function client(server, seat, room) {
    let ticket;
    return async (op, extra = {}) => {
        const r = await fetch(server.url + '/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                seat,
                platform: 'wx',
                room,
                ticket,
                op,
                groundVersion: 3,
                eliteVersion: 2,
                ...extra,
            }),
        });
        const s = await r.json();
        assert.equal(r.status, 200, s.error);
        ticket = s.ticket;
        assert.equal(s.error, '');
        return s.battle;
    };
}
test('C · HTTP 两份重铸回执、重启重放和四席预警断线免判', async (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const db = 'build/c-' + Date.now() + '.sqlite';
    let server = await startPartyServer({ db });
    await server.close();
    const sql = new DatabaseSync(db);
    function setup(room, b, n) {
        const p = createParty(b.world.seed);
        for (let i = 1; i <= n; i++) Object.assign(addMember(p, i, '剑士'), b, { combatSeat: i });
        p.fronts[b.front] = capture(b);
        sql.prepare('INSERT INTO rooms VALUES(?,?)').run('wx:' + room, JSON.stringify(p));
    }
    const b = example('fairy');
    setup('345001', b, 1);
    const q = example('spike'),
        u = q.waves.ground[0];
    q.stepFrom = { x: q.player.x, y: q.player.y + 28 };
    q.player.x = u.x;
    advanceGround([q], 100);
    assert.equal(u.phase, 'warn');
    u.warned = 30;
    setup('345002', q, 4);
    sql.close();
    server = await startPartyServer({ db });
    t.after(() => server.close());
    const cmd = {
        requestId: 'c-recast-01',
        action: requestService(b, { verb: 'recast', ids: [2] }),
    };
    const visit = client(server, 1, '345001');
    await visit('join');
    for (const reply of await Promise.all([visit('act', cmd), visit('act', cmd)])) {
        assert.equal(reply.inventory.gold, 1480);
        assert.equal(reply.inventory.workshop.supply[0], 6);
        assert.equal(reply.inventory.items[1].used, undefined);
    }
    await server.close();
    server = await startPartyServer({ db });
    const retry = client(server, 1, '345001');
    await retry('join');
    assert.equal((await retry('act', cmd)).inventory.gold, 1480);
    const guests = [1, 2, 3, 4].map((i) => client(server, i, '345002'));
    for (const join of guests) await join('join');
    const current = await guests[0]('poll');
    assert.equal(current.waves.ground[0].warned, 0);
    assert.equal(current.waves.ground[0].phase, 'warn');
    assert.equal(current.waves.ground[0].left, 900);
    t.mock.timers.tick(1000);
    for (const get of guests) assert.equal((await get('poll')).hp, q.hp);
});
