import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const root = new URL('../build/combat_impact/direction/', import.meta.url);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
        const proto = CanvasRenderingContext2D.prototype;
        const text = proto.fillText;
        window.labels = new Set();
        proto.fillText = function (t, ...args) {
            window.labels.add(String(t));
            return text.call(this, t, ...args);
        };
    });
    for (const v of ['direction', 'trial'])
        for (const name of ['sword', 'mage', 'late-sword', 'late-mage']) {
            await p.goto(new URL('index.html', root).href);
            await p.locator('a[href="' + v + '.html#' + name + '"]').click();
            await p.waitForFunction(
                () => window.labels?.has('继续冒险'),
                null,
                { timeout: 4000 },
            );
            await p.mouse.click(195, 487);
            const wave = name.startsWith('late') ? 21 : 3;
            await p.waitForFunction(
                (w) =>
                    [...window.labels].some((t) => t.includes('第' + w + '波')),
                wave,
                { timeout: 4000 },
            );
            await p.mouse.move(96, 610);
            await p.mouse.down();
            await p.mouse.move(51, 595);
            await p.waitForTimeout(210);
            await p.mouse.up();
            await p.waitForTimeout(110);
            await p.screenshot({
                path:
                    'build/combat_impact/direction/' + v + '-' + name + '.png',
            });
            assert.equal(await p.evaluate(() => localStorage.length), 0);
            console.log(v, name, wave);
        }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
