import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { BIOMES, regionAt, explore } from '../shared/world.ts';
import { viewpoint } from './region-point.mjs';
import { pathToFileURL } from 'node:url';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const errors = [];
    for (const [i, biome] of BIOMES.entries()) {
        const b = new Battle();
        b.started = true;
        b.world.seed = 93;
        b.player = viewpoint(b.world, i);
        explore(b.world, b.player);
        assert.equal(regionAt(b.world, b.player).index, i);
        b.enemies = [];
        b.waves.phase = 'rest';
        b.waves.left = 15000;
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
        });
        p.setDefaultTimeout(10000);
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('requestfailed', (r) => errors.push(r.url()));
        await p.addInitScript((state) => {
            localStorage.setItem('endless-realm.preview.1', state);
            window.biomeDraws = 0;
            window.waymarkDraws = 0;
            const draw = CanvasRenderingContext2D.prototype.drawImage;
            CanvasRenderingContext2D.prototype.drawImage = function (
                img,
                ...args
            ) {
                if (img.src?.endsWith('/biomes.webp')) window.biomeDraws++;
                if (img.src?.endsWith('/waymarks.webp')) window.waymarkDraws++;
                return draw.call(this, img, ...args);
            };
        }, JSON.stringify(b));
        await p.goto(pathToFileURL('index.html').href);
        await p.getByText('继续冒险').tap();
        if (i)
            await p.waitForFunction(
                () => window.biomeDraws > 0 && window.waymarkDraws > 0,
            );
        else
            assert.equal(
                await p.evaluate(() =>
                    performance
                        .getEntriesByType('resource')
                        .some((r) => /\/(biomes|waymarks)\.webp$/.test(r.name)),
                ),
                false,
            );
        await p.waitForTimeout(220);
        assert.ok((await p.innerText('#location')).includes(biome.name));
        await p.screenshot({ path: '.test-biome_' + i + '.png' });
        console.log(
            biome.name,
            b.player.x,
            b.player.y,
            await p.evaluate(() => window.biomeDraws),
        );
        await p.close();
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
