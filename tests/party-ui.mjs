import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startPartyServer } from '../server/party.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { createGear } from '../shared/equipment.ts';

const dir = await mkdtemp(join(tmpdir(), 'endless-party-'));
const db = join(dir, 'check.sqlite');
const s = await startPartyServer({ db });
let browser;
try {
    const store = new DatabaseSync(db);
    const party = createParty(93);
    const a = addMember(party, 1, '剑士'),
        b = addMember(party, 2, '法师');
    a.level = 4;
    a.points = 1;
    a.inventory = createGear(true, false);
    for (let slot = 1; slot < 8; slot++) {
        const id = a.inventory.next++;
        a.inventory.items.push({ ...a.inventory.items[0], id, slot, set: 1 });
        a.inventory.worn[slot] = id;
    }
    a.shield = 45000;
    b.hp = 0;
    b.downMs = 15000;
    store
        .prepare('INSERT INTO rooms(scope,snapshot) VALUES (?,?)')
        .run('wx:314159', JSON.stringify(party));
    store.close();
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const errors = [];
    const p = await Promise.all(
        [1, 2, 3, 4].map(async (seat) => {
            const page = await browser.newPage({
                viewport: { width: 390, height: 693 },
                hasTouch: true,
            });
            page.setDefaultTimeout(12000);
            page.on('pageerror', (e) => {
                errors.push(e.message);
                console.error(e.message);
            });
            page.on('response', (res) => {
                if (res.status() >= 400 && res.status() !== 409)
                    errors.push(res.status() + ' ' + res.url());
            });
            await page.goto(s.url + '/?mode=legacy#party');
            await page.fill('#party-room', '314159');
            await page.locator('[data-seat="' + seat + '"]').tap();
            if (seat % 2 === 0) await page.locator('[data-job="法师"]').tap();
            return page;
        }),
    );
    const [host, mage, c, d] = p;
    const shot = (page, n) => page.screenshot({ path: '.test-' + n + '.png' });
    await shot(mage, 'lobby');
    await Promise.all(
        p.map(async (page) => {
            await page.locator('#party-join').tap();
            await page.locator('.party-code').waitFor();
        }),
    );
    await host.locator('.party-member:not([hidden])').nth(2).waitFor();
    await host.bringToFront();
    const rescue = host.locator('#party-rescue');
    await rescue.waitFor();
    const box = await rescue.boundingBox();
    await host.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await host.mouse.down();
    await host.waitForTimeout(1200);
    await shot(host, 'rescue');
    await mage.locator('.party-wait').waitFor({ state: 'hidden' });
    await host.mouse.up();
    await host.waitForTimeout(300);
    await shot(host, 'squad');
    if (!(await host.locator('#slowRow').isVisible())) await host.locator('#later').tap();
    await host.locator('.card').first().tap();
    await host.locator('#veil').waitFor({ state: 'hidden' });
    await host.locator('#bag').tap();
    const updated = mage.waitForResponse(async (r) => {
        if (!r.url().endsWith('/party') || !r.ok()) return false;
        const peer = (await r.json()).peers?.find((q) => q.seat === 1);
        return peer?.look?.sets.join(',') === '0,1,1,1,1,1,1,1';
    });
    await host.getByText('穿戴', { exact: true }).tap();
    await updated;
    await mage.waitForTimeout(200);
    await shot(mage, 'peer_wear');
    await host.getByText('卸下', { exact: true }).waitFor();
    await host.getByRole('button', { name: '返回战斗' }).tap();
    await host.locator('#settings').tap();
    await host.getByText('离开好友世界').tap();
    await host.locator('#party-lobby').waitFor({ state: 'hidden' });
    await mage.bringToFront();
    await mage.waitForFunction(
        () =>
            document.querySelectorAll('.party-member:not([hidden])').length ===
            2,
    );
    const timer = await mage.locator('#clock').innerText();
    await mage.waitForTimeout(1400);
    assert.notEqual(await mage.locator('#clock').innerText(), timer);
    await mage.keyboard.down('d');
    await mage.waitForTimeout(450);
    await mage.keyboard.up('d');
    await mage.locator('#settings').tap();
    const opened = mage.context().waitForEvent('page', { timeout: 6500 });
    await mage.getByText(/新开组队窗口/).tap();
    const friend = await opened;
    await friend.locator('#party-room').waitFor();
    assert.equal(await friend.locator('#party-room').inputValue(), '314159');
    assert.equal(
        await friend.locator('[data-seat="1"]').getAttribute('aria-pressed'),
        'true',
    );
    await friend.close();
    await mage.bringToFront();
    await mage.getByText('继续冒险').tap();
    await mage.context().setOffline(true);
    await mage.locator('.party-connection').waitFor();
    await mage.context().setOffline(false);
    await mage.locator('.party-connection').waitFor({ state: 'hidden' });
    await host.goto(s.url + '/?mode=legacy#party');
    if (!(await host.locator('#party-room').isVisible())) await host.reload();
    await host.fill('#party-room', '314159');
    await host.locator('#party-join').tap();
    await host.locator('.party-code').waitFor();
    await host.locator('#bag').tap();
    await host.getByText('卸下', { exact: true }).waitFor();
    const local = await host.evaluate(() =>
        JSON.parse(localStorage.getItem('endless-realm.preview.1')),
    );
    assert.ok(!local?.started);
    await c.close();
    await d.close();
    assert.deepEqual(errors, []);
    console.log('Edge 四窗口组队、长按救援、技能、穿戴、创建者离开与重入 OK');
} finally {
    await browser?.close();
    await s.close();
    await rm(dir, { recursive: true, force: true });
}
