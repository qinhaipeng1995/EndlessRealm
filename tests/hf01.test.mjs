import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../shared/battle.ts';
import { drawHurtFlash, flashStrength, hurtAge } from '../client/hurtFlash.ts';
import { PartyLink } from '../client/partyLink.ts';

const idle = { x: 0, y: 0 };

test('HF01 仅本人受伤触发，30 毫秒最亮，110 毫秒剩四分之一，150 毫秒结束', () => {
    for (const ms of [NaN, -1, 0, 150, 200, Infinity]) assert.equal(flashStrength(ms), 0);
    assert.equal(flashStrength(30), 1);
    assert.equal(flashStrength(110), 0.25);
    for (let i = 1; i <= 150; i++)
        assert.ok(i <= 30 ? flashStrength(i) > flashStrength(i - 1) : flashStrength(i) < flashStrength(i - 1));
    for (const job of ['剑士', '法师']) {
        const b = new Battle(job, 2026);
        b.started = true;
        b.effects.push({ kind: 'hit', time: 30, amount: 10 }, { kind: 'hurt', time: 0, amount: 0 });
        b.takeHit(0);
        assert.equal(hurtAge(b), Infinity);
        b.takeHit(6);
        const hp = b.hp;
        assert.ok(hp < b.maxHealth);
        b.advanceActor(30, idle);
        assert.equal(hurtAge(b), 30);
        b.takeHit(50);
        assert.equal(hp, b.hp);
        assert.equal(hurtAge(b), 30);
        b.advanceActor(80, idle);
        assert.equal(hurtAge(b), 110);
        b.advanceActor(40, idle);
        assert.equal(hurtAge(b), Infinity);
        assert.equal(b.hp, hp);
    }
});

test('HF01 R3 左右中段对称，长屏按实际视口绘制，缺少径向渐变时回退', () => {
    const b = new Battle();
    for (const radial of [true, false]) {
        const sides = [];
        const g = {
            globalAlpha: 1,
            save() { this.x = this.y = 0; this.sx = this.sy = 1; },
            restore() { this.globalAlpha = 1; },
            translate(x, y) { this.x += x * this.sx; this.y += y * this.sy; },
            scale(x, y) { this.sx *= x; this.sy *= y; },
            createLinearGradient() { return { addColorStop() {} }; },
            fillRect(x, y, w, h) {
                if (this.sy === 1) return;
                sides.push({
                    x: this.x + (x + w / 2) * this.sx,
                    y: this.y + (y + h / 2) * this.sy,
                    w: w * Math.abs(this.sx), h: h * this.sy, a: this.globalAlpha,
                });
            },
        };
        if (radial) g.createRadialGradient = g.createLinearGradient;
        for (const [w, h, x, y] of [[390, 844, 0, -76], [450, 693, -30, 0]]) {
            sides.length = 0;
            drawHurtFlash(g, b, w, h, 30, x, y);
            assert.ok(sides.length >= 2);
            const half = sides.length / 2;
            for (let i = 0; i < half; i++) {
                const l = sides[i], r = sides[i + half];
                assert.ok(Math.abs(l.x + r.x - 2 * x - w) < 1e-6);
                assert.ok(Math.abs(l.x - l.w / 2 - x) < 1e-6);
                assert.equal(l.w, r.w);
                assert.equal(l.a, r.a);
                assert.equal(l.y, r.y);
                assert.ok(l.w <= 0.12 * w + 1e-6);
                assert.ok(Math.abs(l.y - y - h / 2) + l.h / 2 <= 0.18 * h + 1e-6);
            }
            assert.ok(Math.max(...sides.map(s => s.w)) > 0.119 * w);
            assert.ok(Math.max(...sides.map(s => s.a)) >= 0.95);
        }
    }
});

