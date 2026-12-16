import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const platform of ['wx', 'tt']) {
        const page = await browser.newPage({
            viewport: { width: 390, height: 693 },
            deviceScaleFactor: 2,
            hasTouch: true,
        });
        const path = 'build/survival/';
        const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.addInitScript(() => {
            window.labels = new Set();
            const original = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function (
                t,
                ...args
            ) {
                window.labels.add(String(t));
                return original.call(this, t, ...args);
            };
        });
        const see = async (part) => {
            try {
                await page.waitForFunction(
                    (text) => [...window.labels].some((s) => s.includes(text)),
                    part,
                    { timeout: 4000 },
                );
            } catch (e) {
                console.log(
                    part,
                    errors,
                    await page.evaluate(() => [...window.labels].slice(-40)),
                );
                throw e;
            }
        };
        const worn = () =>
            page.evaluate(
                (k) =>
                    JSON.parse(trialStorage.getItem(k)).battle.inventory
                        .worn[2],
                key,
            );
        const shot = (name) =>
            page.screenshot({ path: path + platform + '_' + name + '.png' });
        await page.goto(
            pathToFileURL(
                path +
                    'trial/' +
                    (platform === 'wx' ? 'index' : 'tt') +
                    '.html',
            ).href,
        );
        await see('继续冒险');
        await page.touchscreen.tap(195, 412);
        await see('琥珀近卫 · 近身');
        await see('剩余 3 点生命耗尽');
        await see('绕开怪群');
        await shot('down');
        await page.evaluate(() => window.labels.clear());
        await page.touchscreen.tap(195, 577);
        await see('防御 ↑');
        await shot('hint');
        await page.touchscreen.tap(346, 97);
        await see('星砂袍');
        await shot('bag');
        assert.ok(!(await worn()));
        await page.touchscreen.tap(315, 598);
        await see('已穿戴');
        assert.equal(await worn(), 2);
        assert.equal(await page.evaluate(() => localStorage.length), 0);
        await page.reload();
        await see('继续冒险');
        assert.ok(!(await worn()));
        assert.deepEqual(errors, []);
        await page.close();
        console.log(platform, '倒地、复活、推荐、确认、存档隔离通过');
    }
} finally {
    await browser.close();
}
