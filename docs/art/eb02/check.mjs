// 只打开本机审稿页，导出概念画面并检查控件。需要本机 Edge。
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const root = 'docs/art/eb02/';
try {
    const page = await browser.newPage({ viewport: { width: 1230, height: 850 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => errors.push(r.url()));
    page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto(pathToFileURL('docs/eb02.html').href);
    await page.waitForSelector('[data-ready]', { timeout: 6000 });
    assert.equal(await page.locator('#gallery button').count(), 12);
    const capture = (sel, name) => page.locator(sel).screenshot({ path: root + name + '_r1.png' });
    const click = (sel, i) =>
        page
            .locator(sel + ' button')
            .nth(i)
            .click();
    await capture('.review', 'review');
    await capture('#collection', 'overview');
    await click('nav', 0);
    await capture('#stage', 'jelly');
    await click('#moves', 1);
    await capture('#stage', 'guard');
    await click('nav', 1);
    await click('#moves', 1);
    await capture('#stage', 'dash');
    await click('#outcomes', 3);
    await capture('#stage', 'crowd');
    await click('#outcomes', 0);
    await click('nav', 2);
    await click('#moves', 1);
    await capture('#stage', 'bat');
    await click('nav', 3);
    await click('#moves', 1);
    await capture('#stage', 'elder');
    await click('nav', 4);
    await capture('#stage', 'ice');
    await click('nav', 5);
    await click('#moves', 1);
    await capture('#stage', 'ring');
    await click('nav', 1);
    await click('#outcomes', 1);
    await capture('#stage', 'dodge');
    await click('#outcomes', 2);
    await capture('#stage', 'shield');
    await click('#outcomes', 4);
    await capture('#stage', 'lite');
    await click('#outcomes', 0);
    await page.locator('#zoom').click();
    await page.locator('#speed').click();
    await page.locator('#play').click();
    await page.waitForTimeout(240);
    await page.locator('#play').click();
    assert(await page.evaluate(() => !playing && time < 0));
    await page.locator('#speed').click();
    await click('#phase', 2);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: root + 'mobile_r1.png' });
    console.log(
        await page.evaluate(() => Object.entries(images).map(([k, img]) => [k, img.width, img.height])),
    );
    console.log(
        await page.evaluate(() => {
            let renders = 0;
            for (const m of moves)
                for (const t of [-m.duration, -m.duration * 0.5, -201, -1, 0, 60, 180, 239, 240, 350])
                    for (let state = 0; state < 5; state++)
                        for (const fresh of [false, true]) {
                            render(proposal, m, t, state, fresh);
                            renders++;
                        }
            return renders;
        }),
    );
    await page.locator('#zoom').click();
    for (const w of [320, 360, 390, 768, 930, 1280]) {
        await page.setViewportSize({ width: w, height: 844 });
        for (const index of [0, 5, 9, 11]) {
            await click('#gallery', index);
            assert.equal(await page.evaluate(() => move.id), index);
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
    }
    await page.locator('input').focus();
    await page.keyboard.press('End');
    assert.equal(await page.evaluate(() => time), 350);
    await page.locator('#play').click();
    await page.waitForFunction(() => !playing, null, { timeout: 5000 });
    assert.equal(await page.evaluate(() => time), 350);
    assert.deepEqual(errors, []);
    console.log('审稿回放通过');
} finally {
    await browser.close();
}
