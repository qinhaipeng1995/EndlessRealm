import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'msedge' });
try {
    for (const [width, height] of [
        [390, 693],
        [320, 568],
        [390, 844],
    ]) {
        const page = await browser.newPage({
            viewport: { width, height },
            hasTouch: true,
            reducedMotion: 'reduce',
        });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.goto(
            pathToFileURL('build/wardrobe/trial/index.html').href + '#jade',
        );
        const grid = page.locator('.gear-grid');
        const slots = page.locator('.gear-stage .gear-item');
        const model = page.locator('.wear-toggle canvas');
        assert.equal(await model.getAttribute('data-view'), 'model');
        assert.equal(await slots.count(), 8);
        assert.equal(await grid.locator('button').count(), 13);
        assert.equal(await grid.locator('.gear-empty').count(), 2);
        await page.screenshot({ path: '.test-jade-' + height + '.png' });
        const rects = await page
            .locator('.gear-stage .gear-item,.gear-grid > *, .wardrobe-totals')
            .evaluateAll((nodes) =>
                nodes.map((node) => {
                    const r = node.getBoundingClientRect();
                    return [r.x + r.width / 2, r.y + r.height / 2].map(
                        Math.round,
                    );
                }),
            );
        console.log(height, JSON.stringify(rects));
        if (height === 693) {
            const reference = [
                ...[53, 337].flatMap((x) =>
                    [109, 176, 242, 308].map((y) => [x, y]),
                ),
                [195, 366],
                ...[469, 534, 601].flatMap((y) =>
                    [60, 128, 195, 263, 331].map((x) => [x, y]),
                ),
            ];
            assert.equal(rects.length, reference.length);
            for (const [i, point] of rects.entries())
                assert.ok(
                    point.every(
                        (v, axis) => Math.abs(v - reference[i][axis]) <= 1,
                    ),
                );
        }
        for (const [x, y] of rects)
            assert.ok(x > 0 && x < width && y > 0 && y < height);
        const id = await slots.nth(1).getAttribute('data-id');
        await slots.nth(1).tap();
        assert.equal(
            await page
                .locator('.gear-item[aria-pressed=true]')
                .getAttribute('data-id'),
            id,
        );
        await grid.locator('button').first().tap();
        await page.locator('[data-action=toggle]').tap();
        assert.ok(await grid.isVisible());
        assert.deepEqual(errors, []);
        await page.close();
    }
} finally {
    await browser.close();
}
