import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'msedge' });
try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('requestfailed', (request) => errors.push(request.url()));
    await page.goto(pathToFileURL('build/wardrobe/trial/index.html').href);
    const art = page.locator('.wear-toggle canvas');
    for (const job of ['sword', 'mage']) {
        assert.equal(await art.getAttribute('data-view'), 'model');
        const actual = await art.getAttribute('data-outfit');
        await page.screenshot({ path: '.test-overview_' + job + '.png' });
        const filter = page.locator('.gear-nav select');
        await filter.selectOption({ label: '防具' });
        assert.equal(await page.locator('.gear-grid button').count(), 8);
        await filter.selectOption({ label: '全部' });
        await page.locator('.gear-grid button').first().tap();
        await page.screenshot({ path: '.test-wardrobe_' + job + '.png' });
        await page.locator('.wear-toggle').tap();
        const preview = await art.getAttribute('data-outfit');
        assert.notEqual(actual, preview);
        await page.locator('[data-action="toggle"]').tap();
        assert.equal(await art.getAttribute('data-outfit'), preview);
        await page.getByRole('button', { name: '切换职业' }).tap();
    }
    await page.reload();
    assert.equal(
        await art.getAttribute('data-outfit'),
        Array(8).fill(1).join(','),
    );
    assert.deepEqual(errors, []);
    console.log('独立换装体验双职业、试穿替换、刷新还原通过');
} finally {
    await browser.close();
}
