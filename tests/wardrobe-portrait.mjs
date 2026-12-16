import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { makeHero } from '../client/models.ts';
import { prepareBlink } from '../client/wardrobePortrait.ts';

const browser = await chromium.launch({ channel: 'msedge' });
try {
    for (const mage of [false, true]) {
        const hero = makeHero(mage, true);
        const geo = hero.eyes.geometry;
        const blink = prepareBlink(geo);
        const pos = geo.attributes.position;
        const open = pos.array.slice();
        blink(1);
        assert.ok(pos.array.every(Number.isFinite));
        assert.notDeepEqual(pos.array, open);
        const version = pos.version;
        blink(1);
        assert.equal(pos.version, version);
        blink(0);
        assert.deepEqual(pos.array, open);
        const page = await browser.newPage({
            viewport: { width: 390, height: 693 },
            deviceScaleFactor: 2,
        });
        await page.addInitScript(() => {
            window.sample = 1000;
            window.requestAnimationFrame = (fn) =>
                setTimeout(() => fn(window.sample), 40);
            performance.now = () => window.sample;
        });
        await page.goto(pathToFileURL('build/wardrobe/trial/index.html').href);
        if (mage) await page.getByRole('button', { name: '切换职业' }).click();
        const canvas = page.locator('.wear-toggle canvas');
        const box = await canvas.boundingBox();
        const outfit = await canvas.getAttribute('data-outfit');
        let angle = mage ? -0.29 : 0.32;
        for (const [name, target] of [
            ['front', 0],
            ['side', 1.45],
            ['back', Math.PI],
            ['return', 1.6],
            ['blink', 0],
        ]) {
            if (name === 'blink')
                await page.evaluate(() => (window.sample = 2400));
            await page.mouse.move(195, box.y + box.height / 2);
            await page.mouse.down();
            await page.mouse.move(
                195 + ((target - angle) * box.width) / 5,
                box.y + box.height / 2,
            );
            await page.mouse.up();
            angle = target;
            assert.equal(await canvas.getAttribute('data-view'), 'model');
            assert.equal(await canvas.getAttribute('data-outfit'), outfit);
            await canvas.screenshot({
                path: '.test-' + (mage ? 'mage_' : 'sword_') + name + '.png',
            });
        }
        await page.close();
    }
    console.log('双职业眨眼还原、正侧背转身和拖动防误触通过');
} finally {
    await browser.close();
}
