import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { scene } from './rv01-scenes.mjs';
import { mkdirSync } from 'node:fs';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const out = 'build/rv01/shots/';
mkdirSync(out, { recursive: true });
const faults = [];
async function instrument(page, manual) {
    page.on('pageerror', (e) => faults.push(e.message));
    page.setDefaultTimeout(10000);
    await page.addInitScript((manual) => {
        window.lines = [];
        const fill = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
            window.lines.push(String(text));
            return fill.call(this, text, ...args);
        };
        if (manual) {
            let frame,
                now = 0;
            window.requestAnimationFrame = (fn) => {
                frame = fn;
                return 1;
            };
            window.advance = (n, dt) => {
                for (let i = 0; i < n; i++) {
                    const call = frame;
                    if (!call) break;
                    window.lines.length = 0;
                    frame = undefined;
                    call((now += dt));
                }
                return window.lines;
            };
        }
    }, manual);
}
const capture = (p, name) => p.screenshot({ path: out + name + '.png' });
// 50 连减 3 个 1000/60 有浮点余差。多给 0.01 ms 使每次回调恰好推进 3 步。
const advance = (p, n = 1, dt = 50.01) => p.evaluate(([n, dt]) => window.advance(n, dt), [n, dt]);
const see = (p, text) =>
    p.waitForFunction(
        (t) => {
            if (window.advance) window.advance(1, 17);
            return window.lines.includes(t);
        },
        text,
        { polling: 30 },
    );
const check = (labels, word, value) => {
    const i = labels.indexOf(word);
    assert.ok(i >= 0 && labels[i + 1] === value && labels[i + 2] === '秒', JSON.stringify(labels));
};
try {
    for (const [platform, job, viewport] of [
        ['wx', '剑士', { width: 390, height: 693 }],
        ['tt', '法师', { width: 360, height: 640 }],
    ]) {
        const page = await browser.newPage({ viewport, deviceScaleFactor: 2, hasTouch: true });
        await instrument(page, true);
        const tap = (x, y) =>
            page.touchscreen.tap((x * viewport.width) / 390, (y * viewport.height) / 693);
        const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
        const file = pathToFileURL('build/mini/mini-' + platform + '.html').href;
        await page.addInitScript(
            ([slot, raw]) => {
                if (localStorage.getItem(slot) === null) localStorage.setItem(slot, raw);
            },
            [key, JSON.stringify({ version: 1, platform, battle: scene(job) })],
        );
        await page.goto(file);
        await see(page, '继续冒险');
        await tap(195, 412);
        const down = await advance(page, 4);
        assert.ok(down.includes('前往安全点复活'), JSON.stringify(down));
        await capture(page, platform + '_down');
        await tap(195, 577);
        const first = await advance(page);
        check(first, '保护中', '8');
        assert.ok(!first.some((t) => /^−[0-9]/.test(t)), JSON.stringify(first));
        await capture(page, platform + '_start');
        const saved = () =>
            page.evaluate((k) => JSON.parse(localStorage.getItem(k)).battle, key);
        const start = await saved();
        assert.equal(start.shield, 8000);
        assert.equal(start.hp, 120);
        assert.equal(start.player.x, 195);
        await advance(page, 20);
        await tap(357, 33);
        await advance(page, 3);
        const paused = (await saved()).shield;
        assert.ok(paused > 6900 && paused < 7100);
        await advance(page, 20);
        assert.equal((await saved()).shield, paused);
        await page.reload();
        await see(page, '继续冒险');
        assert.equal((await saved()).shield, paused);
        await tap(195, 412);
        await advance(page);
        const near = await advance(page, 116);
        check(near, '将结束', '1.2');
        await capture(page, platform + '_late');
        const last = await advance(page, 23);
        check(last, '将结束', '0.1');
        const ended = await advance(page, 2);
        assert.ok(!ended.includes('将结束') && !ended.includes('保护中'), JSON.stringify(ended));
        await capture(page, platform + '_expired');
        await tap(357, 33);
        await advance(page);
        assert.equal((await saved()).shield, 0);
        await page.reload();
        await see(page, '继续冒险');
        assert.equal((await saved()).shield, 0);
        assert.ok(await page.evaluate(() => Object.keys(localStorage).every(
            (k) => k.startsWith('browser-only.'),
        )));
        await page.close();

        for (const [label, ms] of [
            ['warn', 1200],
            ['end', 0],
            ['clear', 8000],
        ]) {
            const test = await browser.newPage({ viewport, deviceScaleFactor: 2, hasTouch: true });
            await instrument(test, true);
            await test.addInitScript(
                ([key, raw]) => localStorage.setItem(key, raw),
                [key, JSON.stringify({ version: 1, platform, battle: scene(job, ms) })],
            );
            await test.goto(pathToFileURL('build/mini/mini-' + platform + '.html').href);
            await see(test, '继续冒险');
            await test.touchscreen.tap(viewport.width / 2, (412 * viewport.height) / 693);
            const lines = await advance(test);
            if (ms === 1200) check(lines, '将结束', '1.2');
            if (ms === 8000) check(lines, '保护中', '8');
            if (ms === 0) assert.ok(!lines.includes('将结束') && !lines.includes('保护中'));
            await capture(test, platform + '_' + label);
            await test.close();
        }
        console.log(
            platform,
            job,
            '实战倒地、复活、停表、末秒、到期、公共读档与三张同场景截图通过',
        );
    }
    for (const [label, mode] of [
        ['web', 'no-preference'],
        ['reduced', 'reduce'],
    ]) {
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            deviceScaleFactor: 2,
            reducedMotion: mode,
        });
        await instrument(p, false);
        await p.addInitScript(
            (raw) => localStorage.setItem('endless-realm.preview.1', raw),
            JSON.stringify(scene()),
        );
        await p.goto(pathToFileURL('index.html').href);
        await p.getByText('继续冒险', { exact: true }).click();
        await p.getByText('复活 · 保护 8 秒', { exact: true }).click();
        await see(p, '保护中');
        await capture(p, label);
        assert.equal(await p.locator('#toast').textContent(), '');
        assert.equal(
            await p.evaluate(
                () => JSON.parse(localStorage.getItem('endless-realm.preview.1')).hp,
            ),
            120,
        );
        await p.close();
        console.log(label, '网页倒地、复活、旧提示去重与存档通过');
    }
    assert.deepEqual(faults, []);
} finally {
    await browser.close();
}
