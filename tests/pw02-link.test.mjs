import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { Battle } from '../shared/battle.ts';
import { ELITES } from '../configs/elites.ts';
import { PartyLink } from '../client/partyLink.ts';

async function connection(t, simulate) {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
    const calls = [], failed = [], completed = [], updates = [];
    const ok = {
        statusCode: 200,
        data: { ticket: 'room', eliteVersion: ELITES.version, tick: 0,
            battle: new Battle(), peers: [], error: '' },
    };
    const link = new PartyLink(
        { platform: 'wx', room: '123456', seat: 1, job: '剑士' },
        () => ({ x: 0, y: 0 }), () => updates.push(Date.now()), e => failed.push(e),
        {
            now: () => Date.now(), requestId: () => 'one',
            async request(data) {
                calls.push(data);
                if (data.op === 'act' || data.op === 'poll') return simulate(data, ok);
                return ok;
            },
        },
    );
    const tick = async ms => { t.mock.timers.tick(ms); await flush(); };
    await link.join();
    await flush();
    link.send({ type: 'gear', id: 1, verb: 'toggle' }, e => completed.push(e));
    await tick(50);
    t.after(() => link.leave());
    return { link, calls, failed, completed, updates, tick };
}

test('两次无回调期间只补一次只读心跳，迟到的心跳不能覆盖装备回执', async t => {
    const probe = Promise.withResolvers();
    let n = 0;
    const { calls, completed, updates, tick, link } = await connection(t, (msg, ok) => {
        if (msg.op === 'poll') return probe.promise;
        if (++n < 3) return new Promise((_, reject) => setTimeout(() => reject(Error()), 2500));
        return ok;
    });
    await tick(2500);
    await tick(600);
    await tick(600);
    const polls = calls.filter(c => c.op === 'poll');
    assert.equal(polls.length, 1);
    assert.equal(polls[0].ticket, 'room');
    assert.ok(!('action' in polls[0]) && !('requestId' in polls[0]));
    assert.equal(link.busy, true);
    await tick(1900);
    await tick(600);
    const count = updates.length;
    probe.resolve({ statusCode: 409, data: { error: '旧心跳' } });
    await flush();
    assert.equal(updates.length, count);
    assert.equal(link.active, true);
    assert.deepEqual(completed, ['']);
    assert.deepEqual(calls.map(c => c.op), ['join','move','act','act','poll','act']);
});

test('缺失装备字段的快照不能确认成功，重复异常停止重试并清除心跳', async t => {
    const { calls, completed, failed, tick } = await connection(t, (_, ok) => {
        const bad = structuredClone(ok);
        delete bad.data.battle.inventory;
        return bad;
    });
    await tick(600);
    await tick(5000);
    assert.deepEqual(failed, ['联机数据不完整']);
    assert.deepEqual(completed, []);
    assert.deepEqual(calls.map(c => c.op), ['join','move','act','act','leave']);
    assert.deepEqual(calls[2], calls[3]);
});

test('席位被接替后不再重试、续期或自动抢回', async t => {
    const { calls, completed, failed, tick } = await connection(t, () => ({
        statusCode: 409, data: { error: '席位已被接替' },
    }));
    await tick(6000);
    assert.deepEqual(failed, ['席位已被接替']);
    assert.deepEqual(completed, []);
    assert.deepEqual(calls.map(c => c.op), ['join','move','act','leave']);
});
