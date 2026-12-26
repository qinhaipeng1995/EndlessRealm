import { chromium } from 'playwright-core';
import { scenario } from './map01-scenes.mjs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { regionAt } from '../shared/world.ts';

const output = process.env.MAP01_SHOTS || '../shots';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
    timeout: 90000,
    args: ['--disable-gpu', '--disable-background-networking', '--no-first-run'],
});
const errors = [];
async function check(platform, scene) {
    const web = platform === 'web',
        page = await browser.newPage({ viewport: { width: 390, height: 693 } });
    page.setDefaultTimeout(14000);
    page.on('pageerror', (e) => errors.push(String(e.stack).slice(0, 250)));
    const key = web
        ? 'endless-realm.preview.1'
        : 'browser-only.endless-realm.mini.' + platform + '.v1';
    const url = pathToFileURL(
        resolve(web ? 'index.html' : 'build/mini/mini-' + platform + '.html'),
    ).href;
    const b = scenario(scene);
    await page.addInitScript(
        ({ key, raw }) => {
            localStorage.setItem(key, raw);
            window.labels = [];
            const proto = CanvasRenderingContext2D.prototype,
                write = proto.fillText;
            proto.fillText = function (t, x, y, ...args) {
                window.labels.push([String(t), Math.round(x), Math.round(y)]);
                if (window.labels.length > 600) window.labels.splice(0, 300);
                return write.call(this, t, x, y, ...args);
            };
        },
        { key, raw: JSON.stringify(web ? b : { version: 1, platform, battle: b }) },
    );
    const expect = (t) =>
        page.waitForFunction((t) => window.labels.some(([l]) => l.includes(t)), t);
    const shot = (tag) => page.screenshot({ path: output + '/' + platform + '-' + tag + '.png' });
    const read = () =>
        page.evaluate((k) => {
            const s = JSON.parse(localStorage.getItem(k));
            return s.battle || s;
        }, key);
    try {
        await page.goto(url, { timeout: 90000 });
        if (web) {
            await page.waitForFunction(
                () =>
                    document.body.innerText.includes('继续冒险') ||
                    window.labels.some(([t]) => /复活|再留一波|幽暗森林/.test(t)),
            );
            const button = page.getByText('继续冒险', { exact: true }).first();
            if (await button.isVisible()) await button.click();
        } else {
            await expect('继续冒险');
            await page.evaluate(() =>
                document.querySelector('a')?.style.setProperty('visibility', 'hidden'),
            );
            await page.waitForTimeout(300);
            await page.mouse.click(195, 412);
        }
        if (scene === 'edge') {
            await expect('幽暗森林');
            await page.waitForTimeout(360);
            await shot('edge');
            assert.equal((await read()).front, '1,0');
            return;
        }
        if (scene === 'revive') {
            await expect('满血复活');
            await page.waitForTimeout(250);
            await shot(scene);
            await page.mouse.click(195, 483);
        } else {
            await expect('再留一波');
            await shot(scene);
            if (scene === 'delay') {
                await page.mouse.click(252, 575);
                await page.waitForTimeout(500);
                assert.equal((await read()).route?.delayed, true);
                return;
            }
        }
        await expect('进入营地');
        await page.waitForTimeout(350);
        await shot(scene + '-arrived');
        const saved = await read();
        assert.equal(regionAt(saved.world, saved.player).index, 2);
        assert.ok(saved.hp > 0);
        if (scene === 'revive') assert.equal(saved.shield, 8000);
        console.log(platform, scene, saved.front, saved.player);
    } catch (e) {
        await shot(scene + '-error');
        const labels = await page.evaluate(() => window.labels.slice(-28));
        console.error(platform, scene, JSON.stringify(labels).slice(-520), String(e).slice(0, 215));
        errors.push(platform + scene);
    } finally {
        await page.close();
    }
}
try {
    for (const platform of process.argv.length > 2 ? process.argv.slice(2) : ['wx', 'tt', 'web'])
        for (const scene of (process.env.MAP01_CASES || 'auto,revive,delay,edge').split(','))
            await check(platform, scene);
} finally {
    await browser.close();
}
assert.deepEqual(errors, []);
