import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { PartyLink } from '../client/partyLink.ts';
import { miniTransport } from '../client/mini/transport.ts';
import { gearPreview, wearContext } from '../shared/equipment.ts';
import { openRoom, players, checkGear } from './pw02-room.mjs';

const room = await openRoom();
const team = [];
const errors = [];
const pending = new Set();
const delay = [30, 120, 55, 95, 160, 45];
async function until(condition, reason, timeout = 10000) {
    const end = Date.now() + timeout;
    while (!condition()) {
        if (errors.length) throw errors[0];
        if (Date.now() >= end) assert.fail(reason);
        await sleep(25);
    }
}
async function post(data) {
    const r = await fetch(room.url + '/party', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
    });
    return { statusCode: r.status, data: await r.json() };
}
function user(opts) {
    const p = {
        opts, seq: opts.seat, attempts: [], disconnected: '', orders: 0,
        worn: 0, offline: 0, mode: '', completed: 0, aborted: 0,
    };
    async function transmit(o) {
        const msg = o.data;
        const act = msg.op === 'act';
        if (act) p.attempts.push(msg);
        if (Date.now() < p.offline) return; // 请求和宿主回调同时消失
        const mode = act ? p.mode : '';
        if (act) p.mode = '';
        await sleep(delay[p.seq++ % delay.length]);
        if (mode === '丢请求') return o.fail(Error('未到达'));
        if (mode === '短断' || mode === '长断') {
            p.offline = Date.now() + (mode === '短断' ? 3300 : 5000);
            return;
        }
        const reply = await post(msg);
        if (mode === '断回执') {
            p.offline = Date.now() + 5000;
            return;
        }
        if (mode === '丢回执') return o.fail(Error('已提交，回执丢失'));
        if (mode === '截断') return o.success({ statusCode: 200, data: '{"ticket":' });
        if (mode === '重复') {
            const duplicate = await post(msg);
            assert.equal(duplicate.statusCode, 200);
            assert.equal(duplicate.data.error, '');
            assert.deepEqual(duplicate.data.battle.inventory.worn, reply.data.battle.inventory.worn);
        }
        if (mode === '迟到') await sleep(4100);
        await sleep(delay[p.seq++ % delay.length]);
        o.success(reply);
    }
    p.join = async () => {
        p.disconnected = '';
        const api = miniTransport({
            request(o) {
                const task = transmit(o).catch(e => { errors.push(e); o.fail(e); });
                pending.add(task);
                task.finally(() => pending.delete(task));
                return { abort() { p.aborted++; } };
            },
        }, room.url + '/party');
        p.link = new PartyLink(opts, () => ({ x: 0, y: 0 }),
            b => { p.b = b; }, msg => { p.disconnected = msg; }, api);
        await p.link.join();
        assert.ok(p.link.active, p.disconnected);
        p.ids = checkGear(p.b.inventory, p.worn, p.ids);
    };
    p.toggle = async (id, mode) => {
        const b = p.b;
        const count = p.completed;
        p.mode = mode;
        p.attempts = [];
        let issue;
        const action = {
            type: 'gear', verb: 'toggle', id,
            preview: gearPreview(b.inventory, id),
            context: wearContext(b.job, b.level, b.extras[3]),
        };
        p.link.send(action, message => { issue = message; p.completed++; });
        p.link.send(action, () => errors.push(Error('同一操作重复提交')));
        await until(() => p.completed !== count || p.disconnected, '请求无结果 ' + mode);
        assert.ok(p.attempts.length);
        for (const a of p.attempts) assert.deepEqual(a, p.attempts[0]);
        const hard = mode === '断回执' || mode === '长断';
        if (mode !== '长断') {
            p.worn = id === p.worn ? 0 : id;
            p.orders++;
        }
        if (hard) {
            assert.match(p.disconnected, /连接已关闭/);
            assert.equal(p.completed, count);
            await p.join();
        } else {
            assert.equal(p.disconnected, '', '意外掉线 ' + mode + '，发包次数 ' + p.attempts.length);
            assert.equal(issue, '');
            assert.equal(p.completed, count + 1);
            assert.equal(p.link.busy, false);
        }
        p.verify();
    };
    p.verify = () => {
        checkGear(p.b.inventory, p.worn, p.ids);
        checkGear(room.inventory(p.opts), p.worn, p.ids);
        const receipts = room.orders(p.opts);
        assert.equal(receipts.length, p.orders);
        assert.ok(receipts.every(r => r.result === ''));
    };
    return p;
}

async function sync() {
    await until(() => team.every(p => p.link.peers.length === 3 &&
        p.link.peers.every(peer => peer.look.sets[0] === team[peer.seat - 1].worn - 1)),
        '三名队友外观未收敛');
    for (const p of team) p.verify();
    assert.deepEqual(errors, []);
}
async function run(platform) {
    team.length = 0;
    team.push(...players(platform).map(user));
    await Promise.all(team.map(p => p.join()));
    await sync();
    const uids = team.flatMap(p => p.ids.map(([,id]) => id));
    assert.equal(new Set(uids).size, 8);
    const modes = ['丢请求', '丢回执', '重复', '迟到'];
    for (const id of [1, 2]) {
        await Promise.all(team.map((p, i) => p.toggle(id, modes[(i + id - 1) % 4])));
        await sync();
    }
    console.log(platform, '四人同时穿戴和替换，抖动、丢请求、丢回执、重复到达和迟到回调通过');
    const [a,b,c,d] = team;
    await Promise.allSettled([
        a.toggle(2, '短断'), b.toggle(2, '长断'),
        c.toggle(2, '断回执'), d.toggle(2, '截断'),
    ]).then(results => {
        results.forEach((r, i) => console.log(platform, '席位', i+1,
            '发包', team[i].attempts.length, '超时中止累计', team[i].aborted,
            r.status === 'fulfilled' ? '通过' : r.reason.message));
        const failed = results.find(r => r.status === 'rejected');
        if (failed) throw failed.reason;
    });
    await sync();
    const old = c.attempts[0];
    const replay = async () => {
        assert.equal((await post(old)).statusCode, 409, '旧连接不能写入');
        const current = { ...old, ticket: c.link.ticket };
        const repeated = await post(current);
        assert.equal(repeated.statusCode, 200);
        assert.equal(repeated.data.error, '');
        checkGear(repeated.data.battle.inventory, c.worn, c.ids);
        const changed = await post({ ...current, action: { ...old.action, id: 1 } });
        assert.equal(changed.statusCode, 400, '不能复用编号执行另一动作');
        c.verify();
    };
    await replay();
    await Promise.all(team.map(p => p.toggle(1, '正常')));
    await sync();
    await replay();
    await Promise.all(team.map(p => p.toggle(2, '正常')));
    await sync();
    for (const p of team) p.link.leave();
    // 旧服务的离房请求收到响应后再更换端口，避免慢请求被测试自身断开。
    await until(() => pending.size === 0, '重启前离房请求未完成');
    assert.deepEqual(errors, []);
    await room.restart();
    await Promise.all(team.map(p => p.join()));
    await sync();
    await replay();
    console.log(platform, '重连、继续换装、重启后回放旧请求通过，8 件原装备，成功事务',
        team.reduce((n, p) => n + p.orders, 0));
    for (const p of team) p.link.leave();
    await until(() => pending.size === 0, '切换平台前离房请求未完成');
    assert.deepEqual(errors, []);
}
try {
    for (const platform of ['wx','tt']) await run(platform);
    assert.deepEqual(errors, []);
} finally {
    for (const p of team) p.link.leave();
    await Promise.allSettled([...pending]);
    await room.close();
}
