import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { createWorld, explore } from '../shared/world.ts';
import { ruinAt } from '../shared/ruins.ts';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const errors = [],
        seen = new Set();
    const p = await browser.newPage({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
    });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('requestfailed', (r) => errors.push(r.url()));
    p.on('requestfinished', (r) => {
        if (r.url().includes('ruin_')) seen.add(r.url().split('/').at(-1));
    });
    p.setDefaultTimeout(7000);
    const key = 'endless-realm.preview.1',
        url = pathToFileURL('index.html').href;
    await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
    await p.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
    await p.goto(url);
    const b = new Battle();
    b.world = createWorld(93);
    b.started = true;
    b.level = 5;
    b.enemies = [];
    b.waves.phase = 'rest';
    b.waves.left = 23000;
    const r = ruinAt(b.world, -1, 0);
    async function draw(ms = 112) {
        await p.clock.runFor(ms);
        await p.waitForTimeout(90);
        await p.clock.runFor(32);
    }
    const click = (selector) => p.locator(selector).evaluate((e) => e.click());
    const state = () =>
        p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const shot = (name) =>
        p.screenshot({ path: '.test-ruin_' + name + '.png' });
    async function load(raw) {
        await p.evaluate(
            ([k, s]) => localStorage.setItem(k, JSON.stringify(s)),
            [key, raw],
        );
        await p.reload();
        await p.getByText('继续冒险').evaluate((e) => e.click());
        await draw();
    }
    await load(b);
    await click('#map');
    await click('[data-do="ruin"]');
    assert.match(await p.innerText('.world-map .place'), /星纹石碑/);
    await shot('map');
    await click('[data-do="set"]');
    assert.deepEqual((await state()).world.waypoint, r.clue);
    const s = await state();
    s.player = { x: r.clue.x + 90, y: r.clue.y };
    explore(s.world, s.player);
    await load(s);
    await shot('clue');
    await p.keyboard.down('a');
    await draw(480);
    await p.keyboard.up('a');
    assert.equal((await state()).world.ruins[r.key], 1);
    const next = await state();
    assert.deepEqual(next.world.waypoint, r.west);
    next.player = { x: r.west.x, y: r.west.y + 100 };
    explore(next.world, next.player);
    await load(next);
    await shot('gate');
    await p.keyboard.down('w');
    await draw(560);
    await p.keyboard.up('w');
    await draw(1050);
    await shot('half');
    const partial = await state();
    assert.equal(partial.world.ruins[r.key], 3);
    assert.deepEqual(partial.world.waypoint, r.east);
    await load(partial);
    await p.keyboard.down('d');
    await draw(840);
    await p.keyboard.up('d');
    await draw(1100);
    const unlocked = await state();
    assert.equal(unlocked.world.ruins[r.key], 7);
    assert.deepEqual(unlocked.world.waypoint, r.gate);
    await shot('open');
    await p.keyboard.down('a');
    await draw(400);
    await p.keyboard.up('a');
    await shot('claimed');
    const won = await state();
    assert.equal(won.world.ruins[r.key], 8);
    assert.equal(won.inventory.gold, unlocked.inventory.gold + r.gold);
    assert.equal(won.inventory.stones, unlocked.inventory.stones + r.stones);
    await load(won);
    await click('#settings');
    assert.deepEqual((await state()).inventory, won.inventory);
    assert.deepEqual(errors, []);
    assert.equal(seen.size, 4);
    console.log('Edge 遗迹导航、四种素材、读档续解、奖励防重通过');
} finally {
    await browser.close();
}
