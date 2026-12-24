import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startPartyServer } from '../server/party.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { createGear } from '../shared/equipment.ts';
import { spawnDrops } from '../shared/drops.ts';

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
    const appearance = peer.waitForResponse(
        async r => r.url().endsWith('/party') && r.ok() &&
            (await r.json()).peers?.some(q=>q.seat===1 && q.look.sets[7]===2),
    );
    await hero.keyboard.down('d');
    await hero.locator('#pickup').waitFor();
    await hero.keyboard.up('d');
    assert.equal(await hero.locator('#pickup').getAttribute('data-piece'), '2');
    await hero.waitForTimeout(450);
    await appearance;
    assert.match(await hero.locator('#pickup').innerText(), /已穿上/);
    assert.equal(await hero.locator('#bag').getAttribute('data-new'), '0');
    assert.ok(await peer.locator('#pickup').isHidden());
    await hero.locator('#pickup').tap();
    await hero.locator('[data-action=toggle]').filter({hasText:'卸下'}).waitFor();
    await hero.locator('.auto-open').tap();
    const split=hero.locator('[data-auto=salvage]');
    await split.tap();
    const ack=hero.waitForResponse(async r=>r.url().endsWith('/party') && r.ok() &&
        r.request().postDataJSON()?.action?.type==='autoGear');
    await hero.locator('[data-auto=confirm]').tap();
    const res=await ack, json=await res.json();
    const command=res.request().postDataJSON();
    assert.equal(json.battle.inventory.auto.salvage,2);
    await hero.locator('[data-auto=salvage][aria-checked=true]').waitFor();
    const replay=await fetch(server.url+'/party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)});
    assert.equal(replay.status,200);
    assert.deepEqual((await replay.json()).battle.inventory.auto,json.battle.inventory.auto);
    const ally=await peer.waitForResponse(r=>r.url().endsWith('/party')&&r.ok());
    const other=await ally.json();
    assert.equal(other.battle.inventory.auto,undefined);
    assert.equal(other.peers.find(p=>p.seat===1).inventory,undefined);
    await hero.locator('[data-auto=wear]').tap();
    await hero.locator('[data-auto=wear][aria-checked=false]').waitFor();
    assert.equal(await split.getAttribute('aria-checked'),'true');
    assert.deepEqual(errors, []);
    console.log('自动穿戴、他人外观、分解确认、重复回执和设置隔离通过');
} finally {
    await browser?.close();
    await server.close();
    await rm(dir, { recursive: true, force: true });
}
