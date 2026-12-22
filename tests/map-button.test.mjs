import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../shared/battle.ts';
import { loadImages } from '../client/mini/host.ts';
import { drawHud, hitHud } from '../client/mini/hud.ts';

for (const missing of [false, true]) {
    test(missing ? '按钮缺图仍可启动并打开地图' : '地图按钮从主包加载并沿用触区', async () => {
        const images = await loadImages({
            createImage: () => ({
                set src(path) {
                    if (missing && path === 'assets/map_button.webp') this.onerror();
                    else this.onload();
                },
            }),
        });
        const b = new Battle();
        b.started = true;
        b.level = 7;
        b.world.waypoint = { x: 94, y: 241 };
        const state = { paused: false, stick: null };
        const labels = [];
        const calls = [];
        const pen = new Proxy({
            fillText: (t) => labels.push(t),
            drawImage: (img, ...args) => {
                if (img && img === images.map_button) calls.push(args);
            },
            createLinearGradient: () => ({ addColorStop() {} }),
            measureText: () => ({ width: 20 }),
        }, { get: (o, k) => o[k] ?? (() => {}) });
        drawHud(pen, b, state, images.gear, images.hero, images.map_button);
        assert.deepEqual(calls, missing ? [] : [[318, 141, 56, 56]]);
        assert.equal(labels.includes('地图'), missing);
        assert.equal(hitHud(346, 169, b, state), 'map');
    });
}
