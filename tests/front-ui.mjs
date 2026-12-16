import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { isWalkable } from '../shared/navigation.ts';
import { explore } from '../shared/world.ts';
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
    p.setDefaultTimeout(8000);
    const b = new Battle();
    b.started = true;
    b.world.seed = 93;
    b.level = 9;
    b.wave = 7;
    b.waves.wave = 7;
    b.waves.left = 18700;
    b.waves.phase = 'rest';
    b.enemies = [];
    b.shield = 12000;
    let y = 345;
    while (
        y < 650 &&
        !Array.from({ length: 180 }, (_, i) =>
            isWalkable(b.world, { x: 1080 + i, y }),
        ).every(Boolean)
    )
        y += 10;
    assert.ok(y < 650);
    b.player = { x: 1120, y };
    explore(b.world, b.player);
    const k = 'endless-realm.preview.1';
    await p.addInitScript(
        ({ k, v }) => {
            if (!localStorage.getItem(k)) localStorage.setItem(k, v);
        },
        { k, v: JSON.stringify(b) },
    );
    await p.goto(pathToFileURL('index.html').href);
    const resume = () => p.getByText('继续冒险').tap();
    const saved = () =>
        p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
    const walk = async (key, wave) => {
        await p.keyboard.down(key);
        await p
            .locator('#location')
            .filter({ hasText: '第' + wave + '波' })
            .waitFor();
        await p.keyboard.up(key);
    };
    await resume();
    await walk('d', 1);
    await p.screenshot({ path: '.test-front.png' });
    await p.locator('#map').tap();
    await p.locator('.front-rule').waitFor();
    assert.match(await p.innerText('.front-rule'), /第 1 波/);
    await p.locator('.sheet canvas').tap({ position: { x: 90, y: 180 } });
    assert.match(await p.innerText('.front-rule'), /第 7 波/);
    await p.screenshot({ path: '.test-front_map.png' });
    await p.locator('[data-do="exit"]').tap();
    await p.keyboard.press('Escape');
    const before = await saved();
    assert.equal(before.front, '1,0');
    await p.reload();
    await resume();
    await walk('a', 7);
    await p.keyboard.press('Escape');
    const after = await saved();
    assert.equal(after.front, '0,0');
    assert.ok(
        after.waves.left <= before.resting['0,0'].waves.left &&
            after.waves.left > before.resting['0,0'].waves.left - 500,
    );
    assert.deepEqual(errors, []);
    console.log('Edge 步行跨区、地图、重载和回程 OK');
} finally {
    await browser.close();
}
