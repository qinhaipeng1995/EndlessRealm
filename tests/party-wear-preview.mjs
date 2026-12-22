import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const flow = process.argv.includes('--flow');
const root = flow
    ? 'build/cape_flow/'
    : process.argv.includes('--fit')
      ? 'build/cloth_fit/'
      : 'build/party_wear/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({
        viewport: { width: 800, height: 780 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
        const create = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, opts) {
            return create.call(this, type, {
                ...opts,
                willReadFrequently: true,
            });
        };
    });
    await page.goto(pathToFileURL(root + 'outfits.html').href);
    await page.waitForSelector('body[data-ready]', { timeout: 6000 });
    await page.evaluate(
        () =>
            (window.pixels = () =>
                [...document.querySelectorAll('canvas')].map((c) => {
                    const bytes = c
                        .getContext('2d')
                        .getImageData(0, 0, c.width, c.height).data;
                    let hash = 2166136261;
                    for (const n of new Uint32Array(bytes.buffer))
                        hash = Math.imul(hash ^ n, 16777619);
                    return hash;
                })),
    );
    const pixels = () => page.evaluate(() => window.pixels());
    const idle = await pixels();
    assert.equal(new Set(idle).size, 6);
    await page.screenshot({ path: root + 'looks.png', fullPage: true });
    const buttons = page.locator('button');
    await buttons.nth(6).click();
    const bare = await pixels();
    assert.equal(new Set(bare).size, 2);
    await buttons.nth(6).click();
    assert.deepEqual(await pixels(), idle);
    if (flow) {
        await page.check('#breeze');
        await page.waitForFunction(
            (old) => window.pixels().every((v, i) => v !== old[i]),
            idle,
            { timeout: 2500 },
        );
        await page.uncheck('#breeze');
        assert.deepEqual(await pixels(), idle);
    }
    if (flow || process.argv.includes('--fit')) {
        for (const mode of ['mix', 'base', 'full']) {
            await page.selectOption('#fabric', mode);
            const sample = await pixels();
            if (mode === 'full') assert.deepEqual(sample, idle);
            else assert.ok(sample.every((v, i) => v !== idle[i]));
            const variants = new Set();
            for (let i = 0; i < 6; i++) {
                await page.selectOption('#grade', String(i));
                variants.add(JSON.stringify(await pixels()));
            }
            assert.equal(variants.size, 6);
        }
    }
    for (let j = 0; j < 2; j++) {
        for (let i = 1; i <= 4; i++) {
            await buttons.nth(i).click();
            if (i < 3)
                await page.waitForFunction(
                    (old) =>
                        window.pixels().every((value, k) => value !== old[k]),
                    await pixels(),
                    { timeout: 3000, polling: 130 },
                );
            assert.equal(new Set(await pixels()).size, 6);
            if (j === 0)
                await page.screenshot({
                    path: root + 'pose_' + i + '.png',
                    fullPage: true,
                });
        }
        await buttons.nth(5).click();
    }
    await page.setViewportSize({ width: 320, height: 568 });
    await buttons.first().click();
    assert.ok(
        await page.evaluate(
            () => document.body.scrollWidth <= 320 && localStorage.length === 0,
        ),
    );
    assert.deepEqual(errors, []);
    console.log('离线试衣间双视角、六个造型、五种动作、卸装与小屏通过');
} finally {
    await browser.close();
}
