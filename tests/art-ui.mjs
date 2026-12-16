import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { Battle } from '../shared/battle.ts';
import { bridgeY, riverX, isWalkable } from '../shared/navigation.ts';
import { createGear } from '../shared/equipment.ts';
import { spawnDrops } from '../shared/drops.ts';
import { explore } from '../shared/world.ts';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const errors = [];
    async function pageFor(b) {
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
        });
        p.on('requestfailed', (r) => errors.push(r.url()));
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text());
        });
        p.setDefaultTimeout(8000);
        await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
        await p.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
        await p.addInitScript(
            (state) => localStorage.setItem('endless-realm.preview.1', state),
            JSON.stringify(b),
        );
        await p.goto(pathToFileURL('index.html').href);
        await p.getByText('继续冒险').waitFor();
        await p.evaluate(() =>
            [...document.querySelectorAll('section button')]
                .find((e) => e.textContent === '继续冒险')
                .click(),
        );
        await p.clock.runFor(64);
        return p;
    }
    const state = (p) =>
        p.evaluate(() =>
            JSON.parse(localStorage.getItem('endless-realm.preview.1')),
        );
    const shot = (p, n) => p.screenshot({ path: '.test-' + n + '.png' });
    const start = new Battle();
    start.world.seed = 93;
    start.started = true;
    start.enemies[0].x = 296;
    start.enemies[0].y = 301;
    start.act();
    assert.ok(start.pending);
    start.step(115, { x: 0, y: 0 });
    assert.ok(start.effects.some((e) => e.kind === 'arc'));
    const strike = await pageFor(start);
    assert.doesNotMatch(await strike.innerText('#clock'), /同步/);
    await shot(strike, 'strike');
    await strike.close();
    const b = new Battle();
    b.world.seed = 93;
    const y = bridgeY(-1, -1),
        x = riverX(93, -1, y);
    b.player = { x: x - 92, y };
    assert.ok(isWalkable(b.world, b.player));
    explore(b.world, b.player);
    b.job = '御剑使';
    b.level = 48;
    b.started = true;
    b.enemies = [];
    b.waves.phase = 'rest';
    b.waves.left = 12000;
    b.inventory = createGear(true, true);
    for (const [dx, dy, r] of [
        [-80, -120, 0.99999],
        [0, 145, 0.95],
        [113, 157, 0.73],
    ]) {
        spawnDrops(
            b.drops,
            b.inventory,
            48,
            true,
            b.player.x + dx,
            y + dy,
            0,
            () => r,
        );
    }
    const p = await pageFor(b);
    assert.match(await p.innerText('#clock'), /同步/);
    await p.clock.runFor(208);
    await shot(p, 'river');
    await p.keyboard.down('d');
    await p.clock.runFor(1200);
    await p.keyboard.up('d');
    await p.keyboard.press('Escape');
    const after = await state(p);
    assert.ok(
        after.player.x > x + 45,
        JSON.stringify({ x, y, after: after.player }),
    );
    assert.equal(after.level, 48);
    assert.deepEqual(errors, []);
    console.log('Edge 受击、属性同步提示、跨河通行与资源加载 OK');
} finally {
    await browser.close();
}
