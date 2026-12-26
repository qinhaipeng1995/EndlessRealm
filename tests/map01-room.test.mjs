import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startPartyServer } from '../server/party.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { regionAt } from '../shared/world.ts';
import { Battle } from '../shared/battle.ts';
import { MiniSave } from '../client/mini/save.ts';
import { spawnDrops } from '../shared/drops.ts';
import { localAction } from '../client/mini/visit.ts';
import { mapTier } from '../configs/mapProgress.ts';

for (const platform of ['wx', 'tt'])
    test(
        'MAP01 ' + platform + ' 四席 HTTP 集合只到已确认的席位，重试重启保持同一落点',
        async (t) => {
            const dir = await mkdtemp(join(tmpdir(), 'map01-'));
            const db = join(dir, 'party.sqlite');
            let now = 10000;
            const start = () => startPartyServer({ db, now: () => now });
            let s = await start();
            t.after(async () => {
                await s.close();
                await rm(dir, { recursive: true, force: true });
            });
            await s.close();
            const p = createParty(793);
            for (const i of [1, 2, 3, 4]) {
                const b = addMember(p, i, '剑士');
                b.level = [0, 60, 10, 30, 3][i];
                b.player = { x: 94, y: 213 };
            }
            const sqlite = new DatabaseSync(db);
            sqlite
                .prepare('INSERT INTO rooms VALUES(?,?)')
                .run(platform + ':314159', JSON.stringify(p));
            sqlite.close();
            s = await start();
            const tickets = {};
            async function call(seat, op = 'poll', action, requestId) {
                const r = await fetch(s.url + '/party', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        platform,
                        seat,
                        room: '314159',
                        op,
                        eliteVersion: 2,
                        ticket: tickets[seat],
                        action,
                        requestId,
                    }),
                });
                const reply = await r.json();
                assert.equal(r.status, 200, reply.error);
                if (op === 'join') tickets[seat] = reply.ticket;
                return reply;
            }
            const area = ({ battle: b }) => regionAt(b.world, b.player).index;
            for (const i of [1, 2, 3, 4])
                assert.equal((await call(i, 'join')).battle.combatSeat, i);
            assert.ok((await call(2, 'act', { type: 'march' }, 'fake')).error);
            const a = await call(1, 'act', { type: 'march' }, 'lead');
            assert.equal(a.error, '');
            assert.equal(area(a), 5);
            const b = await call(2);
            assert.equal(area(b), 0);
            const offer = b.peers.find((p) => p.seat === 1).rally;
            assert.equal(offer.invite, now + 15000);
            const act = { type: 'march', invite: offer.invite };
            const ack = await call(2, 'act', act, 'accept');
            assert.equal(ack.error, '');
            assert.equal(area(ack), 5);
            assert.equal(area(await call(3)), 0);
            assert.equal(area(await call(4)), 0);
            assert.ok((await call(3, 'act', { type: 'advanceMap' }, 'force')).error);
            const again = await call(2, 'act', act, 'accept');
            assert.deepEqual(again.battle.player, ack.battle.player);
            await s.close();
            now += 20000;
            s = await start();
            for (const i of [1, 2, 3, 4]) await call(i, 'join');
            assert.equal(area(await call(2, 'act', act, 'accept')), 5);
            assert.equal(area(await call(3)), 0);
            assert.ok((await call(3, 'act', act, 'late')).error);
        },
    );
test('MAP01 真实经验吸附升级，六个跨档和满级按波尾迁移，重读延迟次数', () => {
    for (const target of [10, 20, 30, 45, 60, 80, 100]) {
        const b = new Battle('剑士', 793);
        b.level = target - 1;
        b.xp = b.goal - 1;
        b.enemies = [];
        b.waves.batch = 20;
        b.waves.left = 7000;
        b.shield = 15000;
        spawnDrops(b.drops, b.inventory, b.level, false, b.player.x, b.player.y, 1, () => 0.9);
        b.step(50, { x: 1, y: 0 });
        assert.equal(b.level, target);
        assert.equal(regionAt(b.world, b.player).index, 0);
        for (let j = 1; j < 140; j++) b.step(50, { x: 0, y: 0 });
        assert.equal(regionAt(b.world, b.player).index, mapTier(target));
    }
    let raw = '';
    const store = () =>
        new MiniSave(
            {
                getStorageSync: () => raw,
                setStorageSync: (_, v) => {
                    raw = v;
                },
            },
            'wx',
        );
    const first = store(),
        b = first.load();
    b.started = true;
    b.level = 60;
    b.waves.left = 5050;
    b.step(50, { x: 0, y: 0 });
    assert.equal(
        localAction(b, { type: 'postpone' }, (next) => first.save(next)),
        '',
    );
    const again = store().load();
    assert.equal(again.route.delayed, true);
    assert.equal(again.route.skip, '0,0/1');
});
