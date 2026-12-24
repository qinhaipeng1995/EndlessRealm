import {atCamp,strengthenAtCamp} from './fbFixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { appearance } from '../shared/appearance.ts';
import { createGear } from '../shared/equipment.ts';
import { gearPreview } from '../shared/partyActions.ts';
import { createParty, addMember } from '../shared/party.ts';
import { splitTraveler } from '../server/traveler.mjs';
import { startPartyServer } from '../server/party.mjs';

function outfit() {
    const s = createGear(true, true);
    s.gold = 123456;
    s.stones = 888;
    for (let slot = 1; slot < 8; slot++) {
        const id = s.next++;
        s.items.push({
            ...s.items[0],
            id,
            slot,
            set: slot % 3,
            plus: 10,
            uid: 'private-piece-' + id,
        });
        s.worn[slot] = id;
    }
    s.items.push({
        ...s.items[0],
        id: s.next++,
        set: 2,
        plus: 12,
        enchant: 'attack',
        uid: 'private-weapon',
    });
    return s;
}
const base = {
    sets: [0, 1, 2, 0, 1, 2, 0, 1],
    glow: 0,
    qualities: Array(8).fill(2),
};
const swapped = { ...base, sets: [2, 1, 2, 0, 1, 2, 0, 1], glow: 12 };
const unequipped = {
    sets: [-1, 1, 2, 0, 1, 2, 0, 1],
    glow: 0,
    qualities: [0, 2, 2, 2, 2, 2, 2, 2],
};
test('八槽外观只取穿戴物，备用武器和防具强化不会影响武器光效', () => {
    const empty = appearance(createGear());
    assert.deepEqual(empty, { sets: Array(8).fill(-1), glow: 0 });
    const gear = outfit();
    const before = structuredClone(gear);
    const look = appearance(gear);
    assert.deepEqual(look, base);
    look.sets[0] = 99;
    assert.deepEqual(appearance(gear), base);
    assert.deepEqual(gear, before);
    gear.worn[0] = 9;
    assert.deepEqual(appearance(gear), swapped);
    gear.worn[0] = 0;
    assert.deepEqual(appearance(gear), unequipped);
});

const HOME = '314100',
    AWAY = '314200';
async function fixture(t, accounts) {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const dir = await mkdtemp(join(tmpdir(), 'appearance-'));
    const db = join(dir, 'party.sqlite');
    let server;
    t.after(async () => {
        await server?.close();
        await rm(dir, { recursive: true, force: true });
    });
    server = await startPartyServer({ db, port: 0 });
    const party = createParty(57);
    const b = addMember(party, 1, '剑士');
    b.inventory = outfit();atCamp(b);
    b.level = 31;
    const sql = new DatabaseSync(db);
    try {
        if (accounts) {
            sql.prepare('INSERT INTO visits VALUES(?,?,?,?)').run('wx:900001:剑士','wx:'+HOME,JSON.stringify({player:b.player}),0);
            sql.prepare(
                'INSERT INTO travelers(k,place,state) VALUES(?,?,?)',
            ).run(
                'wx:900001:剑士',
                'wx:' + HOME,
                JSON.stringify(splitTraveler(b).hero),
            );
        } else {
            sql.prepare('INSERT INTO rooms VALUES(?,?)').run(
                'wx:' + HOME,
                JSON.stringify(party),
            );
        }
    } finally {
        sql.close();
    }
    return function client(seat, room = HOME, platform = 'wx') {
        let ticket;
        return async (op = 'poll', fields = {}) => {
            const res = await fetch(server.url + '/party', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ eliteVersion: 2,
                    op,
                    platform,
                    room,
                    seat,
                    job: '剑士',
                    account: accounts ? String(900000 + seat) : undefined,
                    ticket,
                    ...fields,
                }),
            });
            const data = await res.json();
            assert.equal(res.status, 200, data.error);
            if (op === 'join') ticket = data.ticket;
            if (data.room) room = data.room;
            return data;
        };
    };
}
function peerLook(data, expected) {
    assert.equal(data.peers.length, 1);
    const peer = data.peers[0];
    assert.deepEqual(peer.look, expected);
    assert.deepEqual(
        Object.keys(peer).sort(),
        [
            'seat',
            'player',
            'hp',
            'maxHealth',
            'level',
            'job',
            'look',
            'facing',
            'downMs',
            'rescueMs',
            'ready',
            'moving',
        ].sort(),
    );
    assert.doesNotMatch(
        JSON.stringify(peer),
        /private-|uid|inventory|affix|gold|account|ticket|worn|vault|enchant|stones/,
    );
}
for (const accounts of [false, true]) {
    test(
        (accounts ? '账号世界' : '固定席位') +
            '真实 HTTP 换装、强化、重连和卸下同步，其他世界与平台不可见',
        async (t) => {
            const client = await fixture(t, accounts);
            const actor = client(1),
                friend = client(2),
                remote = client(3, AWAY),
                otherPlatform = client(4, HOME, 'tt');
            let current = await actor('join');
            peerLook(await friend('join'), base);
            assert.equal((await otherPlatform('join')).peers.length, 0);
            assert.equal((await remote('join')).peers.length, 0);
            const gear = (id, verb, requestId) => ({
                requestId,
                action: {
                    type: 'gear',
                    verb,
                    id,
                    preview: gearPreview(current.battle.inventory, id),
                },
            });
            current = await actor('act', {requestId:'enhance',action:strengthenAtCamp(current.battle)});
            assert.equal(current.error, '');
            peerLook(await friend(), { ...base, glow: 1 });
            const swap = gear(9, 'toggle', 'swap');
            current = await actor('act', swap);
            assert.equal(current.error, '');
            await actor('act', swap);
            peerLook(await friend(), swapped);
            peerLook(
                await friend('move', { x: 0, y: 0, seq: 1, compact: true }),
                swapped,
            );
            assert.equal((await otherPlatform()).peers.length, 0);
            await actor('leave');
            assert.equal((await friend()).peers.length, 0);
            current = await actor('join');
            peerLook(await friend(), swapped);
            let viewer = friend;
            if (accounts) {
                current = await actor('act', {
                    requestId: 'world',
                    action: { type: 'switch', room: AWAY, seat: 1 },
                });
                assert.equal(current.error, '');
                assert.equal((await friend()).peers.length, 0);
                peerLook(await remote(), swapped);
                viewer = remote;
            }
            current = await actor('act', gear(9, 'toggle', 'remove'));
            assert.equal(current.error, '');
            peerLook(await viewer(), unequipped);
            const stale = await actor('act', {
                ...swap,
                requestId: 'outdated',
                look: swapped,
            });
            assert.ok(stale.error);
            peerLook(await viewer(), unequipped);
        },
    );
}
