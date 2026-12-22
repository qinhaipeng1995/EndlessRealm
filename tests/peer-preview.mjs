import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 693 },
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL('build/peer_motion/poses.html').href);
    await page.waitForSelector('body[data-ready]', { timeout: 5000 });
    const canvas = page.locator('canvas');
    const seek = (ms) =>
        page.locator('input').evaluate((slider, t) => {
            slider.value = t;
            slider.dispatchEvent(new Event('input'));
        }, ms);
    await seek(1200);
    const shot = await canvas.screenshot({
        path: 'build/peer_motion/poses.png',
    });
    await seek(1700);
    assert.ok(!shot.equals(await canvas.screenshot()));
    await seek(1200);
    assert.ok(shot.equals(await canvas.screenshot()));
    await page.locator('button').click();
    await page.waitForFunction(
        () => Number(document.querySelector('input').value) > 1350,
    );
    await page.locator('button').click();
    assert.deepEqual(errors, []);
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    console.log('双职业离线动作演示已验证');
} finally {
    await browser.close();
}
