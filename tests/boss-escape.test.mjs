import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { escapeRay, drawBossEscape } from '../client/mini/bossEscape.ts';

function arena(x = 195, y = 345, radius = 72) {
    const b = new Battle('剑士', 42);
    b.started = true;
    b.player = { x, y };
    b.enemies.length = 1;
    Object.assign(b.enemies[0], {
        boss: true,
        warning: { x, y, radius, left: 500, total: 1250, type: 'slam' },
    });
    return b;
}

test('仅在存活且进入首领预警圈时提示，离圈或倒地后立即隐藏', () => {
    const b = arena();
    const e = b.enemies[0];
    e.boss = false;
    assert.equal(escapeRay(b), undefined);
    e.boss = true;
    e.warning.x += 100;
    assert.equal(escapeRay(b), undefined);
    e.warning.extras = [{ ...b.player }];
    const before = JSON.stringify(b);
    assert.ok(escapeRay(b));
    assert.equal(JSON.stringify(b), before);
    b.hp = 0;
    assert.equal(escapeRay(b), undefined);
    b.hp = 1;
    e.warning.left = 0;
    drawBossEscape({}, b);
    assert.equal(escapeRay(b), undefined);
});

test('小幅移动保留方向，明显偏离改走短路，副圈和其他敌人可封锁路线', () => {
    const b = arena();
    const ray = escapeRay(b);
    b.player.x -= ray.x;
    b.player.y -= ray.y;
    assert.equal(escapeRay(b), ray);
    b.player.x = 236;
    assert.ok(escapeRay(b).x > 0.94);
    const w = { x: 275, y: 345, left: 320, radius: 26 };
    b.enemies.push({ boss: false, hp: 1, warning: w });
    assert.ok(escapeRay(b).x < 0.8);
    b.enemies.pop();
    b.enemies[0].warning.extras = [{ x: 320, y: 345 }];
    assert.ok(escapeRay(b).x < 0.6);
});

test('绕开晨曦谷石块，四面封锁时不画误导性箭头', () => {
    const b = arena(90, 103);
    b.enemies[0].warning.x = 120;
    const dir = escapeRay(b);
    assert.ok(dir && dir.x > -0.92);
    for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        b.enemies.push({
            hp: 1,
            warning: {
                x: 90 + 50 * Math.cos(a),
                y: 103 + 50 * Math.sin(a),
                radius: 35,
                left: 300,
            },
        });
    }
    assert.equal(escapeRay(b), undefined);
});
