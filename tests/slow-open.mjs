import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { Battle } from '../shared/battle.ts';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const file of [

        'index.html',

        'build/mini/晨曦谷-触控试玩.html',
    ]) {
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
        });
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        const b = new Battle();
        b.level = 15;
        b.points = 14;
        b.started = true;
        await p.addInitScript((b) => {
            if (location.pathname.endsWith('/index.html'))
                localStorage.setItem(
                    'endless-realm.preview.1',
                    JSON.stringify(b),
                );
            const orig = CanvasRenderingContext2D.prototype.fillText;
            window.words = [];
            CanvasRenderingContext2D.prototype.fillText = function (
                t,
                ...args
            ) {
                words.push(String(t));
                return orig.call(this, t, ...args);
            };
        }, b);
        await p.goto(pathToFileURL(file).href);
        await p.waitForTimeout(1300);
        if (file === 'index.html') {
            console.log(errors, await p.locator('section').innerText());
            await p.getByText('继续冒险').click({ timeout: 3500 });
            await p.locator('#slowRow button').first().click({ timeout: 3000 });
            await p.waitForTimeout(300);
        } else {
            await p.mouse.click(195, 583);
            await p.waitForTimeout(400);
        }
        await p.screenshot({ path: 'build/integration_15_5/public/' + file.split('/').pop() + '.png' });
        console.log(file, errors, await p.evaluate(() => words.slice(-12)));
        assert.deepEqual(errors, []);
        if (file === 'fast.html')
            assert(await p.evaluate(() => words.includes('收起 ×14')));
        if (file === 'index.html')
            assert.match(await p.locator('#later').innerText(), /13/);
        await p.close();
    }
} finally {
    await browser.close();
}

