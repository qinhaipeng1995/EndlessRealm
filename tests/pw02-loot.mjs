import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { ELITES } from '../configs/elites.ts';
import { gearPreview, wearContext } from '../shared/equipment.ts';
import { openRoom, players } from './pw02-room.mjs';

const room = await openRoom(true);
const team = players('tt');
const records = new Map();
const seen = new Set();
let picked = 0;

async function post(p, data) {
    const r = await fetch(room.url + '/party', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...p, ...data }),
    });
    const s = await r.json();
    assert.equal(r.status, 200, s.error);
    assert.equal(s.error, '');
    return s;
}

function verify(p, s, weapon) {
    const { inventory: g, journal } = s.battle;
    assert.equal(g.worn[0], weapon);
    // 关闭自动穿戴及分解。每件自然新增装备须有一条拾取入包记录。
    assert.equal(g.items.length, 2 + journal.stored);
    const items = new Map(g.items.map(i => [i.id, i.uid]));
    assert.equal(items.size, g.items.length);
    const before = records.get(p) ?? new Map();
    for (const [id, uid] of before) assert.equal(items.get(id), uid);
    for (const [id, uid] of items) {
        if (before.has(id)) continue;
        assert.ok(uid && !seen.has(uid), '跨人或同人装备实例重复');
        seen.add(uid);
        if (id > 2) {
            picked++;
            const piece = g.items.find(i => i.id === id);
            console.log('拾取入包', p.seat, '席，装备', id, '等级', piece.level,
                '击杀', g.kills, '累计入包', journal.stored);
        }
    }
    records.set(p, items);
}

try {
    const states = await Promise.all(team.map(p =>
        post(p, { op: 'join', groundVersion: 3, pools: 1, eliteVersion: ELITES.version })));
    const rounds = 32;
    for (let n = 0; n < rounds; n++) {
        await Promise.all(team.map(async (p, i) => {
            const { ticket, battle: b } = states[i];
            const id = [1, 2, 2, 1, 2, 1, 1, 2][n % 8];
            const worn = b.inventory.worn[0] === id ? 0 : id;
            const message = {
                ticket, op: 'act', requestId: 'wear-' + n,
                action: { type: 'gear', id, verb: 'toggle',
                    context: wearContext(b.job, b.level, b.extras[3]),
                    preview: gearPreview(b.inventory, id) },
            };
            await sleep(90 + 70 * ((n + i) % 4));
            const first = await post(p, message);
            assert.equal(first.peers.length, 3);
            verify(p, first, worn);
            await sleep(100 + 60 * ((n + 4 - i) % 5));
            // 原请求重复到达时允许战斗继续掉落，但不能再切换一次。
            const latest = await post(p, message);
            verify(p, latest, worn);
            assert.equal(room.orders(p).length, n + 1);
            states[i] = latest;
        }));
    }
    for (const [i, p] of team.entries()) {
        const s = await post(p, { op: 'poll', ticket: states[i].ticket });
        verify(p, s, states[i].battle.inventory.worn[0]);
        const saved = room.inventory(p);
        for (const [id, uid] of records.get(p))
            assert.equal(saved.items.find(i => i.id === id)?.uid, uid);
    }
    console.log('四人战斗', rounds * 4, '次操作及等量重复请求，原装备 8，拾取', picked,
        '，唯一实例', seen.size, '，击杀', states.map(s => s.battle.inventory.kills));
} finally {
    await room.close();
}
