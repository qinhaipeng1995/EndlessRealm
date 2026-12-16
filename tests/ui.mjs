import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
        if (m.type() === 'error' || m.text().includes('TypeError'))
            errors.push(m.text().slice(0, 450));
    });
    p.setDefaultTimeout(50000);
    await p.goto(pathToFileURL('index.html').href);
    await p.waitForFunction(
        () => document.querySelector('#xp').style.width === '0%',
    );
    await p.screenshot({ path: '.test-start.png' });
    assert.equal(
        await p.evaluate(() => document.documentElement.dataset.renderer),
        'sprite',
    );
    await p.mouse.move(68, 550);
    await p.mouse.down();
    await p.mouse.move(100, 540);
    await p.waitForSelector('#hint', { state: 'hidden' });
    await p.mouse.up();
    await p.waitForTimeout(2150);
    await p.screenshot({ path: '.test-play.png' });
    await p.waitForSelector('.card');
    await p.screenshot({ path: '.test-choice.png' });
    await p.getByText('暂存').tap();
    await p.locator('#later').tap();
    await p.locator('.card').first().tap();
    await p.waitForSelector('.card');
    await p.locator('.card').nth(1).tap();
    await p.locator('#bag').tap();
    await p.screenshot({ path: '.test-bag.png' });
    await p.getByText('穿戴', { exact: true }).tap();
    await p.getByText('卸下', { exact: true }).tap();
    assert.ok(await p.getByText('卸下', { exact: true }).isVisible());
    assert.equal(await p.locator('.gear-grid > *').count(), 15);
    await p.getByRole('button', { name: '返回战斗' }).tap();
    await p.locator('#settings').tap();
    await p.reload();
    await p.getByText('继续冒险').tap();
    await p.locator('#bag').tap();
    await p.getByText('卸下', { exact: true }).tap();
    await p.getByRole('button', { name: '返回战斗' }).tap();
    await p.locator('#settings').tap();
    await p.getByText(/角色外观/).tap();
    await p.getByText('继续冒险').tap();
    await p.waitForFunction(
        () => document.documentElement.dataset.renderer === 'webgl2',
    );
    await p.screenshot({ path: '.test-models.png' });
    assert.equal(
        await p.evaluate(() => document.documentElement.dataset.renderer),
        'webgl2',
    );
    await p.goto(pathToFileURL('docs/gallery.html').href);
    assert.equal(
        await p.evaluate(
            () =>
                Array.from(document.images).filter((i) => i.naturalWidth > 0)
                    .length,
        ),
        6,
    );
    await p.setViewportSize({ width: 1060, height: 1360 });
    await p.screenshot({ path: '.test-gallery.png', fullPage: true });
    assert.deepEqual(errors, []);
    console.log('Edge OK');
} finally {
    await browser.close();
}
