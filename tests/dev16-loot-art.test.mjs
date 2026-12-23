import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { drawGroundLoot } from '../client/mini/lootArt.ts';
import { GameAudio } from '../client/mini/gameAudio.ts';
import { HEIGHT, TINT, pickupQuality, lootDanger } from '../client/dropGlow.ts';

function sample(quality, warning = false) {
    const b = new Battle('剑士', 42);
    b.enemies = warning ? [{ hp: 1, warning: {
        x: 1000, y: 1000, radius: 30, extras: [{ x: 195, y: 235 }],
    }}] : [];
    b.drops.cells['1,1'] = { 2: {
        x: 195, y: 235, id: 2, xp: 0,
        piece: { id: 2, slot: 1, quality, level: 3, set: 0, plus: 0, affix: 'hp', amount: 1 },
    }};
    const bars = [], strokes = [], labels = [];
    const pen = new Proxy({
        createLinearGradient() { return { addColorStop() {} }; },
        fillRect(x, y, w, h) { if (x === -6 && w === 12) bars.push(h); },
        stroke() { strokes.push(this.strokeStyle); },
        fillText(value) { labels.push(value); },
    }, { get: (o, k) => o[k] ?? (() => {}) });
    drawGroundLoot(pen, b, {});
    return { bars, strokes, labels };
}

test('普通与精良没有光柱，蓝紫橙金逐级升高，橙环仅传说显示', () => {
    assert.deepEqual(HEIGHT, [0, 0, 56, 74, 95, 118]);
    for (let q = 0; q < 6; q++) {
        const { bars, strokes } = sample(q);
        assert.deepEqual(bars, q >= 2 ? [HEIGHT[q]] : []);
        assert.equal(strokes.includes(TINT[4]), q === 4);
    }
    assert.equal(pickupQuality({ quality: 5 }), '获得史诗');
});

test('副圈和远程蓄力让光柱、地环与文字避让', () => {
    assert.deepEqual(sample(4, true), { bars: [], strokes: [], labels: [] });
    const b = new Battle('法师', 42);
    b.enemies = [{ hp: 1, x: 196, y: 315, cast: { angle: 0, left: 200 } }];
    assert.equal(lootDanger(b), true);
    b.enemies[0].x = 999;
    assert.equal(lootDanger(b), false);
});

test('拾取音遵循品质、合并低阶提示且不盖过预警', () => {
    const played = [];
    const mix = new GameAudio({ createInnerAudioContext: () => ({
        play() { played.push([this.src, this.volume]); },
        stop() {}, destroy() {},
    }) });
    mix.unlock();
    const b = new Battle('剑士', 42);
    mix.observe(b, -1, true, undefined, false, 0);
    for (const q of [3, 4, 5, 0]) {
        if (q === 5) Object.assign(b.enemies[0], { boss: true, warning: { left: 900 } });
        b.timer += 20;
        mix.observe(b, b.timer - 20, true, q, false, 0);
    }
    assert.deepEqual(played.map(([src]) => src), [
        'assets/purple.mp3', 'assets/gold.mp3', 'assets/warn.mp3', 'assets/epic.mp3',
    ]);
    assert.ok(played[0][1] < played[1][1] && played[2][1] > played[3][1]);
});
