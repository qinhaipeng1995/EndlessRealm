import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startPartyServer } from '../server/party.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { createGear, awardGear } from '../shared/equipment.ts';
import { splitTraveler } from '../server/traveler.mjs';
const dir = await mkdtemp(join(tmpdir(), 'realm-preview-'));
const db = join(dir, 'check.sqlite');
const server = await startPartyServer({ db });
let browser;
try {
    const store = new DatabaseSync(db);
    try {
        const b = addMember(createParty(777), 1, '剑士');
        b.level = 6;
        b.shield = 60000;
        b.inventory = createGear(true, true);
        for (const r of [0.95, 0.56, 0.78, 0.22])
            awardGear(b.inventory, 6, true, () => r);
        store
            .prepare('INSERT INTO travelers VALUES(?,?,?)')
            .run(
                'wx:123456:剑士',
                'wx:654321',
                JSON.stringify(splitTraveler(b).hero),
            );
    } finally {
        store.close();
    }
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const p = await browser.newPage({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
    });
    const errors = [];
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    const tap = (s) => p.locator(s).tap();
    const shot = (n) => p.screenshot({ path: '.test-' + n + '.png' });
    const waitRoom = (room) =>
        p
            .locator('html[data-room="' + room + '"] .party-code')
            .filter({ hasText: room })
            .waitFor();
    const menu = async (label) => {
        await tap('#settings');
        await p.getByText(label, { exact: true }).tap();
    };
    await p.goto(server.url + '/#party');
    await p.fill('#party-account', '123456');
    await p.fill('#party-room', '654321');
    await tap('[data-seat="1"]');
    await shot('account');
    await tap('#party-join');
    await waitRoom('654321');
    await menu('共享仓库');
    await tap('[data-vault-ready="true"] >> nth=0');
    await shot('vault');
    await tap('#vault-confirm');
    await p.getByText('已存入共享仓库', { exact: false }).waitFor();
    await tap('#vault-close');
    await p.getByText('切换世界', { exact: true }).tap();
    await p.fill('#destination', '654321');
    await tap('#travel');
    assert.match(await p.innerText('#travel-error'), /不同/);
    await p.fill('#destination', '234567');
    await tap('[data-target="2"]');
    await tap('#travel');
    await waitRoom('234567');
    await menu('切换世界');
    await tap('[data-room="654321"]');
    await shot('worlds');
    await tap('#travel');
    await waitRoom('654321');
    await menu('返回账号大厅');
    await p.locator('#party-join').waitFor();
    assert.equal(await p.inputValue('#party-account'), '123456');
    await tap('[data-job="法师"]');
    await tap('#party-join');
    await waitRoom('654321');
    await menu('共享仓库');
    await tap('[data-vault-tab="withdraw"]');
    await tap('[data-vault-ready="true"]');
    await tap('#vault-confirm');
    await p.getByText('已取回背包', { exact: false }).waitFor();
    assert.deepEqual(errors, []);
    console.log('账号大厅、跨世界往返与跨职业仓库通过');
} finally {
    await browser?.close();
    await server.close();
    await rm(dir, { recursive: true, force: true });
}
