import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { spawnFirstSword } from '../shared/drops.ts';
import { legacyDrop as spawnDrops } from './fbFixtures.mjs';
import { createGear } from '../shared/equipment.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const mage of [false, true]) {
        const errors = [];
        const p = await browser.newPage({
            viewport: mage
                ? { width: 320, height: 568 }
                : { width: 390, height: 693 },
            hasTouch: true,
        });
        p.on('pageerror', (e) => errors.push(e.message));
        p.setDefaultTimeout(10000);
        const b = new Battle(mage ? '法师' : '剑士');
        b.started = true;
        b.level = mage ? 3 : 12;
        b.enemies = [];
        b.world.seed = 93;
        b.waves.phase = 'rest';
        b.waves.left = 30000;
        const { x, y } = b.player;
        if (mage) spawnFirstSword(b.drops, b.inventory, x + 38, y);
        else {
            b.inventory = createGear(true, true);
            for (const [dx, dy, q, slot, set] of [
                [115, 80, 0.9999, 0.03, 0.52],
                [-115, 80, 0.995, 0.28, 0.97],
                [-114, -22, 0.97, 0.77, 0.1],
            ]) {
                const rolls = [0, q, slot, set, 0.4, 0.9];
                spawnDrops(
                    b.drops,
                    b.inventory,
                    12,
                    true,
                    x + dx,
                    y + dy,
                    0,
                    () => rolls.shift(),
                );
            }
            for (let i = 0; i < 16; i++)
                spawnDrops(
                    b.drops,
                    b.inventory,
                    12,
                    true,
                    x + 115,
                    y + 80,
                    0,
                    () => 0,
                );
        }
        b.inventory.auto = { version: 2, wear: 0, salvage: 0 }; // 保留手动拾取和翻页场景
        const key = 'endless-realm.preview.1' + (mage ? '.mage' : '');
        await p.addInitScript(
            ({ key, state }) => {
                if (!localStorage.getItem(key))
                    localStorage.setItem(key, state);
            },
            { key, state: JSON.stringify(b) },
        );
        await p.goto(
            pathToFileURL('index.html').href + (mage ? '?class=mage' : ''),
        );
        await p.getByText('继续冒险').tap();
        const card = p.locator('#pickup');
        if (!mage) {
            await p.waitForTimeout(170);
            assert.ok(await card.isHidden());
            await p.screenshot({ path: '.test-beams.png' });
            await p.keyboard.down('d');
            await p.keyboard.down('s');
            await card.waitFor();
            await p.keyboard.up('d');
            await p.keyboard.up('s');
        }
        await card.waitFor();
        await p.waitForTimeout(300);
        const id = mage ? '1' : '2';
        assert.equal(await card.getAttribute('data-piece'), id);
        assert.match(await card.innerText(), mage ? /晨风星杖/ : /史诗/);
        assert.equal(
            await p.locator('#bag').getAttribute('data-new'),
            mage ? '1' : '17',
        );
        await p.screenshot({
            path: mage ? '.test-pickup_mage.png' : '.test-pickup.png',
        });
        await card.tap();
        const selected = p.locator('.gear-item[aria-pressed="true"]');
        assert.equal(await selected.getAttribute('data-id'), id);
        await p.screenshot({
            path: mage ? '.test-pickup_mage_bag.png' : '.test-pickup_bag.png',
        });
        await p.locator('[data-action="toggle"]').tap();
        await p
            .locator('[data-action="toggle"]')
            .filter({ hasText: '卸下' })
            .waitFor();
        await p.locator('[data-cmd="back"]').tap();
        await p.locator('#veil').waitFor({ state: 'hidden' });
        const saved = await p.evaluate(
            (key) => JSON.parse(localStorage.getItem(key)),
            key,
        );
        assert.ok(saved.inventory.worn.includes(Number(id)));
        await p.reload();
        await p.getByText('继续冒险').tap();
        await p.waitForTimeout(150);
        assert.ok(await card.isHidden());
        assert.deepEqual(errors, []);
        await p.close();
    }
    console.log('Edge 成堆拾取、史诗跨页定位、法师首杖、穿戴和读档通过');
} finally {
    await browser.close();
}
