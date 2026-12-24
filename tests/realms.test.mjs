import { mergeBossRecords } from '../shared/bossRecords.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startPartyServer } from '../server/party.mjs';
import { createGear, awardGear } from '../shared/equipment.ts';
import { vaultPreview } from '../shared/vault.ts';
import { ruinAt } from '../shared/ruins.ts';

const A = { room: '100001', seat: 1 };
const B = { room: '100002', seat: 3 };
const WHO = { account: '200001', platform: 'wx', job: '剑士' };
const PERSON = 'wx:200001:剑士';
const change = (target, requestId) => ({
    op: 'act',
    requestId,
    action: { type: 'switch', ...target },
});

async function fixture(t) {
    // 只冻结战斗定时器，避免 HTTP 请求耗时改变抽查到的生命、掉落和怪物。
    t.mock.timers.enable({ apis: ['setInterval'] });
    const dir = await mkdtemp(join(tmpdir(), 'wilderness-realms-'));
    const db = join(dir, 'rooms.sqlite');
    let server,
        sql,
        time = 0;
    t.after(async () => {
        sql?.close();
        await server?.close();
        await rm(dir, { recursive: true, force: true });
    });
    async function restart() {
        await server?.close();
        server = await startPartyServer({ port: 0, db, now: () => time });
    }
    await restart();
    sql = new DatabaseSync(db);
    async function request(place, params = {}, status = 200) {
        const res = await fetch(server.url + '/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ eliteVersion: 2, ...WHO, ...place, op: 'join', ...params }),
        });
        const body = await res.json();
        assert.equal(
            res.status,
            status,
            JSON.stringify([place, params.op, body.error]),
        );
        return body;
    }
    // 从真实新建的账号开始，离线写入中期角色作为可重复的测试数据。
    const first = await request(A);
    await request(A, { op: 'leave', ticket: first.ticket });
    const hero = JSON.parse(
        sql.prepare('SELECT state FROM travelers WHERE k=?').get(PERSON).state,
    );
    hero.inventory = createGear(true, true);
    awardGear(hero.inventory, 25, true, () => 0);
    hero.inventory.items[0].plus = 6;
    hero.inventory.items[1].enchant = 'attack';
    hero.level = 25;
    hero.hp = 23;
    hero.ranks[0] = 4;
    hero.attack = 233;
    sql.prepare('UPDATE travelers SET state=? WHERE k=?').run(
        JSON.stringify(hero),
        PERSON,
    );
    const seed = sql
        .prepare('SELECT state FROM arenas WHERE k=?')
        .get('wx:' + A.room);
    const arena = JSON.parse(seed.state);
    arena.tick = 330;
    arena.wave = 8;
    arena.explored['8,1'] = true;
    arena.enemies[0].hp = 1;
    sql.prepare('UPDATE arenas SET state=? WHERE k=?').run(
        JSON.stringify(arena),
        'wx:' + A.room,
    );
    return {
        request,
        restart,
        sql,
        expire: () => {
            time += 5000;
        },
    };
}

test('星辉秘匣与角色资产原子入档，换房和服务重启后不重复发奖，跨平台隔离', async (t) => {
    const { request, restart, sql } = await fixture(t);
    const key = 'wx:' + A.room;
    // 屏蔽测试角色自带的火环与雷击，避免同一帧击杀奖励混入秘匣收入。
    const hero = JSON.parse(
        sql.prepare('SELECT state FROM travelers WHERE k=?').get(PERSON).state,
    );
    hero.fire = hero.bolt = 5000;
    sql.prepare('UPDATE travelers SET state=? WHERE k=?').run(
        JSON.stringify(hero),
        PERSON,
    );
    const visit = JSON.parse(
        sql
            .prepare('SELECT state FROM visits WHERE person=? AND place=?')
            .get(PERSON, key).state,
    );
    const r = ruinAt(visit.world, -1, 0);
    visit.world.ruins = { [r.key]: 7 };
    visit.player = { ...r.gate };
    sql.prepare('UPDATE visits SET state=? WHERE person=? AND place=?').run(
        JSON.stringify(visit),
        PERSON,
        key,
    );
    await restart();
    const entered = await request(A);
    const before = entered.battle.inventory;
    assert.equal(entered.battle.world.ruins[r.key], 7);
    sql.exec(
        "CREATE TRIGGER fail_ruin BEFORE INSERT ON visits BEGIN SELECT RAISE(ABORT,'simulated ruin rollback'); END",
    );
    t.mock.timers.tick(50);
    sql.exec('DROP TRIGGER fail_ruin');
    const retry = await request(A);
    assert.deepEqual(retry.battle.inventory, before);
    assert.equal(retry.battle.world.ruins[r.key], 7);
    const { ticket } = retry;
    t.mock.timers.tick(50);
    const won = await request(A, { ticket, op: 'poll' });
    assert.equal(won.battle.world.ruins[r.key], 8);
    assert.equal(won.battle.inventory.gold, before.gold + r.gold);
    assert.equal(won.battle.inventory.stones, before.stones + r.stones);
    const other = await request(A, { ticket, ...change(B, 'ruin-transfer') });
    assert.equal(other.battle.world.ruins, undefined);
    assert.deepEqual(other.battle.inventory, won.battle.inventory);
    await restart();
    const back = await request(A);
    assert.equal(back.battle.world.ruins[r.key], 8);
    t.mock.timers.tick(50);
    const saved = await request(A, { ticket: back.ticket, op: 'poll' });
    assert.equal(saved.battle.inventory.gold, won.battle.inventory.gold);
    const separate = await request(A, { platform: 'tt' });
    assert.equal(separate.battle.world.ruins, undefined);
    assert.equal(separate.battle.level, 1);
});

