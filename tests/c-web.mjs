import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
    args: ['--disable-gpu', '--disable-background-networking', '--no-first-run'],
});
const root = 'build/check-web';
await mkdir(root, { recursive: true });
const errors = [];
import { example as scene } from './cScenes.mjs';
try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 693 },
        deviceScaleFactor: 1,
    });
    page.on('pageerror', (e) => {
        console.log(e.message);
        errors.push(e.message);
    });
    const url = pathToFileURL(resolve('index.html')).href;
    const key = 'endless-realm.preview.1';
    await page.addInitScript(
        ([k, s]) => {
            localStorage.setItem(k, s);
            window.labels = [];
            const proto = CanvasRenderingContext2D.prototype,
                draw = proto.fillText;
            proto.fillText = function (label, ...rest) {
                window.labels.push(String(label));
                if (window.labels.length > 3000) window.labels.splice(0, 2000);
                return draw.call(this, label, ...rest);
            };
        },
        [key, JSON.stringify(scene('care'))],
    );
    await page.goto(url);
    const tap = async (x, y, word) => {
        await page.evaluate(() => (window.labels = []));
        await page.mouse.click(x, y);
        await page.waitForFunction((t) => window.labels.some((l) => l.includes(t)), word, {
            timeout: 15000,
        });
    };
    try {
        await page.getByText('继续冒险', { exact: true }).first().click({ timeout: 25000 });
        await page.waitForFunction(() => window.labels.includes('进入营地　›'), null, {
            timeout: 25000,
        });
        await page.screenshot({ path: root + '/web-field.png' });
        await tap(240, 610, '前往四位');
        await tap(245, 546, '找锻造师');

        await tap(250, 617, '武器修理与重铸');
        await tap(222, 158, '武器保养');
        await tap(215, 610, '确认修理');
        await page.screenshot({ path: root + '/web-sale.png' });
        await tap(257, 618, '原件已修复');
        const gear = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).inventory, key);
        assert.equal(gear.gold, 1555);
        assert.equal(gear.items[1].used, undefined);
        assert.deepEqual(errors, []);
        console.log('网页版营地、锻造师、原件修理与独立存档通过');
    } catch (e) {
        await page.screenshot({ path: root + '/web-err.png' });
        console.log(
            await page.evaluate(() => [
                document.body.innerText.slice(0, 240),
                [...new Set(window.labels)].slice(-35),
            ]),
        );
        throw e;
    }
} finally {
    await browser.close();
}
