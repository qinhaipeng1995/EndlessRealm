import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { drawStarShot } from '../client/mini/starArt.ts';
import { createParty, addMember, tickParty } from '../shared/party.ts';
import { gait, movingPose, runFrame, lean } from '../client/motion.ts';
import { RULES } from '../configs/battle.ts';

function targets(b, offsets) {
    b.attack = 0;
    b.enemies = offsets.map(([x, y], id) => ({
        ...b.enemies[0], id: id + 1, hp: 999,
        x: b.player.x + x, y: b.player.y + y,
    }));
}

for (const job of ['剑士', '法师']) {
    test(job + '优先前方最近目标，前摇反向仍可移动，命中不夺朝向', () => {
        const b = new Battle(job);
        b.advanceActor(16, { x: 1, y: 0 });
        targets(b, [[-45, 0], [80, 0], [52, 0]]);
        b.act();
        assert.equal(b.pending.id, 3);
        const x = b.player.x;
        b.advanceActor(RULES.windup, { x: -1, y: 0 });
        assert.ok(b.player.x < x);
        assert.equal(b.facing, -1);
        // 反向移动时仍在敌人身体之外，先前目标离场。
        b.enemies.shift();
        b.act();
        assert.equal(b.facing, -1);
        assert.ok(b.enemies.every(e => e.hp === 999));
        assert.equal(b.attack, 0);
    });
    test(job + '前方超距时不背击', () => {
        const b = new Battle(job);
        targets(b, [[-52, 0], [b.range + 1, 0]]);
        b.act();
        assert.equal(b.pending, undefined);
        assert.equal(b.facing, 1);
    });
}

test('垂直输入过滤左右漂移，松手保留向上选敌', () => {
    const b = new Battle();
    b.advanceActor(16, { x: -1, y: 0 });
    b.advanceActor(16, { x: 0.08, y: -1 });
    b.advanceActor(16, { x: 0.05, y: 0 });
    b.advanceActor(16, { x: 0, y: 0 });
    targets(b, [[0, 10], [0, -60]]);
    b.act();
    assert.equal(b.facing, -1);
    assert.equal(b.pending.id, 2);
});

test('跑步按距离推进，重复绘制不重复迈步，走攻减小踏步并回正', () => {
    const b = new Battle();
    gait(b);
    const frames = new Set();
    for (let i = 0; i < 20; i++) {
        b.timer += 17;
        b.player.x += RULES.speed * 0.017;
        const state = gait(b);
        const phase = state.phase;
        frames.add(runFrame(phase));
        assert.equal(gait(b).phase, phase);
    }
    assert.equal(frames.size, 4);
    const pose = movingPose(b, gait(b), { angle: 0, time: 60 });
    assert.ok(pose.x > 0 && pose.x < 3);
    assert.equal(lean(false, 260), 0);
    b.timer += 100;
    assert.equal(gait(b).weight, 0);
});

test('剑士起手渐进，释放首帧继承后撤，移动和站立均连续', () => {
    const b = new Battle();
    assert.ok(Math.abs(lean(true, undefined, 1, RULES.windup)) < 1e-8);
    assert.equal(lean(true, undefined, 1, 0), lean(false, 0));
    for (const weight of [0, 0.5, 1]) {
        const walk = { phase: 52, weight };
        b.pending = { id: 1, angle: 0.5, left: 0 };
        const end = movingPose(b, walk);
        b.pending = undefined;
        const start = movingPose(b, walk, { time: 0, angle: 0.5 });
        assert.deepEqual(start, end);
    }
});

test('旧版背射特效从施法侧起飞，转身不改弹道，旧快照可绘制', () => {
    const b = new Battle('法师');
    const shot = { kind:'star', x:b.player.x, y:b.player.y, castFacing:1, angle:Math.PI,
        path:[{ x:b.player.x-60, y:b.player.y }], amount:51, rank:0, time:0 };
    assert.equal(shot.castFacing, 1);
    b.facing = -1;
    const points = [];
    const pen = new Proxy({ translate: (x, y) => points.push([x, y]) }, {
        get: (obj, key) => obj[key] ?? (() => {}),
    });
    for (const time of [0, 52, 105]) {
        points.length = 0;
        drawStarShot(pen, b, { ...shot, time }, time / 480, true);
        if (time === 0) assert.ok(points[0][0] > 0);
        if (time === 52) assert.ok(points[0][1] < -40);
        if (time === 105) assert.ok(Math.abs(points[0][0] + 60) < 0.001);
    }
    delete shot.castFacing;
    points.length = 0;
    drawStarShot(pen, b, shot, 0, true);
    assert.ok(points[0][0] < 0);
});

test('同房两名玩家独立控制朝向', () => {
    const p = createParty(123);
    const a = addMember(p, 1, '剑士');
    const b = addMember(p, 2, '法师');
    for (let i = 0; i < 4; i++)
        tickParty(p, 50, { 1: { x: -1, y: 0 }, 2: { x: 1, y: 0 } });
    assert.deepEqual([a.facing, b.facing], [-1, 1]);
});
