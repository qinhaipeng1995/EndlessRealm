import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--disable-gpu', '--disable-background-networking', '--no-first-run'],
});
const root = process.env.FB01_CAPTURE ?? 'build/fb01_c_r3';
await mkdir(root, { recursive: true });
const errors = [];
try {
    for (const pf of process.argv.slice(2).length ? process.argv.slice(2) : ['wx', 'tt']) {
        const page = await browser.newPage({
            viewport: { width: 390, height: 693 },
            deviceScaleFactor: 1,
        });
        page.on('pageerror', (e) => {
            console.log('ERROR', e.stack?.slice(0, 350));
            errors.push(e.message);
        });
        await page.addInitScript(() => {
            window.labels = [];
            const proto = CanvasRenderingContext2D.prototype,
                draw = proto.fillText;
            proto.fillText = function (label, ...args) {
                if (this.canvas === document.querySelector('canvas'))
                    window.labels.push(String(label));
                return draw.call(this, label, ...args);
            };
            let last = 0,
                stack = [];
            window.requestAnimationFrame = (fn) => stack.push(fn);
            window.runFrames = (n) => {
                while (n--) {
                    const work = stack;
                    stack = [];
                    const prev = window.labels;
                    window.labels = [];
                    last += 1000 / 60;
                    for (const fn of work) fn(last);
                    if (!window.labels.length) window.labels = prev;
                }
                return [...new Set(window.labels)].join('|');
            };
        });
        const step = (n) => page.evaluate((n) => runFrames(n), n);
        const tap = async (x, y) => {
            await page.mouse.click(x, y);
            await step(2);
        };
        const snap = async (name, word = '') => {
            const labels = await step(1);
            if (pf === 'wx' || !labels.includes(word))
                await page.screenshot({
                    path: root + '/' + pf + '_' + name + '.png',
                    timeout: 25000,
                });
            assert.ok(labels.includes(word), word + ' missing in ' + labels.slice(-300));
            console.log(pf, name);
        };
        const open = async (mode) => {
            await page.goto(
                pathToFileURL(resolve('build/play/' + pf + '.html')).href + '?scene=' + mode,
                { timeout: 60000 },
            );
            await page.evaluate(() =>
                document.querySelector('a')?.style.setProperty('display', 'none'),
            );
            let ready = false;
            for (let tries = 0; tries < 150; tries++) {
                const labels = await step(2);
                if (labels.includes('继续冒险')) {
                    ready = true;
                    break;
                }
                await page.waitForTimeout(50);
            }
            assert.ok(ready, '载入 ' + mode + ' ' + (await step(1)).slice(0, 250));
            await step(4);
            await tap(195, 412);
            await step(5);
        };
        for (const k of ['care', 'poor', 'fairy']) {
            await open(k);
            if (k === 'fairy') {
                await tap(231, 610);
                await tap(183, 361);
                await tap(291, 361);
            } else {
                await tap(241, 610);
                await tap(244, 550);
                await tap(245, 617);
                await tap(215, 160);
            }
            await snap(k, '武器保养');
            await tap(244, 611);
            await snap(
                k + '_quote',
                k === 'poor' ? '金币不足' : k === 'fairy' ? '确认重铸' : '确认修理',
            );
            if (k === 'poor') continue;
            await tap(245, 610);
            await snap(k + '_done', '原件已修复');
            if (k === 'fairy') {
                await tap(240, 614);
                await snap('swap', '已穿戴');
            }
        }
        for (const k of ['limit', 'low']) {
            await open(k);
            await step(42);
            await snap(k, k === 'limit' ? '初始武器' : '耐久剩');
        }
        for (const [k, label] of Object.entries({
            spike: '尖刺',
            rock: '落石',
            ice: '寒冰窟',
            vent: '火柱',
            plate: '尖刺',
            lava: '岩浆',
            mud: '沼泽',
        })) {
            await open(k);
            if (['spike', 'rock', 'ice'].includes(k)) {
                assert.ok(!(await step(2)).includes(label));
                await snap(k + '_hidden');
            }
            if (k === 'vent' || k === 'plate') await step(130);
            else {
                await page.mouse.move(73, 560);
                await page.mouse.down();
                await page.mouse.move(158, 560);
                await step(34);
                await page.mouse.up();
            }
            await snap(k + '_warn', label);
            if (!['lava', 'mud'].includes(k)) {
                await step(k === 'spike' ? 51 : k === 'vent' ? 45 : k === 'plate' ? 36 : 68);
                await snap(k + '_hit', k === 'ice' ? '冰冷' : label);
            }
            await step(80);
            if (k === 'spike') {
                await snap('refill_old');
                await step(142);
                await snap('refill_wait');
                await step(61);
                await snap('refill_form', '正在形成');
                await step(46);
                await snap('refill_new', '落石');
                continue;
            }
            if (['spike', 'rock', 'ice'].includes(k)) assert.ok(!(await step(1)).includes(label));
        }
        await page.close();
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
