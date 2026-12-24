import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startPartyServer } from '../server/party.mjs';
import { createParty, addMember } from '../shared/party.ts';
import { garden } from './eq02-scenes.mjs';
import { gearPreview } from '../shared/partyActions.ts';
import { mkdir } from 'node:fs/promises';

const dir = await mkdtemp(join(tmpdir(), 'pickup-party-'));
const db = join(dir, 'check.sqlite');
const server = await startPartyServer({ db });
let browser;
try {
    const party = createParty(93);
    const a = addMember(party, 1, '剑士'),
        b = addMember(party, 2, '法师');
    a.level = b.level = 23;
    a.job = '御剑使';
    a.shield = b.shield = 40000;
    a.inventory = garden('bag').inventory;
    a.points = 1;
    await mkdir('build/eq02/shots',{recursive:true});
    a.waves.phase = 'rest';
    a.waves.left = 30000;
    a.enemies.length = 0;
    const store = new DatabaseSync(db);
    store
        .prepare('INSERT INTO rooms(scope,snapshot) VALUES (?,?)')
        .run('wx:271828', JSON.stringify(party));
    store.close();
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const errors = [];
    async function enter(seat) {
        const p = await browser.newPage({
            viewport: { width: 390, height: 844 },
            hasTouch: true,
        });
        p.setDefaultTimeout(25000);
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
    const read = async page => page.waitForResponse(r=>r.url().endsWith('/party')&&r.ok()&&
        r.request().postDataJSON()?.op==='move'&& !r.request().postDataJSON().compact);
    const post = async body => {
        const response = await fetch(server.url+'/party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        const json = await response.json();
        assert.equal(response.status,200,json.error);
        return json;
    };
    await hero.locator('#bag').tap();
    await hero.locator('.swap-tag').first().tap();
    const go = hero.getByRole('button',{name:'一键换回'});
    await go.waitFor();
    const full = await read(hero);
    const state = (await full.json()).battle.inventory;
    const request = full.request().postDataJSON();
    assert.equal(state.worn[6],20);
    // 使用同一会话的合法操作变更对比中的物品，核对设备收到新快照后禁用旧按钮。
    const toggle = (s,id) => post({...request,op:'act',requestId:id,
        action:{type:'gear',id:20,verb:'lock',preview:gearPreview(s,20)}});
    const locked=await toggle(state,'eq02-lock-00001');
    assert.ok(locked.battle.inventory.items.find(p=>p.id===20).locked);
    await go.waitFor({state:'hidden'});
    await hero.getByRole('button',{name:'返回背包'}).waitFor();
    await hero.screenshot({path:'build/eq02/shots/web_stale.png'});
    const unlocked=await toggle(locked.battle.inventory,'eq02-unlock-00002');
    assert.ok(!unlocked.battle.inventory.items.find(p=>p.id===20).locked);
    await read(hero);
    await hero.getByRole('button',{name:'返回背包'}).tap();
    await hero.locator('.swap-tag').first().tap();
    const ack=hero.waitForResponse(r=>r.url().endsWith('/party')&&r.ok()&&
        r.request().postDataJSON()?.action?.type==='swapBack');
    await go.tap();
    const res=await ack,json=await res.json(),command=res.request().postDataJSON();
    assert.equal(json.battle.inventory.worn[6],19);
    assert.equal(json.battle.inventory.swaps,undefined);
    assert.equal(json.battle.points,1);
    const replay=await post(command);
    assert.equal(replay.battle.inventory.worn[6],19);
    assert.equal(replay.battle.inventory.revision,json.battle.inventory.revision);
    assert.equal(replay.battle.inventory.items.length,20);
    const other=await (await read(peer)).json();
    const ally = other.peers.find(p=>p.seat===1);
    assert.equal(other.battle.inventory.swaps,undefined);
    assert.equal(ally.inventory,undefined);
    assert.equal(ally.look.sets[6],1);
    assert.deepEqual(errors, []);
    console.log('联机过期、留点换回、外观、重复回执与双人隔离通过');
} finally {
    await browser?.close();
    await server.close();
    await rm(dir, { recursive: true, force: true });
}