test('HF01 保留四角和窄边，复用渐变，保护期、倒地和复活不闪', () => {
    const b = new Battle();
    b.started = true;
    const rects = [];
    let gradients = 0;
    const g = {
        globalAlpha: 0.7,
        save() { this.previous = this.globalAlpha; },
        restore() { this.globalAlpha = this.previous; },
        translate(x, y) { this.offset ??= [x, y]; },
        scale() {},
        createLinearGradient() { gradients++; return { addColorStop() {} }; },
        fillRect(x, y, w, h) { rects.push({ x, y, w, h }); },
    };
    b.takeHit(6);
    b.advanceActor(30, idle);
    drawHurtFlash(g, b, 390, 844, undefined, 0, -76);
    assert.deepEqual(g.offset, [0, -76]);
    assert.equal(g.globalAlpha, 0.7);
    assert.ok(gradients > 0 && rects.length > 0);
    for (const { x, y, w, h } of rects.slice(0, 8))
        assert.ok(x + w <= 39 || x >= 351 || y + h <= 39 || y >= 805);
    const count = gradients;
    drawHurtFlash(g, b, 390, 844);
    assert.equal(gradients, count);
    drawHurtFlash(g, b, 390, 693);
    assert.ok(gradients > count);
    rects.length = 0;
    drawHurtFlash(g, b, 390, 693, Infinity);
    for (const ms of [2400, 3000, 8000]) {
        b.shield = ms;
        b.takeHit(15);
        drawHurtFlash(g, b, 390, 693);
    }
    b.shield = 0;
    b.hp = 0;
    drawHurtFlash(g, b, 390, 693);
    b.revive();
    assert.equal(hurtAge(b), Infinity);
    drawHurtFlash(g, b, 390, 693);
    assert.deepEqual(rects, []);
});

test('HF01 组队忽略首包、队友、断线和换房旧伤，同一次受击不重播', { timeout: 5000 }, async () => {
    let now = 1000;
    const pending = [];
    const transport = {
        now: () => now,
        request: (data) => {
            if (data.op === 'leave') return Promise.resolve({});
            const gate = Promise.withResolvers();
            pending.push(gate);
            return gate.promise;
        },
    };
    const b = new Battle();
    b.started = true;
    b.timer = 1000;
    b.takeHit(6);
    const link = new PartyLink(
        { room: '111111', seat: 1, job: '剑士', platform: 'wx' },
        () => idle, () => {}, assert.fail, transport,
    );
    const next = async (room = '111111') => {
        while (!pending.length) await new Promise(resolve => setTimeout(resolve, 5));
        const gate = pending.shift();
        if (room === 'disconnect') gate.reject(Error('模拟中断'));
        else gate.resolve({
            statusCode: 200,
            data: JSON.stringify({
                tick: now, eliteVersion: 2, ticket: 'test', room, seat: 1, battle: b,
                peers: [{ seat: 2, player: idle, hurtMs: 10 }],
            }),
        });
        await new Promise(resolve => setImmediate(resolve));
    };
    try {
        const joining = link.join();
        await next();
        await joining;
        assert.equal(link.hurtMs, Infinity);
        b.advanceActor(50, idle);
        await next();
        assert.equal(link.hurtMs, Infinity);
        b.advanceActor(800, idle);
        await next();
        assert.equal(link.hurtMs, Infinity);
        b.advanceActor(50, idle);
        b.takeHit(6);
        await next();
        now += 30;
        assert.equal(link.hurtMs, 30);
        await next();
        assert.equal(link.hurtMs, 30);
        now += 130;
        assert.equal(flashStrength(link.hurtMs), 0);
        await next('disconnect');
        assert.ok(link.status);
        assert.equal(link.hurtMs, Infinity);
        b.advanceActor(900, idle);
        b.takeHit(6);
        await next();
        assert.equal(link.status, '');
        assert.equal(link.hurtMs, Infinity);
        b.advanceActor(50, idle);
        await next();
        assert.equal(link.hurtMs, Infinity);
        b.advanceActor(900, idle);
        b.takeHit(6);
        await next();
        assert.equal(link.hurtMs, 0);
        await next('222222');
        assert.equal(link.hurtMs, Infinity);
    } finally {
        link.leave();
    }
});
