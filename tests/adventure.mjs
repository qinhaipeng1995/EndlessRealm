import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { stepWaves } from '../shared/waves.ts';
import { createGear, awardGear } from '../shared/equipment.ts';
import { spawnDrops } from '../shared/drops.ts';
import { explore } from '../shared/world.ts';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage({
        viewport: { width: 390, height: 780 },
        hasTouch: true,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
    });
    p.setDefaultTimeout(6000);
    const b = new Battle();
    b.inventory = createGear(true, true);
    for (let i = 0; i < 3; i++) awardGear(b.inventory, 12, false, () => 0);
    b.world.seed = 93;
    b.player = { x: -610, y: 345 };
    explore(b.world, b.player);
    b.level = 12;
    b.wave = 8;
    b.enemies = [];
    b.started = true;
    b.shield = 3500;
    stepWaves(b, 0);
    b.ranks = [3, 3, 4];
    spawnDrops(b.drops, b.inventory, 12, true, -503, 295, 4, () => 0.999);
    const url = pathToFileURL('index.html').href;
    await p.addInitScript(
        (s) =>
            localStorage.setItem('endless-realm.preview.1', JSON.stringify(s)),
        JSON.parse(JSON.stringify(b)),
    );
    await p.goto(url);
    await p.getByText('继续冒险').tap();
    await p.waitForTimeout(620);
    await p.screenshot({ path: '.test-forest.png' });
    await p.locator('#map').tap();
    await p.locator('[data-do="out"]').tap();
    await p.screenshot({ path: '.test-map.png' });
    await p.locator('[data-do="exit"]').tap();
    await p.locator('#bag').tap();
    const before = await p.locator('.gear-box header span').innerText();
    await p.getByRole('button', {name:'快捷分解'}).tap();
    await p.getByText('取消').tap();
    await p.getByRole('button', {name:'快捷分解'}).tap();
    await p.getByText('确认分解').tap();
    await p.getByText('已分解 3 件装备').waitFor();
    const recycled = await p.evaluate(
        () =>
            JSON.parse(localStorage.getItem('endless-realm.preview.1'))
                .inventory,
    );
    assert.equal(recycled.items.length, 1);
    assert.equal(
        before.replace(/\s/g, ''),
        String(recycled.gold) + String(recycled.stones - 3),
    );
    await p.getByRole('button', { name: '更多操作', exact: true }).tap();
    await p.getByText('强化', { exact: true }).tap();
    await p.getByText('取消').tap();
    await p.getByRole('button', { name: '返回战斗' }).tap();
    await p.keyboard.down('a');
    await p.waitForTimeout(800);
    await p.keyboard.up('a');
    await p.locator('#settings').tap();
    const s = await p.evaluate(() =>
        JSON.parse(localStorage.getItem('endless-realm.preview.1')),
    );
    assert.ok(s.player.x < -650);
    assert.ok(s.inventory.stones >= recycled.stones);
    assert.deepEqual(errors, []);
    console.log('Edge · 森林、地图、快捷分解、强化预览、跨区移动 OK');
} finally {
    await browser.close();
}
