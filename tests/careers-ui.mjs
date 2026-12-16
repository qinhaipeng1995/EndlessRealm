import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { SKILLS } from '../configs/skills.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 740 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(5000);
    await page.goto(
        new URL('../build/careers/index.html', import.meta.url).href,
    );
    for (const [i, job] of Object.keys(SKILLS.branches).entries()) {
        await page.getByText(job, { exact: true }).click();
        await page.waitForFunction(() =>
            /伤害 [1-9]/.test(document.querySelector('output').textContent),
        );
        await page.locator('#awake').click();
        assert.ok(await page.locator('#awake').isDisabled());
        await page.waitForTimeout(680);
        await page.screenshot({ path: 'build/careers/trial_' + i + '.png' });
        assert.deepEqual(errors, []);
        console.log(job, await page.locator('output').textContent());
    }
    await page.locator('#speed').click();
    assert.equal(await page.locator('#speed').textContent(), '恢复原速');
} finally {
    await browser.close();
}