test('HTTP 连续 100 个来回，角色与装备完全一致，位置标记、敌人、探索和波次按世界保存', async (t) => {
    const { request, sql } = await fixture(t);
    const first = await request(A);
    const { ticket } = first;
    const marked = await request(A, {
        ticket,
        op: 'act',
        requestId: 'mark',
        action: { type: 'navigate', target: { x: 159, y: 411 } },
    });
    assert.equal(marked.error, '');
    assert.ok(marked.battle.world.waypoint);
    const maps = new Map([[A, marked]]);
    let from = A;
    for (let i = 0; i < 200; i++) {
        const to = from === A ? B : A;
        const s = await request(from, { ticket, ...change(to, 'move-' + i) });
        assert.equal(s.error, '');
        assert.equal(s.room, to.room);
        assert.equal(s.seat, to.seat);
        assert.equal(s.ticket, ticket);
        assert.deepEqual(s.battle.inventory, first.battle.inventory);
        assert.equal(s.battle.hp, 23);
        assert.equal(s.battle.level, 25);
        assert.equal(s.battle.attack, 233);
        assert.deepEqual(s.battle.ranks, first.battle.ranks);
        if (!maps.has(to)) {
            assert.equal(s.battle.world.waypoint, undefined);
            assert.equal(s.battle.world.explored['8,1'], undefined);
            assert.equal(s.battle.wave, 1);
            maps.set(to, s);
        }
        const expected = maps.get(to);
        assert.equal(s.tick, expected.tick);
        assert.equal(s.battle.wave, expected.battle.wave);
        assert.deepEqual(s.battle.enemies, expected.battle.enemies);
        assert.deepEqual(s.battle.world, expected.battle.world);
        assert.equal(s.places.length, 2);
        from = to;
    }
    assert.equal(sql.prepare('SELECT count(*) AS n FROM travelers').get().n, 1);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM visits').get().n, 2);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM orders').get().n, 201);
});

test('固定席位与平台隔离，冲突返回原房，创建者离线后队友能继续', async (t) => {
    const { request } = await fixture(t);
    const { ticket } = await request(A);
    const friend = { account: '200002' };
    await request(A, friend, 409);
    await request(A, { seat: 2 }, 409);
    await request(A, { job: '法师' }, 409);
    const tt = await request(A, { platform: 'tt' });
    assert.equal(tt.battle.level, 1);
    assert.equal(tt.battle.inventory.items.length, 0);
    const partner = await request(A, { ...friend, seat: 2 });
    assert.equal(partner.peers.length, 1);
    const blocker = await request(B, { account: '200003' });
    const fail = await request(A, { ticket, ...change(B, 'occupied') });
    assert.match(fail.error, /席位/);
    assert.equal(fail.room, A.room);
    await request(B, {
        op: 'leave',
        account: '200003',
        ticket: blocker.ticket,
    });
    await request(B, { ...friend, job: '法师' }, 409);
    await request(A, { ticket, op: 'leave' });
    t.mock.timers.tick(150);
    const playing = await request(A, {
        ...friend,
        seat: 2,
        ticket: partner.ticket,
        op: 'poll',
    });
    assert.ok(playing.tick > partner.tick);
    assert.equal(playing.peers.length, 0);
    await request(A, { account: '200003' }, 409);
});

