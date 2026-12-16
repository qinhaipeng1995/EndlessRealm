import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const dir = process.argv.includes('--next') ? 'build/motion_15_1/' :
    process.argv.includes('--refine') ? 'build/motion_refine/' : 'build/motion/';
await mkdir(dir, { recursive: true });
const source = await build({
    entryPoints: ['client/stride.ts'],
    bundle: true,
    write: false,
    globalName: 'motion',
});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({ viewport: { width: 720, height: 960 } });
    await page.addScriptTag({ content: source.outputFiles[0].text });
    const images = await Promise.all(['hero_moves', 'mage'].map(async name =>
        'data:image/webp;base64,' + (await readFile('client/mini/assets/' + name + '.webp')).toString('base64'),
    ));
    const count = await page.evaluate(async (images) => {
        const canvas = document.createElement('canvas');
        canvas.width = 720;
        canvas.height = 960;
        document.body.style.margin = '0';
        document.body.append(canvas);
        const g = canvas.getContext('2d');
        let count = 0;
        for (let job = 0; job < 2; job++) {
            const img = new Image();
            img.src = images[job];
            await img.decode();
            for (let i = 0; i < 12; i++) {
                const x = (i % 4) * 180;
                const y = (Math.floor(i / 4) + job * 3) * 160;
                const part = motion.stride(!!job, i % 4, 4 + Math.floor(i / 4));
                g.save();
                motion.alignStep(g, !!job, i % 4, true, 154);
                motion.drawStride(g, img, part, x + 10, y + 8, 154);
                g.restore();
                const pixels = g.getImageData(x, y, 180, 160).data;
                if (pixels.filter((n, i) => i % 4 === 3 && n > 128).length > 4000) count++;
            }
        }
        canvas.style.background = '#a9d8c7';
        return count;
    }, images);
    await page.screenshot({ path: dir + 'stride.png' });
    assert.equal(count, 24);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width: 410, height: 650 });
    await page.goto(pathToFileURL(dir + 'index.html').href);
    await page.waitForFunction(() => document.querySelector('output').value.includes('向'), undefined, { timeout: 5000 });
    await page.click('#pause');
    await page.click('#speed');
    await page.click('#rear');
    await page.click('#job');
    await page.evaluate(() => {
        for (let i = 0; i < 10; i++) document.querySelector('#next').click();
    });
    await page.screenshot({ path: dir + 'trial.png' });
    await page.click('#zoom');
    await page.screenshot({ path: dir + 'close.png' });
    await page.click('#zoom');
    const label = () => page.locator('output').textContent();
    const before = await label();
    await page.click('#turn');
    assert.notEqual((await label()).slice(0, 2), before.slice(0, 2));
    await page.click('#job');
    await page.click('#zoom');
    await page.evaluate(() => {
        for (let i = 0; i < 11; i++) document.querySelector('#next').click();
    });
    await page.screenshot({ path: dir + 'sword_close.png' });
    if (process.argv.includes('--next')) {
        await page.click('#rest');
        await page.evaluate(() => {
            for (let i = 0; i < 122; i++) document.querySelector('#next').click();
        });
        await page.screenshot({ path: dir + 'blink.png' });
        await page.click('#hit');
        await page.click('#next');
        await page.screenshot({ path: dir + 'hurt.png' });
        await page.click('#run');
        await page.evaluate(() => {
            for (let i = 0; i < 15; i++) document.querySelector('#next').click();
        });
        await page.screenshot({ path: dir + 'running.png' });
    }
    assert.deepEqual(errors, []);
    assert.equal(await page.evaluate(() => localStorage.length), 0);
} finally {
    await browser.close();
}
