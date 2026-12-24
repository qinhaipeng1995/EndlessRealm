import {requestService,eligible} from '../shared/services.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startPartyServer } from '../server/party.mjs';
import { Battle } from '../shared/battle.ts';
import { createParty, addMember } from '../shared/party.ts';
import {
    armorName, createGear, gearStats, mastery, masteryCount, pieceStats, restoreGear,
    rollLoot, transact,
} from '../shared/equipment.ts';
import { recommend, recycleList, quickPreview } from '../shared/loadout.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { vaultPreview } from '../shared/vault.ts';

function add(s, slot, changes = {}) {
    const p = { ...s.items[0], slot, id: s.next++, quality: 0, ...changes };
    s.items.push(p);
    return p;
}
function command(b, mode, rare = false, slot = -1, quality = -1) {
    return {
        type: 'quick', mode, rare, slot, quality,
        preview: quickPreview(b.inventory, b.level, b.job, mode, rare, slot, quality),
    };
}

test('八部位沿用同一随机序列，只有四防具获得甲种，旧档原样保留', () => {
    const s = createGear(true, true);
    assert.deepEqual(restoreGear(s), s);
    for (let n = 0; n < 32; n++) {
        const rolls = [0, 0, n / 32, 0, 0, 0];
        const p = rollLoot(s, 5, true, () => rolls.shift());
        assert.equal(p.slot, Math.floor(n / 4));
        assert.equal(rolls.length, 0);
        const armor = (n >= 4 && n < 20) ? ['布甲','皮甲','轻甲','重甲'][n % 4] : '';
        assert.equal(armorName(p.armor), armor);
        s.items.push(p);
    }
    assert.deepEqual(restoreGear(s), s);
    assert.notEqual(vaultPreview(s.items[0]), vaultPreview({ ...s.items[0], armor: 'cloth' }));
    s.items[0].armor = 'cloth';
    assert.throws(() => restoreGear(s));
    delete s.items[0].armor;
    s.items[5].armor = 'silk';
    assert.throws(() => restoreGear(s));
});

test('满精通按四件基数叠加，附魔与套装不放大，转职和同版本换包立即重算', () => {
    const b = new Battle('法师');
    b.level = 20;
    const s = b.inventory = createGear(true, false);
    for (let i = 1; i <= 4; i++) {
        s.worn[i] = add(s, i, { armor: 'cloth', amount: 6, enchant: 'attack' }).id;
    }
    assert.equal(mastery('法师'), 'cloth');
    assert.equal(masteryCount(s, b.job), 4);
    assert.deepEqual(pieceStats(s.items[1]), { attack: 12, hp: 13, defense: 0 });
    assert.equal(pieceStats(s.items[1], b.job, true).attack, 13);
    assert.equal(b.stats.attack, 4 * 12 + 4 + Math.round(32 * 0.1));
    const original = s.revision;
    b.promote('星界召唤师');
    assert.equal(b.stats.attack, 4 * 12 + 4);
    assert.equal(s.revision, original);
    b.inventory = createGear(true, true);
    assert.equal(b.stats.attack, 12);
});