test('换房丢包重试、旧输入拒绝、超时重连与重启后旧回执不二次切换', async (t) => {
    const { request, restart, expire } = await fixture(t);
    const { ticket } = await request(A);
    const command = change(B, 'once');
    const switched = await request(A, { ticket, ...command });
    assert.equal(switched.room, B.room);
    assert.equal((await request(A, { ticket, ...command })).room, B.room);
    await request(A, { ticket, op: 'move', seq: 1, x: 1, y: 0 }, 409);
    await request(A, {}, 409);
    await request(A, { ticket, ...change({ ...B, seat: 2 }, 'once') }, 400);
    expire();
    await request(B, { ticket, op: 'poll' }, 409);
    const back = await request(B);
    assert.notEqual(back.ticket, ticket);
    await request(B, { ticket, op: 'poll' }, 409);
    assert.deepEqual(back.battle.inventory, switched.battle.inventory);
    const again = await request(B, {
        ticket: back.ticket,
        ...change(A, 'back'),
    });
    assert.equal(again.room, A.room);
    await restart();
    const current = await request(A);
    const replay = await request(A, { ticket: current.ticket, ...command });
    assert.equal(replay.room, A.room);
    assert.deepEqual(replay.battle.inventory, switched.battle.inventory);
});

test('SQLite 回执写入失败时撤销整个换房，原连接可重试', async (t) => {
    const { request, sql } = await fixture(t);
    const { ticket, battle } = await request(A);
    sql.exec(
        "CREATE TRIGGER fail_order BEFORE INSERT ON orders BEGIN SELECT RAISE(ABORT,'simulated rollback'); END",
    );
    const command = { ticket, ...change(B, 'retry') };
    const failed = await request(A, command);
    assert.match(failed.error, /未提交/);
    assert.equal(failed.room, A.room);
    const current = await request(A, { ticket, op: 'poll' });
    assert.deepEqual(current.battle.inventory, battle.inventory);
    assert.equal(
        sql.prepare('SELECT place FROM travelers WHERE k=?').get(PERSON).place,
        'wx:' + A.room,
    );
    for (const table of ['visits', 'seats', 'arenas']) {
        assert.equal(
            sql.prepare('SELECT count(*) AS n FROM ' + table).get().n,
            1,
        );
    }
    assert.equal(sql.prepare('SELECT count(*) AS n FROM orders').get().n, 0);
    sql.exec('DROP TRIGGER fail_order');
    assert.equal((await request(A, command)).room, B.room);
});

test('仓库存放遇到 SQL 故障时背包和仓库同步回滚，重连后可安全重试', async (t) => {
    const { request, sql } = await fixture(t);
    const { ticket, battle } = await request(A);
    const piece = battle.inventory.items[1];
    const deposit = {
        op: 'act',
        requestId: 'retry-deposit',
        action: {
            type: 'deposit',
            id: piece.id,
            revision: 0,
            preview: vaultPreview(piece),
        },
    };
    sql.exec(
        "CREATE TRIGGER fail_vault BEFORE INSERT ON vaults BEGIN SELECT RAISE(ABORT,'simulated vault failure'); END",
    );
    const result = await request(A, { ticket, ...deposit }, 500);
    assert.match(result.error, /重新进入/);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM orders').get().n, 0);
    assert.equal(sql.prepare('SELECT count(*) AS n FROM vaults').get().n, 0);
    sql.exec('DROP TRIGGER fail_vault');
    const restored = await request(A);
    assert.deepEqual(restored.battle.inventory, battle.inventory);
    assert.equal(restored.vault.items.length, 0);
    const stored = await request(A, { ticket: restored.ticket, ...deposit });
    assert.equal(stored.error, '');
    assert.deepEqual(stored.vault.items, [piece]);
    assert.equal(stored.battle.inventory.items.length, 1);
});

