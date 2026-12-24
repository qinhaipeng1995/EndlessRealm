import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startPartyServer } from '../server/party.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { createGear } from '../shared/equipment.ts';
import { legacyDrop as spawnDrops } from './fbFixtures.mjs';

const dir = await mkdtemp(join(tmpdir(), 'pickup-party-'));
const db = join(dir, 'check.sqlite');
const server = await startPartyServer({ db });
let browser;
try {
    const party = createParty(93);
    const a = addMember(party, 1, '剑士'),
        b = addMember(party, 2, '法师');
    a.level = b.level = 12;
    a.shield = b.shield = 40000;
    a.inventory = createGear(true, true);
    a.inventory.auto = { version: 2, wear: 0, salvage: 0 }; // 手动穿戴后验证他人外观
    a.waves.phase = 'rest';
    a.waves.left = 30000;
    a.enemies.length = 0;
    spawnDrops(
        a.drops,
        a.inventory,
        12,
        true,
        a.player.x + 120,
        a.player.y,
        0,
        () => 0.9999,
    );
    const store = new DatabaseSync(db);
    store
        .prepare('INSERT INTO rooms(scope,snapshot) VALUES (?,?)')
        .run('wx:271828', JSON.stringify(party));
    store.close();
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const errors = [];
    async function enter(seat) {
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
        });
        p.setDefaultTimeout(12000);
        p.on('pageerror', (e) => errors.push(e.message));
        await p.goto(server.url + '/?mode=legacy#party');
        await p.fill('#party-room', '271828');
        await p.locator('[data-seat="' + seat + '"]').tap();
        if (seat === 2) await p.locator('[data-job="法师"]').tap();
        await p.locator('#party-join').tap();
        await p.locator('.party-code').waitFor();
        return p;
    }
    const peer = await enter(2),
        hero = await enter(1);
    await hero.keyboard.down('d');
    await hero.locator('#pickup').waitFor();
    await hero.keyboard.up('d');
    assert.equal(await hero.locator('#pickup').getAttribute('data-piece'), '2');
    await hero.waitForTimeout(450);
    assert.equal(await hero.locator('#bag').getAttribute('data-new'), '1');
    assert.equal(await peer.locator('#bag').getAttribute('data-new'), '0');
    assert.ok(await peer.locator('#pickup').isHidden());
    await hero.locator('#pickup').tap();
    assert.equal(
        await hero.locator('[data-id="2"]').getAttribute('aria-pressed'),
        'true',
    );
    const equipped = peer.waitForResponse(
        async (r) =>
            r.url().endsWith('/party') &&
            r.ok() &&
            (await r.json()).peers?.some(
                (q) => q.seat === 1 && q.look.sets[7] === 2,
            ),
    );
    await hero.locator('[data-action="toggle"]').tap();
    await equipped;
    await hero
        .locator('[data-action="toggle"]')
        .filter({ hasText: '卸下' })
        .waitFor();
    await hero.locator('[data-cmd="back"]').tap();
    await hero.locator('#veil').waitFor({ state: 'hidden' });
    assert.ok(await hero.locator('#pickup').isHidden());
    assert.deepEqual(errors, []);
    console.log('双窗口拾取通知隔离、重复快照、指定装备穿戴与外观同步通过');
} finally {
    await browser?.close();
    await server.close();
    await rm(dir, { recursive: true, force: true });
}