test('八槽推荐与穷举一致，预览保留锁定与同分原件，等级门槛不能绕过', () => {
    const b = new Battle('剑士');
    b.level = 20;
    const s = b.inventory = createGear(true, true);
    for (let i = 1; i < 8; i++) {
        const armor = i <= 4 ? 'light' : undefined;
        s.worn[i] = add(s, i, { armor, amount: 3, set: i % 3 }).id;
        add(s, i, { armor: armor && 'heavy', affix: 'hp', amount: 4, set: 1 });
    }
    const locked = s.items[0];
    const over = add(s, 0, { level: 21, quality: 5, plus: 15 });
    const alt = add(s, 0, { quality: 5 });
    locked.locked = true;
    assert.equal(transact(s, b.level, s.revision, over.id, 'toggle').ok, false);
    const copy = structuredClone(s);
    for (const mode of ['balanced','attack','survival']) {
        function score(worn) {
            const { attack, defense, hp } = gearStats({ ...s, worn }, b.job);
            return attack * (mode === 'attack' ? 50 : 25) +
                (defense * 10 + hp * 2) * (mode === 'survival' ? 2 : 1);
        }
        const worn = recommend(s, b.level, b.job, mode);
        assert.equal(worn[0], locked.id);
        let best = 0;
        for (let mask = 0; mask < 128; mask++) {
            best = Math.max(best, score(s.worn.map((id, i) =>
                i && (mask & (1 << (i - 1))) ? id + 1 : id)));
        }
        assert.equal(score(worn), best);
    }
    assert.deepEqual(s, copy);
    locked.locked = false;
    assert.equal(recommend(s, b.level, b.job, 'balanced')[0], alt.id);
    const a = command(b, 'attack');
    assert.equal(applyPartyAction(b, a), '');
    assert.equal(s.revision, 1);
    assert.ok(applyPartyAction(b, a));
    add(s, 0, { quality: 5 });
    assert.deepEqual(recommend(s, b.level, b.job, 'attack'), s.worn);
});

test('推荐、锁定、已养成和神器均受保护，失效预览、越界与重复确认不扣物品', () => {
    const b = new Battle();
    b.level = 20;
    const s = b.inventory = createGear(true, true);
    add(s, 1, { amount: 5 });
    for (const traits of [{locked:true},{fail:1},{plus:1},{enchant:'hp'},{quality:3}])
        add(s, 2, traits);
    const rare = add(s, 1, { quality: 2, set: 1 });
    const a = command(b, 'recycle', true, 1, 2);
    const spare = add(s, 1);
    assert.deepEqual(recycleList(s, b.level, b.job, false, -1), [spare]);
    assert.deepEqual(recycleList(s, b.level, b.job, true, 1, 2), [rare]);
    const copy = structuredClone(s);
    assert.ok(applyPartyAction(b, a));
    assert.ok(applyPartyAction(b, command(b, 'recycle', true, 8)));
    assert.ok(applyPartyAction(b, command(b, 'recycle', false, 1, 2)));
    assert.deepEqual(s, copy);
    b.player={x:94,y:213};
    const intent = {verb:'dismantle',ids:[rare.id]};
    assert.ok(applyPartyAction(b,requestService(b,intent)));
    const ok = requestService(b,{...intent,confirmedSingle:true});
    s.gold++;
    s.revision++;
    assert.equal(applyPartyAction(b, ok), '');
    assert.ok(applyPartyAction(b, ok));
    assert.equal(b.inventory.workshop.essence, 4);
    assert.ok(b.inventory.items.some(p=>p.id===spare.id));
});

test('好友房快捷分解并发重试和重启只入账一次', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'er16-gear-'));
    const db = join(dir, 'room.sqlite');
    let server = await startPartyServer({ db });
    t.after(async () => {
        await server.close();
        await rm(dir, { recursive: true, force: true });
    });
    await server.close();
    const party = createParty(51);
    const b = addMember(party, 1, '剑士');
    b.inventory = createGear(true, true);
    b.level = 10;
    add(b.inventory, 0);
    b.player={x:94,y:213};
    const fixture = new DatabaseSync(db);
    fixture.prepare('INSERT INTO rooms VALUES(?,?)').run('wx:314159', JSON.stringify(party));
    fixture.close();
    const action = requestService(b,{verb:'dismantle',ids:[2]});
    const request = async (op, ticket) => {
        const res = await fetch(server.url + '/party', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ eliteVersion: 2, op, ticket, platform: 'wx', room: '314159', seat: 1,
                requestId: 'quick-confirmed', action }),
        });
        assert.equal(res.status, 200);
        return res.json();
    };
    for (let i = 0; i < 2; i++) {
        if (i) await server.close();
        server = await startPartyServer({ db });
        const { ticket } = await request('join');
        for (const res of await Promise.all([request('act', ticket), request('act', ticket)])) {
            assert.equal(res.error, '');
            assert.equal(res.battle.inventory.workshop.essence, 1);
            assert.equal(res.battle.inventory.items.length, 1);
        }
    }
});
