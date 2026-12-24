import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startPartyServer } from '../server/party.mjs';
import { createGear, awardGear } from '../shared/equipment.ts';
import { vaultPreview } from '../shared/vault.ts';

const SWORD = {
    platform: 'wx',
    account: '654321',
    job: '剑士',
    seat: 1,
    room: '111111',
};
const MAGE = { ...SWORD, job: '法师', room: '222222' };
async function fixture(t) {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const dir = await mkdtemp(join(tmpdir(), 'vault-api-'));
    const db = join(dir, 'world.sqlite');
    let server, sql;
    t.after(async () => {
        sql?.close();
        await server?.close();
        await rm(dir, { recursive: true, force: true });
    });
    async function restart() {
        await server?.close();
        server = await startPartyServer({ db, now: () => 10 });
    }
    await restart();
    sql = new DatabaseSync(db);
    async function send(who, op = 'join', args = {}, status = 200) {
        const res = await fetch(server.url + '/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ eliteVersion: 2, ...who, op, ...args }),
        });
        const body = await res.json();
        assert.equal(res.status, status, body.error);
        return body;
    }
    // 离线为两名角色各准备一件同号装备。服务端首次加载时分配稳定身份。
    for (const who of [SWORD, MAGE]) {
        const { ticket } = await send(who);
        await send(who, 'leave', { ticket });
        const person = [who.platform, who.account, who.job].join(':');
        const hero = JSON.parse(
            sql.prepare('SELECT state FROM travelers WHERE k=?').get(person)
                .state,
        );
        hero.inventory = createGear(true, true);
        awardGear(hero.inventory, 15, true, () => 0.2);
        Object.assign(hero.inventory.items[1], {
            locked: true,
            plus: 7,
            fail: 2,
            enchant: 'hp',
        });
        sql.prepare('UPDATE travelers SET state=? WHERE k=?').run(
            JSON.stringify(hero),
            person,
        );
    }
    return { sql, send, restart };
}
function action(state, type, requestId) {
    const item =
        type === 'deposit'
            ? state.battle.inventory.items[1]
            : state.vault.items[0];
    return {
        ticket: state.ticket,
        requestId,
        action: {
            type,
            id: item.id,
            revision: state.vault.revision,
            preview: vaultPreview(item),
        },
    };
}
test('真实 HTTP 共享仓库按平台及账号隔离，两职业并发争取同一件装备仅一次成功', async (t) => {
    const { send, restart } = await fixture(t);
    const sword = await send(SWORD);
    const original = sword.battle.inventory.items[1];
    assert.ok(original.uid);
    const stored = await send(SWORD, 'act', action(sword, 'deposit', 'put'));
    assert.equal(stored.error, '');
    assert.deepEqual(stored.vault.items, [original]);
    for (const who of [
        { ...SWORD, platform: 'tt' },
        { ...SWORD, account: '123456', seat: 2 },
    ]) {
        const other = await send(who);
        assert.deepEqual(other.vault, { items: [], revision: 0 });
        const denied = await send(who, 'act', {
            ...action(stored, 'withdraw', 'take'),
            ticket: other.ticket,
        });
        assert.ok(denied.error);
        assert.deepEqual(denied.battle.inventory, other.battle.inventory);
    }
    const mage = await send(MAGE);
    const owners = [SWORD, MAGE],
        states = [stored, mage];
    const moves = states.map((s) => action(s, 'withdraw', 'race'));
    const results = await Promise.all(
        owners.map((who, i) => send(who, 'act', moves[i])),
    );
    assert.equal(results.filter((r) => !r.error).length, 1);
    assert.equal(
        results
            .flatMap((r) => r.battle.inventory.items)
            .filter((p) => p.uid === original.uid).length,
        1,
    );
    await restart();
    for (const [i, who] of owners.entries()) {
        const current = await send(who);
        assert.deepEqual(current.vault, { items: [], revision: 2 });
        const retry = await send(who, 'act', {
            ...moves[i],
            ticket: current.ticket,
        });
        assert.equal(retry.error, results[i].error);
        assert.deepEqual(retry.battle.inventory, results[i].battle.inventory);
        await send(
            who,
            'act',
            {
                ...moves[i],
                ticket: current.ticket,
                action: { ...moves[i].action, id: 9 },
            },
            400,
        );
    }
});

test('仓库与角色写入后回执写入失败，存取均完整回滚，重连可原编号重试', async (t) => {
    const { send, sql, restart } = await fixture(t);
    const sword = await send(SWORD);
    const original = sword.battle.inventory.items[1];
    function records() {
        return ['travelers', 'vaults', 'visits', 'orders'].map((name) =>
            sql.prepare('SELECT * FROM ' + name + ' ORDER BY rowid').all(),
        );
    }
    for (const [who, type] of [
        [SWORD, 'deposit'],
        [MAGE, 'withdraw'],
    ]) {
        const state = await send(who);
        const move = action(state, type, 'transfer');
        const before = records();
        sql.exec(
            "CREATE TRIGGER abort_receipt BEFORE INSERT ON orders BEGIN SELECT RAISE(ABORT,'vault rollback test'); END",
        );
        const failure = await send(who, 'act', move, 500);
        assert.ok(failure.error);
        assert.deepEqual(records(), before);
        sql.exec('DROP TRIGGER abort_receipt');
        const back = await send(who);
        assert.deepEqual(back.battle.inventory, state.battle.inventory);
        assert.deepEqual(back.vault, state.vault);
        const success = await send(who, 'act', {
            ...move,
            ticket: back.ticket,
        });
        assert.equal(success.error, '');
        assert.equal(success.vault.revision, state.vault.revision + 1);
        await restart();
        const restored = await send(who);
        const retry = await send(who, 'act', {
            ...move,
            ticket: restored.ticket,
        });
        assert.equal(retry.error, '');
        assert.deepEqual(retry.vault, success.vault);
        assert.deepEqual(retry.battle.inventory, success.battle.inventory);
    }
    const src = await send(SWORD),
        dst = await send(MAGE);
    assert.deepEqual(dst.vault, { revision: 2, items: [] });
    assert.equal(src.battle.inventory.items.length, 1);
    assert.deepEqual(dst.battle.inventory.items[2], { ...original, id: 3 });
    assert.notEqual(dst.battle.inventory.items[1].uid, original.uid);
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM orders').get().n, 2);
});
