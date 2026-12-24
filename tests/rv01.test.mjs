import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../shared/battle.ts';
import { createParty, addMember, restoreParty, tickParty } from '../shared/party.ts';
import { enterTraveler, splitTraveler } from '../server/traveler.mjs';
import { travel, campAt } from '../shared/camps.ts';
import { explore } from '../shared/world.ts';
import { MiniSave } from '../client/mini/save.ts';
import { hurtAge } from '../client/mini/heroPose.ts';
import { drawProtection, drawProtectionEdges, protectionTime } from '../client/protection.ts';

const idle = { x: 0, y: 0 };
function fallen(job) {
    const b = new Battle(job, 2026);
    b.started = true;
    b.hp = 3;
    b.attack = 1200;
    Object.assign(b.enemies[0], {
        x: 221,
        y: 345,
        swing: { angle: Math.PI, left: 34, total: 260, target: 0 },
    });
    b.step(50, idle);
    assert.equal(b.hp, 0);
    assert.equal(hurtAge(b), 0);
    return b;
}

test('RV01 剑士和法师复活只清旧受击，连续复活不延期', () => {
    for (const job of ['剑士', '法师']) {
        const b = fallen(job);
        const other = { kind: 'loot', x: 300, y: 310, time: 100, amount: 1, angle: 0 };
        b.effects.push(other);
        b.revive();
        assert.equal(b.hp, b.maxHealth);
        assert.equal(hurtAge(b), Infinity);
        assert.equal(b.defeat, null);
        assert.equal(b.shield, 8000);
        assert.ok(b.effects.includes(other));
        for (let i=0;i<180;i++) b.advanceActor(50,idle);
        assert.equal(b.shield,8000);
        const camp = b.player;
        b.player = {x:195,y:345};
        for (let step = 1; step <= 160; step++) {
            b.advanceActor(50, idle);
            if (step === 40) b.revive();
            assert.equal(b.shield, 8000 - 50 * step);
            if(step===160) {
                b.player=camp;
                b.takeHit(5);
                assert.equal(b.hp,b.maxHealth); // 营内仍然安全，出界才受击
                b.player={x:195,y:345};
            }
            b.takeHit(5, { x:200,y:345,kind: 'ram', strike: { type: 'dash' } });
            if (step < 160) {
                assert.equal(b.hp, b.maxHealth);
                assert.equal(hurtAge(b), Infinity);
                assert.equal(b.staggerMs, 0);
            }
        }
        assert.equal(b.hp, b.maxHealth - 5);
        assert.equal(hurtAge(b), 0);
        assert.equal(b.staggerMs, 100);
        b.takeHit(10);
        assert.equal(b.hp, b.maxHealth - 5);
    }
});

test('RV01 每秒 60 帧时，三种保护在最后一帧同时撤去提示并允许受伤', () => {
    for (const duration of [8000, 3000, 2400]) {
        const b = new Battle('剑士', 101);
        b.started = true;
        b.shield = duration;
        for (let n = 1; n <= duration * 0.06; n++) {
            b.advanceActor(1000 / 60, idle);
            const label = protectionTime(b.shield);
            b.takeHit(1);
            if (n === duration * 0.06) {
                assert.equal(b.shield, 0);
                assert.equal(label, '');
                assert.equal(b.hp, b.maxHealth - 1);
            } else {
                assert.ok(Number(label) > 0);
                assert.equal(b.hp, b.maxHealth);
            }
        }
    }
});

test('RV01 传送不缩短复活保护，旧档、微信及抖音各自保留实际余量', () => {
    const b = new Battle('剑士', 93);
    b.level = 10;
    b.started = true;
    b.player = { x: 94, y: 241 };
    explore(b.world, campAt(b.world, 2, 0));
    b.shield = 5300;
    assert.ok(travel(b, '2,0'));
    assert.equal(b.shield, 5300);
    b.shield = 350;
    assert.ok(travel(b, '0,0'));
    assert.equal(b.shield, 350);
    const storage = new Map();
    for (const platform of ['wx', 'tt']) {
        const s = new MiniSave(
            {
                getStorageSync: (key) => storage.get(key),
                setStorageSync: (key, value) => storage.set(key, value),
            },
            platform,
        );
        assert.equal(s.load().shield, 0);
        assert.ok(s.save(b));
        assert.equal(s.load().shield, 350);
    }
    assert.equal(storage.size, 2);
});

test('RV01 队友救起半血三秒，重连与跨世界不刷新，不改变队友保护', () => {
    const party = createParty(123);
    const self = addMember(party, 1, '剑士');
    const mate = addMember(party, 2, '法师');
    self.hp = 0;
    self.downMs = 15000;
    self.enemies.length = 0;
    mate.player = { x: self.player.x + 40, y: self.player.y };
    const pair = { 1: idle, 2: { ...idle, rescue: true } };
    tickParty(party, 2999, pair);
    self.revive();
    assert.equal(self.hp, 0);
    tickParty(party, 1, pair);
    assert.equal(self.hp, Math.ceil(self.maxHealth / 2));
    assert.equal(self.shield, 3000);
    assert.equal(mate.shield, 0);
    tickParty(party, 1300, pair);
    const restored = restoreParty(JSON.parse(JSON.stringify(party))).members[1];
    assert.equal(restored.shield, 1700);
    const { hero, visit } = splitTraveler(restored);
    const next = createParty(123);
    enterTraveler(next, 1, '剑士', hero, visit);
    assert.equal(next.members[1].shield, 1700);
});

test('RV01 同屏只绘制本人计时，短保护精度、最后两秒、预警、同伴和低画质', () => {
    assert.deepEqual(
        [8000, 7000.00000000001, 3000, 2400, 1201, 1200, 1, 0, -1, NaN, Infinity].map(
            protectionTime,
        ),
        ['8', '7', '3', '2.4', '1.3', '1.2', '0.1', '', '', '', ''],
    );
    const b = new Battle('法师', 2026);
    let labels = [],
        sides = 0,
        positions = [],
        depth = 0;
    const g = new Proxy(
        {
            save() {
                depth++;
            },
            restore() {
                depth--;
            },
            fillText(t) {
                labels.push([t, this.fillStyle]);
            },
            translate(x, y) {
                if (x === -69) positions.push(y);
            },
            scale() {
                sides++;
            },
            createLinearGradient: () => ({ addColorStop() {} }),
        },
        { get: (target, key) => target[key] ?? (() => {}) },
    );
    function render(ms, quiet = false, peers) {
        labels = [];
        positions = [];
        sides = 0;
        b.shield = ms;
        drawProtectionEdges(g, b, quiet, peers);
        drawProtection(g, b, peers);
        assert.equal(depth, 0);
        assert.equal(b.shield, ms);
        return labels.map(([t]) => t).join('');
    }
    assert.equal(render(8000), '保护中8秒');
    assert.equal(sides, 1);
    assert.equal(render(2400, true), '保护中2.4秒');
    assert.equal(sides, 0);
    assert.equal(render(3000, false, [{ player: b.player }]), '保护中3秒');
    assert.equal(sides, 0);
    assert.equal(render(2001), '保护中2.1秒');
    assert.equal(render(2000), '将结束2秒');
    assert.equal(labels[1][1], '#ffdf89');
    const before = positions[0];
    b.enemies[0].warning = {
        ...b.player,
        radius: 60,
        extras: [{ x: b.player.x, y: b.player.y - 85 }],
    };
    assert.equal(render(1200), '将结束1.2秒');
    assert.equal(sides, 0);
    assert.ok(positions[0] < before);
    assert.equal(render(0), '');
    b.hp = 0;
    assert.equal(render(3000), '');
});
