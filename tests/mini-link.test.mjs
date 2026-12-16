import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { PartyLink } from '../client/partyLink.ts';
import { miniTransport } from '../client/mini/transport.ts';
import { hitHud, choosing } from '../client/mini/hud.ts';

test('好友战斗升级不中断走位，点开可暂存，单机仍暂停', () => {
    const b = new Battle();
    b.level = 2;
    b.points = 1;
    const s = { online: '123456', paused: false, stick: null, notice: '' };
    assert.equal(choosing(b, s), false);
    assert.equal(hitHud(335, 232, b, s), 'pick');
    s.picking = true;
    assert.equal(hitHud(195, 244, b, s), 0);
    assert.equal(hitHud(195, 560, b, s), 'later');
    s.online = undefined;
    s.picking = false;
    assert.equal(choosing(b, s), true);
    assert.equal(hitHud(195, 560, b, s), null);
});
test(
    '联机提交后丢包沿用同一编号，退出不会再轮询或重复结算',
    { timeout: 4000 },
    async () => {
        const ids = [],
            ops = [];
        const b = new Battle();
        const api = miniTransport(
            {
                request(o) {
                    ops.push(o.data.op);
                    if (o.data.op === 'act') {
                        ids.push(o.data.requestId);
                        if (ids.length === 1)
                            return o.fail(new Error('模拟响应遗失'));
                    }
                    o.success({
                        statusCode: 200,
                        data: {
                            ticket: 'test',
                            tick: ops.length,
                            battle: JSON.parse(JSON.stringify(b)),
                            peers: [],
                            error: '',
                        },
                    });
                },
            },
            '/party',
        );
        const done = Promise.withResolvers();
        const link = new PartyLink(
            { room: '123456', seat: 1, job: '剑士', platform: 'tt' },
            () => ({ x: 0, y: 0 }),
            () => {},
            done.reject,
            api,
        );
        try {
            await Promise.all([link.join(), link.join()]);
            link.send({ type: 'navigate', target: null }, done.resolve);
            link.send({ type: 'revive' }, () => done.reject(Error('重复提交')));
            assert.equal(await done.promise, '');
            assert.equal(link.busy, false);
            assert.equal(link.status, '');
        } finally {
            link.leave();
            link.leave();
        }
        assert.equal(ids.length, 2);
        assert.ok(ids[0] && ids[0] === ids[1]);
        assert.deepEqual(ops, ['join', 'move', 'act', 'act', 'leave']);
    },
);
