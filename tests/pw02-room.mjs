import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startPartyServer } from '../server/party.mjs';
import { splitTraveler } from '../server/traveler.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { createGear } from '../shared/equipment.ts';

export function players(platform) {
    return [1, 2, 3, 4].map(seat => ({
        platform, seat, account: String(773000 + seat), room: '254701',
        job: seat % 2 ? '剑士' : '法师',
    }));
}
const key = p => [p.platform, p.account, p.job].join(':');

export async function openRoom(combat = false) {
    const dir = await mkdtemp(join(tmpdir(), 'pw02-'));
    const db = join(dir, 'room.sqlite');
    let server = await startPartyServer({ db });
    const store = new DatabaseSync(db);
    for (const p of [...players('wx'), ...players('tt')]) {
        const b = addMember(createParty(73), p.seat, p.job);
        // 固定在波间休整，隔离自然击杀和自动拾取，实时时钟、席位和事务照常运行。
        if (!combat && p.seat === 1) {
            const arena = {
                seed: 73, tick: 0, wave: b.wave, enemies: [], explored: b.world.explored,
                waves: { ...b.waves, phase: 'rest', left: 120000 },
            };
            store.prepare('INSERT INTO arenas VALUES(?,?)').run(
                p.platform + ':' + p.room, JSON.stringify(arena),
            );
        }
        b.level = 6;
        b.points = 0;
        b.shield = 60000;
        const gear = b.inventory = createGear(true);
        gear.items.push({ ...gear.items[0], id: gear.next++, set: 1 });
        gear.auto = { version: 2, wear: 0, salvage: 0 };
        store.prepare('INSERT INTO travelers VALUES(?,?,?)').run(
            key(p), p.platform + ':' + p.room, JSON.stringify(splitTraveler(b).hero),
        );
    }
    return {
        get url() { return server.url; },
        inventory(p) {
            return JSON.parse(store.prepare('SELECT state FROM travelers WHERE k=?')
                .get(key(p)).state).inventory;
        },
        orders(p) {
            return store.prepare('SELECT request,result FROM orders WHERE person=?')
                .all(key(p)).map(r => ({ ...r }));
        },
        async restart() {
            await server.close();
            server = await startPartyServer({ db });
        },
        async close() {
            store.close();
            await server.close();
            await rm(dir, { recursive: true, force: true });
        },
    };
}

export function checkGear(gear, worn, ids) {
    assert.equal(gear.worn[0], worn, '武器槽与操作结果不一致');
    assert.equal(gear.kills, 0, '弱网用例受到战斗掉落干扰');
    assert.equal(gear.next, 3);
    assert.deepEqual(gear.items.map(i => i.id).sort((a,b) => a-b), [1, 2]);
    const identity = gear.items.map(i => [i.id, i.uid]).sort(([a], [b]) => a-b);
    assert.ok(identity.every(([, uid]) => uid) && identity[0][1] !== identity[1][1]);
    if (ids) assert.deepEqual(identity, ids, '装备实例变化');
    return identity;
}
