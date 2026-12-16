import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { createWorld, explore } from '../shared/world.ts';
import {
    campAt,
    acceptPatrol,
    advancePatrol,
    patrolInfo,
} from '../shared/camps.ts';
import { createGear } from '../shared/equipment.ts';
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
        if (m.type() === 'error') errors.push(m.text());
    });
    p.setDefaultTimeout(5500);
    const key = 'endless-realm.preview.1';
    await p.goto(pathToFileURL('index.html').href);
    const b = new Battle();
    b.world = createWorld(0);
    b.started = true;
    b.level = 10;
    b.player = { x: 138, y: 296 };
    b.inventory = createGear(true, true);
    explore(b.world, campAt(b.world, 2, 0));
    async function load(s) {
        await p.evaluate(
            ([k, s]) => localStorage.setItem(k, JSON.stringify(s)),
            [key, s],
        );
        await p.reload();
        await p.getByText('继续冒险').tap();
    }
    const snap = (name) => p.screenshot({ path: '.test-' + name + '.png' });
    const state = () =>
        p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    await load(b);
    await p.locator('#camp').waitFor();
    await snap('outpost');
    await p.locator('#camp').tap();
    await snap('camp');
    assert.ok(
        await p
            .locator('.camp-panel')
            .evaluate((n) => n.scrollHeight <= n.clientHeight + 1),
    );
    await p.getByText(/接取巡查/).tap();
    assert.equal((await state()).world.patrol.stage, 0);
    await p.locator('#map').tap();
    await p.locator('[data-do="patrol"]').tap();
    await snap('journey');
    await p.locator('[data-do="exit"]').tap();
    await p.locator('#camp').tap();
    await p.getByText(/营地传送/).tap();
    await p.locator('.camp-scroll button').first().tap();
    assert.ok((await state()).player.x > 890);
    await p.locator('#camp').tap();
    await snap('portal');
    await p.getByText(/营地传送/).tap();
    await p.locator('.camp-scroll button').first().tap();
    assert.ok((await state()).player.x < 200);
    acceptPatrol(b);
    b.player = patrolInfo(b.world).target;
    advancePatrol(b, 0);
    b.player = patrolInfo(b.world).target;
    advancePatrol(b, 0);
    advancePatrol(b, 10);
    b.player = { x: 138, y: 296 };
    await load(b);
    await p.locator('#camp').tap();
    await p.getByText(/领取巡查/).tap();
    const s = await state();
    assert.ok(s.world.completed['0,0']);
    assert.equal(s.inventory.gold, b.inventory.gold + 200);
    await p.getByText('返回战斗').tap();
    await p.locator('#camp').tap();
    await p.getByText('本营地巡查已完成').waitFor();
    assert.deepEqual(errors, []);
    console.log('Edge 营地、接取、标记、传送往返、领奖及防重 OK');
} finally {
    await browser.close();
}
