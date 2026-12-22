import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyLink } from '../client/partyLink.ts';
import { Battle } from '../shared/battle.ts';
import { drawPeers } from '../client/mini/peers.ts';
import { applyPeerImpact } from '../client/motion.ts';

function room() {
    let now = 0;
    const link = new PartyLink(
        { platform: 'wx', room: '123456', seat: 1, job: '剑士' },
        () => ({ x: 0, y: 0 }),
        () => {},
        assert.fail,
        { now: () => now },
    );
    const b = new Battle();
    return {
        link,
        send(ms, peers, room) {
            now = ms;
            link.process({
                tick: ms,
                battle: JSON.parse(JSON.stringify(b)),
                peers,
                room,
                seat: 1,
            });
        },
    };
}
function actor(x, seat = 2, hp = 100) {
    return {
        seat,
        hp,
        player: { x, y: 0 },
        moving: true,
        job: '法师',
        facing: 1,
        maxHealth: 100,
    };
}
test('按队友真实位移独立推进步幅，贴墙、延迟和掉线停步', () => {
    const { link, send } = room();
    send(0, [actor(0), actor(0, 3)]);
    send(50, [actor(8), actor(0, 3)]);
    link.interpolate(75);
    const [a, b] = link.peers;
    assert.equal(a.player.x, 4);
    assert.ok(a.walk.phase > 0);
    assert.equal(b.walk.phase, 0);
    assert.equal(b.walk.weight, 0);
    link.interpolate(100);
    const old = a.walk.phase;
    send(100, [actor(16), actor(4, 3)]);
    link.interpolate(150);
    assert.ok(link.peers[0].walk.phase > old);
    assert.ok(link.peers[1].walk.phase < link.peers[0].walk.phase);
    link.interpolate(250);
    assert.equal(link.peers[0].walk.weight, 0);
    link.interpolate(900);
    assert.equal(link.peers[0].walk.phase, 0);
});
test('传送、倒地、救起、重入和切换世界清空旧步态', () => {
    const { link, send } = room();
    send(0, [actor(0)]);
    send(50, [actor(8)]);
    link.interpolate(100);
    for (const [ms, p, room] of [
        [100, actor(500)],
        [150, actor(503, 2, 0)],
        [200, actor(505)],
        [250, actor(507), '654321'],
    ]) {
        const old = link.peers[0].walk;
        send(ms, [p], room);
        link.interpolate(ms + 20);
        assert.notEqual(link.peers[0].walk, old);
        assert.equal(link.peers[0].walk.phase, 0);
    }
    send(300, []);
    send(350, [actor(12)]);
    assert.equal(link.peers[0].walk.phase, 0);
});
test('受击按服务器时间连续播放，旧快照不误报，倒地优先', () => {
    const { link, send } = room();
    send(0, [{ ...actor(0), hurtMs: 25 }]);
    link.interpolate(25);
    link.interpolate(50);
    const peer = link.peers[0];
    assert.equal(peer.hurtMs, 75);
    const shifts = [];
    const pen = { translate: (x) => shifts.push(x), rotate() {} };
    applyPeerImpact(pen, peer, true);
    applyPeerImpact(pen, peer, false);
    applyPeerImpact(pen, { ...peer, hp: 0 }, false);
    link.interpolate(150);
    applyPeerImpact(pen, peer, false);
    assert.deepEqual(shifts, [-2, -4]);
    send(180, [actor(0, 2, 80)]);
    link.interpolate(200);
    assert.equal(link.peers[0].hurtMs, undefined);
});
for (const job of ['法师', '剑士']) {
    test(job + ' 静止受击、出手、倒地和待机实际取帧', () => {
        const log = [];
        const g = new Proxy(
            { drawImage: (...a) => log.push(a.slice(0, 3)) },
            { get: (o, k) => o[k] ?? (() => {}) },
        );
        const images = {
            hero_states: { width: 300, height: 200 },
            mage: { width: 400, height: 200 },
            hero_moves: { width: 400, height: 200 },
        };
        const p = { ...actor(70), job, moving: false, hurtMs: 55 };
        const paint = () =>
            drawPeers(g, { player: { x: 0, y: 0 }, timer: 500 }, [p], images);
        paint();
        p.ready = true;
        paint();
        p.hp = 0;
        paint();
        p.hp = 100;
        p.ready = false;
        delete p.hurtMs;
        paint();
        const row = job === '法师' ? 100 : 0;
        assert.deepEqual(log, [
            [images.hero_states, 100, row],
            [job === '法师' ? images.mage : images.hero_moves, 0, 100],
            [images.hero_states, 200, row],
            [images.hero_states, 0, row],
        ]);
    });
}
