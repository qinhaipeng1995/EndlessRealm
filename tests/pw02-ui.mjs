import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { openRoom, players, checkGear } from './pw02-room.mjs';

const room = await openRoom();
const team = players('wx');
const errors = [];
let browser;
const isParty = r => r.url().endsWith('/party');
async function enter(p) {
    const page = await browser.newPage({ viewport: { width: 390, height: 693 }, hasTouch: true });
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(room.url + '/#party');
    await page.fill('#party-account', p.account);
    await page.fill('#party-room', p.room);
    await page.locator('[data-seat="' + p.seat + '"]').tap();
    if (p.job === '法师') await page.locator('[data-job="法师"]').tap();
    await page.locator('#party-join').tap();
    await page.locator('.party-code').waitFor();
    return page;
}

try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const [host, ...peers] = await Promise.all(team.map(enter));
    await host.bringToFront();
    await host.locator('.party-member:not([hidden])').nth(2).waitFor();
    const ids = checkGear(room.inventory(team[0]), 0);
    const model = host.locator('.wear-toggle canvas');
    const requests = [];
    let mode = '', offlineUntil = 0;
    const gate = Promise.withResolvers();
    const committed = Promise.withResolvers();
    await host.route('**/party', async route => {
        const data = route.request().postDataJSON();
        if (Date.now() < offlineUntil) return route.abort('failed');
        if (data.op !== 'act') return route.continue();
        requests.push(data.requestId);
        const reply = await route.fetch();
        if (mode === '重开') {
            committed.resolve();
            await gate.promise;
        } else if (mode === '掉包') {
            mode = '';
            return route.abort('failed');
        } else if (mode === '断网') {
            mode = '';
            offlineUntil = Date.now() + 5100;
            return route.abort('failed');
        }
        await route.fulfill({ response: reply });
    });
    const toggle = async (id, label) => {
        const item = host.locator('.gear-item[data-id="' + id + '"]');
        if (await item.getAttribute('aria-pressed') !== 'true') await item.tap();
        const button = host.getByText(label, { exact: true });
        await button.scrollIntoViewIfNeeded();
        await sleep(480);
        await button.tap();
    };
    const synced = set => Promise.all(peers.map(page => page.waitForResponse(async r => {
        if (!isParty(r) || !r.ok()) return false;
        const peer = (await r.json()).peers?.find(p => p.seat === 1);
        return peer?.look?.sets[0] === set;
    })));
    const snapshot = async op => (await host.waitForResponse(r =>
        isParty(r) && r.ok() && r.request().postDataJSON().op === op)).json();
    const verify = async (s, id, count) => {
        assert.equal(s.error, '');
        checkGear(s.battle.inventory, id, ids);
        checkGear(room.inventory(team[0]), id, ids);
        assert.equal(room.orders(team[0]).length, count);
        await model.waitFor();
        assert.equal(Number((await model.getAttribute('data-outfit')).split(',')[0]), id - 1,
            '背包显示和服务端穿戴不一致');
    };

    await host.locator('#bag').tap();
    mode = '重开';
    const first = synced(0);
    await toggle(1, '穿戴');
    await Promise.race([committed.promise, sleep(3500).then(() => assert.fail('未发出穿戴'))]);
    // 在回执抵达前完成两次导航，避免渲染帧率干扰网络时序。
    await host.evaluate(() => {
        document.querySelector('.gear-box [data-cmd="back"]').click();
        document.querySelector('#bag').click();
    });
    assert.equal((await model.getAttribute('data-outfit')).split(',')[0], '-1');
    await sleep(450);
    const ack = snapshot('act');
    gate.resolve();
    const s = await ack;
    await first;
    await snapshot('move');
    await verify(s, 1, 1);
    console.log('延迟回执期间关闭再开，本人背包与三名队友一致');

    mode = '掉包';
    const swap = synced(1);
    const confirm = snapshot('act');
    await toggle(2, '替换');
    await swap;
    await verify(await confirm, 2, 2);
    assert.equal(requests.length, 3);
    assert.equal(requests[1], requests[2]);
    console.log('替换已落库、回执丢失，同号重试仅结算一次');

    mode = '断网';
    const removed = synced(-1);
    await toggle(2, '卸下');
    await removed;
    const reconnect = host.getByText('重新连接', { exact: true });
    await reconnect.waitFor();
    const back = snapshot('join');
    await reconnect.tap();
    const joined = await back;
    assert.equal(joined.peers.length, 3);
    await host.locator('#bag').tap();
    await verify(joined, 0, 3);
    assert.deepEqual(errors, []);
    console.log('卸下成功后断网 5.1 秒，原账号手动重连，四人同房、装备完整');
} finally {
    await browser?.close();
    await room.close();
}
