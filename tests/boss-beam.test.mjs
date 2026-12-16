import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { drawGroundLoot } from '../client/mini/lootArt.ts';

function draw(qualities, danger = false, dense = false) {
    const b = new Battle('剑士', 42);
    b.enemies = [];
    if (danger)
        b.enemies.push({
            hp: 10,
            boss: true,
            warning: { ...b.player, radius: 47 },
        });
    const items = {};
    for (const [i, [quality, boss]] of qualities.entries()) {
        items[i + 1] = {
            x: 195,
            y: 235,
            id: i + 1,
            boss,
            xp: 0,
            piece: {
                id: i + 1,
                slot: i,
                set: 0,
                level: 3,
                quality,
                plus: 0,
                affix: 'attack',
                amount: 1,
                enchant: null,
            },
        };
    }
    if (dense)
        for (let i = 20; i < 80; i++)
            items[i] = { id: i, x: 190, y: 215, xp: 1 };
    b.drops.cells['1,1'] = items;
    const before = JSON.stringify(b.drops);
    const labels = [],
        icons = [],
        crowns = [];
    let depth = 0;
    const pen = new Proxy(
        {
            save() {
                depth++;
            },
            restore() {
                assert.ok(depth-- > 0);
            },
            createLinearGradient() {
                return { addColorStop() {} };
            },
            fillText(s) {
                labels.push(s);
            },
            drawImage(img, sx) {
                icons.push(sx);
            },
            fill() {
                if (this.fillStyle === '#ffdc55') crowns.push(true);
            },
        },
        {
            get(o, k) {
                return k in o
                    ? o[k]
                    : (...args) => assert.ok(args.every(Number.isFinite));
            },
        },
    );
    drawGroundLoot(pen, b, {});
    assert.equal(depth, 0);
    assert.equal(JSON.stringify(b.drops), before);
    return { labels, icons, crowns };
}

test('首领装备同品质优先，密集或叠放仅绘制一次，保留地面物品', () => {
    for (const kind of ['king', 'queen', 'elder']) {
        for (const dense of [true, false]) {
            const result = draw([[2], [2, kind]], false, dense);
            assert.deepEqual(result.icons, [102]);
            assert.equal(result.crowns.length, 1);
            assert.match(result.labels[0], /^首领 · 稀有/);
        }
    }
});
test('更高品质的普通来源保留主图标，首领副标不改变名称，预警隐藏', () => {
    const items = [[5], [2, 'elder']];
    const result = draw(items);
    assert.deepEqual(result.icons, [2]);
    assert.equal(result.crowns.length, 1);
    assert.match(result.labels[0], /^史诗/);
    assert.equal(draw([[5]]).crowns.length, 0);
    assert.deepEqual(draw(items, true), { labels: [], icons: [2], crowns: [] });
});
