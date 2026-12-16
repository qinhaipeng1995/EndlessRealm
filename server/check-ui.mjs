import { chromium } from 'playwright-core';
import { startSync } from './sync.mjs';
import assert from 'node:assert/strict';

const server = await startSync();
let browser;
try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const errors = [];
    async function seat(id) {
        const page = await browser.newPage({
            viewport: { width: 390, height: 850 },
        });
        page.on('pageerror', (e) => errors.push(e.message));
        await page.goto(server.url);
        await page
            .locator('#seats button')
            .nth(id - 1)
            .click();
        return page;
    }
    const pages = await Promise.all([seat(1), seat(2)]);
    await Promise.all(
        pages.map(async (page, i) => {
            await page.getByText(/2 人在线/).waitFor();
            const box = await page.locator('canvas').boundingBox();
            await page.mouse.click(
                box.x + box.width * (i ? 0.56 : 0.44),
                box.y + box.height * 0.38,
            );
            await page.getByText('领取 10 金币').waitFor();
        }),
    );
    await pages[0].locator('#claim').click();
    await pages[0].getByText(/我的金币 10/).waitFor();
    await pages[0].close();
    await pages[1].getByText(/1 人在线/).waitFor();
    await pages[1].getByText('领取 20 金币').waitFor();
    assert.deepEqual(errors, []);
    console.log('Edge 双窗口通过');
} finally {
    await browser?.close();
    await server.close();
}
