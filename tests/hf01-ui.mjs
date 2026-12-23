import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { startPartyServer } from '../server/party.mjs';

const out = 'build/hf01/shots/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const server = await startPartyServer();
const errors = [];
try {
    for (const [target, width, height, job] of [
        ['wx', 390, 844, '剑士'], ['tt', 360, 640, '法师'], ['web', 390, 693, '剑士'],
    ]) {
        for (const reduced of [false, true]) {
            const web = target === 'web';
            const p = await browser.newPage({
                viewport: { width, height }, hasTouch: true,
                deviceScaleFactor: target === 'tt' ? 1 : 2,
                reducedMotion: reduced ? 'reduce' : 'no-preference',
            });
            p.on('pageerror', error => errors.push(error.message));
            const b = new Battle(job, 2026);
            b.started = true;
            b.attack = 1600;
            Object.assign(b.enemies[0], {
                x: 221, y: 345,
                swing: { angle: Math.PI, left: 250, total: 260, target: 0 },
            });
            if (web) Object.assign(b.enemies[2], {
                kind: 'ram', x: 108, y: 240,
                warning: { type: 'dash', x: 195, y: 345, total: 850, left: 820, radius: 41 },
            });
            await p.addInitScript(({ key, state }) => {
                if (key) localStorage.setItem(key, state);
                let now = 0, queue = [];
                window.requestAnimationFrame = fn => queue.push(fn);
                const ctx = CanvasRenderingContext2D.prototype;
                const fill = ctx.fillRect, restore = ctx.restore, label = ctx.fillText;
                const stop = CanvasGradient.prototype.addColorStop;
                const corners = new WeakSet();
                CanvasGradient.prototype.addColorStop = function (at, color) {
                    if (color === 'rgba(255,85,80,0.44)') corners.add(this);
                    stop.call(this, at, color);
                };
                // 只采样红闪绘制前后的像素，不改动渲染。
                const sample = g => {
                    const { width: w, height: h } = g.canvas;
                    return [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2], [w / 2, h / 2],
                        [w * 0.11, h * 0.1], [w / 2, h * 0.03],
                        [w * 0.13, h / 2], [w * 0.87, h / 2],
                        [w * 0.03, h * 0.31], [w * 0.97, h * 0.69],
                        [w * 0.03, h / 2], [w * 0.97, h / 2]]
                        .map(([x, y]) => [...g.getImageData(x, y, 1, 1).data]);
                };
                let before, lines = [], flash;
                ctx.fillRect = function (...args) {
                    if (!before && corners.has(this.fillStyle)) {
                        before = sample(this);
                        flash = { strength: this.globalAlpha };
                    }
                    return fill.apply(this, args);
                };
                ctx.restore = function () {
                    if (before) {
                        const after = sample(this);
                        flash.delta = after.map((pt, i) =>
                            Math.max(...pt.map((c, channel) => Math.abs(before[i][channel] - c))));
                        before = undefined;
                    }
                    return restore.call(this);
                };
                ctx.fillText = function (text, ...args) {
                    lines.push(String(text));
                    return label.call(this, text, ...args);
                };
                window.step = (dt = 0) => {
                    flash = undefined;
                    if (queue.length) {
                        lines = [];
                        const tasks = queue;
                        queue = [];
                        now += dt;
                        for (const task of tasks) task(now);
                    }
                    return { flash, lines };
                };
            }, { key: web ? 'endless-realm.preview.' + RULES.version : '', state: JSON.stringify(b) });
            // 网页美术按同源地址加载，便于读取画布像素。小游戏仍直接打开离线试玩。
            await p.goto(web ? server.url : pathToFileURL('build/hf01/' + job + '受击试玩.html').href);
            const frame = dt => p.evaluate(t => window.step(t), dt);
            const capture = suffix => p.screenshot({ path: out + target + '_' + suffix + '.png', scale: 'css' });
            if (web) {
                const resume = p.getByText('继续冒险', { exact: true });
                await resume.waitFor({ state: 'attached' });
                await frame(0);
                await resume.evaluate(button => button.click());
            } else {
                await p.waitForFunction(() => window.step().lines.includes('继续冒险'), null, { polling: 25 });
                await p.touchscreen.tap(width / 2, height / 2 + 65.5 * width / 390);
            }
            await frame(0);
            const rows = [];
            let hit = -1;
            for (let i = 0; i < 34; i++) {
                const { flash, lines } = await frame(1000 / 60 + 0.001);
                if (hit < 0 && lines.some(t => /^−\d/.test(t))) hit = i;
                rows.push(flash?.strength ?? 0);
                if (flash) {
                    assert.equal(reduced, false);
                    assert.ok(flash.delta.slice(4, -2).every(v => v === 0), '红闪超出 R3 范围');
                    if (flash.strength > 0.9) {
                        assert.ok(flash.delta.slice(0, 4).every(v => v > 8), JSON.stringify(flash));
                        assert.ok(flash.delta.slice(-2).every(v => v > 36), JSON.stringify(flash));
                        console.log(target, '峰值左右色差', flash.delta.slice(-2));
                        await capture('peak');
                    }
                }
                if (i === hit + 2 && hit >= 0 && reduced) await capture('reduced');
                if (i === hit + 7 && hit >= 0 && !reduced) await capture('fade');
                if (i === hit + 10 && hit >= 0 && !reduced) await capture('end');
            }
            assert.ok(hit > 0, target + ' 没有发现实战扣血');
            if (reduced) assert.equal(Math.max(...rows), 0);
            else {
                assert.ok(rows[hit + 2] > 0.9, JSON.stringify(rows));
                assert.ok(rows[hit + 7] > 0.15 && rows[hit + 7] < 0.26);
                assert.ok(rows.slice(0, hit + 1).every(n => n === 0));
                assert.ok(rows.slice(hit + 9).every(n => n < 0.0001));
            }
            if (!web) assert.equal(await p.evaluate(() => localStorage.length), 0);
            console.log(target, job, reduced ? '减少动态' : '正常', '命中帧', hit, '强度', rows.slice(hit, hit + 10).map(v => v.toFixed(2)).join(' '));
            await p.close();
        }
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
    await server.close();
}