test('跨世界仓库操作重放只移动一件，另一职业可取出，其他平台独立', async (t) => {
    const { request } = await fixture(t);
    const { ticket, battle } = await request(A);
    const piece = battle.inventory.items[1];
    const deposit = {
        ticket,
        op: 'act',
        requestId: 'store',
        action: {
            type: 'deposit',
            id: piece.id,
            revision: 0,
            preview: vaultPreview(piece),
        },
    };
    const saved = await request(A, deposit);
    assert.equal(saved.error, '');
    assert.equal(saved.battle.inventory.items.length, 1);
    assert.equal(saved.vault.items.length, 1);
    await request(A, { ticket, ...change(B, 'next') });
    const repeat = await request(A, deposit);
    assert.equal(repeat.room, B.room);
    assert.deepEqual(repeat.vault, saved.vault);
    assert.equal((await request(A, { platform: 'tt' })).vault.items.length, 0);
    const mage = await request(A, { job: '法师' });
    const withdraw = {
        op: 'act',
        job: '法师',
        ticket: mage.ticket,
        requestId: 'take',
        action: {
            type: 'withdraw',
            id: mage.vault.items[0].id,
            revision: mage.vault.revision,
            preview: vaultPreview(mage.vault.items[0]),
        },
    };
    const result = await request(A, withdraw);
    assert.equal(result.error, '');
    assert.equal(result.vault.items.length, 0);
    assert.deepEqual(result.battle.inventory.items, [piece]);
    assert.deepEqual(
        (await request(A, withdraw)).battle.inventory,
        result.battle.inventory,
    );
    assert.equal(
        (await request(B, { ticket, op: 'poll' })).vault.items.length,
        0,
    );
});
test('另一职业离开后旧拒绝仍有效，只有新指令能进入；精简移动包省略仓库和历史', async (t) => {
    const { request } = await fixture(t);
    const { ticket } = await request(A);
    const sibling = await request(B, { job: '法师' });
    const move = { ticket, op: 'move', seq: 1, x: 0, y: 0, compact: true };
    const light = await request(A, move);
    assert.ok(light.battle);
    assert.equal(light.vault, undefined);
    assert.equal(light.places, undefined);
    const command = { ticket, ...change(B, 'blocked') };
    const first = await request(A, command);
    assert.match(first.error, /另一角色/);
    await request(B, { job: '法师', ticket: sibling.ticket, op: 'leave' });
    const repeated = await request(A, command);
    assert.equal(repeated.error, first.error);
    assert.equal(repeated.room, A.room);
    assert.equal(
        (await request(A, { ticket, ...change(B, 'new') })).room,
        B.room,
    );
});

test('首领奖励按平台账号合计，跨职业换房和重启不重复，旧档从零开始', async (t) => {
    const { request, restart, sql } = await fixture(t);
    const records = mergeBossRecords();
    records.king.count = 3;
    records.king.qualities[5] = 1;
    const row = sql
        .prepare('SELECT state FROM travelers WHERE k=?')
        .get(PERSON);
    const sword = JSON.parse(row.state);
    delete sword.bossRecords;
    const set = sql.prepare('UPDATE travelers SET state=? WHERE k=?');
    set.run(JSON.stringify(sword), PERSON);
    const legacy = await request(A);
    assert.deepEqual(legacy.accountBossRecords, mergeBossRecords());
    await request(A, { op: 'leave', ticket: legacy.ticket });
    set.run(JSON.stringify({ ...sword, bossRecords: records }), PERSON);
    const mage = await request(B, { job: '法师' });
    assert.deepEqual(mage.accountBossRecords, records);
    await request(B, { job: '法师', op: 'leave', ticket: mage.ticket });
    records.king.count = 2;
    const caster = JSON.parse(
        sql
            .prepare('SELECT state FROM travelers WHERE k=?')
            .get('wx:200001:法师').state,
    );
    set.run(
        JSON.stringify({ ...caster, bossRecords: records }),
        'wx:200001:法师',
    );
    const current = await request(A);
    assert.equal(current.accountBossRecords.king.count, 5);
    const dest = await request(A, {
        ticket: current.ticket,
        ...change(B, 'bounty-transfer'),
    });
    assert.equal(dest.error, '');
    assert.equal(dest.accountBossRecords.king.qualities[5], 2);
    assert.equal(dest.battle.bossRecords.king.count, 3);
    await restart();
    assert.deepEqual(
        (await request(B)).accountBossRecords,
        dest.accountBossRecords,
    );
    assert.deepEqual(
        (await request(B, { platform: 'tt' })).accountBossRecords,
        mergeBossRecords(),
    );
});

test('UX16 同角色短时掉线保留本房战报，主动离开后重计',async t=>{
    const {request,expire}=await fixture(t);
    const first=await request(A);
    t.mock.timers.tick(150);
    const b=(await request(A,{ticket:first.ticket,op:'poll'})).battle;
    assert(b.journal.elapsed>0);
    expire();
    const back=await request(A);
    assert.deepEqual(back.battle.journal,b.journal);
    await request(A,{ticket:back.ticket,op:'leave'});
    const next=await request(A);
    assert.equal(next.battle.journal.elapsed,0);
});
