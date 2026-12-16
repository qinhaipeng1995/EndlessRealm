import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({
        viewport: { width: 520, height: 924 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL('map.html').href);
    await page.screenshot({ path: 'map.png' });
    await page.mouse.click(260, 587);
    await page.screenshot({ path: 'lost.png' });
    await page.route('**/map_sprites.webp', (route) => route.abort());
    await page.route('**/map_frame.webp', (route) => route.abort());
    await page.reload();
    await page.screenshot({ path: 'fallback.png' });
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
