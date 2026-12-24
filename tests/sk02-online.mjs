import { chromium } from 'playwright-core';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { example, full } from './sk02-scenes.mjs';
import { startPartyServer } from '../server/party.mjs';
import { splitTraveler } from '../server/traveler.mjs';

import { switching } from './sk03-scenes.mjs';
const tracking = process.argv.includes('--tracking');
const out = tracking ? 'build/sk03/shots/' : 'build/sk02/shots/';
mkdirSync(out, { recursive: true });
const room = '314159',
    account = '771111';
const db = mkdtempSync(tracking ? 'build/sk03/world-' : 'build/sk02/world-') + '/world.sqlite';
const initial = await startPartyServer({ db });
await initial.close();
const sql = new DatabaseSync(db);
const { hero } = splitTraveler(tracking ? switching() : example());
sql.prepare('INSERT INTO travelers VALUES(?,?,?)').run(
    'wx:' + account + ':剑士',
    'wx:' + room,
    JSON.stringify(hero),
);
const all = full();
sql.prepare('INSERT INTO travelers VALUES(?,?,?)').run(
    'wx:771112:剑士',
    'wx:' + room,
    JSON.stringify(splitTraveler(all).hero),
);
sql.close();
const server = await startPartyServer({ db });
let browser;
try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
        deviceScaleFactor: 1.5,
    });
    const tap = (x, y) => page.mouse.click(x, y);
    const frame = () =>
        page.evaluate(
            () =>
                new Promise((resolve) =>
                    requestAnimationFrame(() =>
                        requestAnimationFrame(() => resolve()),
                    ),
                ),
        );
    const has = (s) =>
        page.waitForFunction((s) => window.words.includes(s), s, {
            timeout: 8000,
        });
    await page.addInitScript(() => {
        window.words = [];
        const draw = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (s, ...a) {
            window.words.push(String(s));
            if (window.words.length > 4000) window.words.splice(0, 1000);
            return draw.call(this, s, ...a);
        };
    });
    const response = (op) =>
        page
            .waitForResponse(
                (r) =>
                    r.url() === server.url + '/party' &&
                    r.request().postDataJSON().op === op,
                { timeout: 9000 },
            )
            .then((r) => r.json());
    const digits = async (y, value) => {
        await tap(195, y);
        await tap(87, 509);
        for (const digit of value) {
            const key = digit === '0' ? 10 : Number(digit) - 1;
            await tap(87 + 108 * (key % 3), 350 + 53 * Math.floor(key / 3));
        }
    };
    // 在本机第一份选卡请求中模拟上一个序号，由原服务器执行真实拒绝。
    let requests = 0;
    await page.route('**/party', async (route) => {
        const body = route.request().postDataJSON();
        if (body.action?.type === 'learn' && ++requests === 1) {
            body.action.spent--;
            return route.continue({ postData: JSON.stringify(body) });
        }
        return route.continue();
    });
    await page.goto(server.url + '/build/mini/mini-wx.html?player=1');
    await has('开启冒险  ·  剑士');
    await tap(195, 583);
    await frame();
    await page.mouse.move(58, 520);
    await page.mouse.down();
    await page.mouse.move(120, 520);
    await frame();
    await page.mouse.up();
    await tap(357, 33);
    await frame();
    await tap(195, 550);
    await frame();
    await digits(134, account);
    await digits(198, room);
    await tap(69, 282);
    const [joined] = await Promise.all([response('join'), tap(195, 591)]);
    assert.equal(joined.battle.points, 1);
    await has(tracking?'飞剑轮 2':'合并 · 焚月剑轮');
    const flag = () => page.evaluate(() => {
        const key=Object.keys(localStorage).find(k=>k.endsWith('.goal.wx.771111.s'));
        return key?JSON.parse(localStorage[key]):null;
    });
    if (tracking) assert.equal(await flag(),null);
    const [stale] = await Promise.all([response('act'), tap(195, 641)]);
    assert.equal(stale.error, '技能选项已更新');
    assert.equal(stale.battle.points, 1);
    assert.equal(stale.battle.extras[0], 1);
    await has('本次未扣点，请重新选择');
    if (tracking) assert.equal(await flag(),null);
    await page.screenshot({ path: out + 'wx_stale.png' });
    await page.waitForTimeout(350);
    await tap(334, 543);
    await frame();
    const [accepted] = await Promise.all([response('act'), tap(195, 641)]);
    assert.equal(accepted.error, '');
    assert.equal(accepted.battle.points, 0);
    assert.equal(accepted.battle.extras[0], 2);
    assert.equal(requests, 2);
    if (tracking) {
        await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.goal.wx.771111.s')));
        assert.deepEqual(await flag(),[-1,5]);
        assert.equal(accepted.battle.formation,2);
        await tap(357,33);
        await frame();
        await tap(125,481);
        await has('预览替换 · 焚月剑轮');
        assert.deepEqual(await flag(),[-1,0]);
        await tap(97,643);
        await has('取消追踪');
        assert.deepEqual(await flag(),[0,0]);
        console.log('拒绝无提示，重试后两组未读，打开清除，联机账号单独保存追踪');
    }else await has('焚月剑轮 · 一阶');
    await page.screenshot({ path: out + 'wx_retry.png' });
    const request = async (op, fields = {}) => {
        const response = await fetch(server.url + '/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                eliteVersion: 2, platform: 'wx',
                room,
                account: '771112',
                seat: 2,
                job: '剑士',
                op,
                ...fields,
            }),
        });
        return response.json();
    };
    const second = await request('join');
    assert.ok(second.ticket);
    const action = {
        type: 'pair',
        recipe: 2,
        version: second.battle.pairVersion,
        spent: 21,
    };
    const body = { ticket: second.ticket, requestId: 'switch', action };
    const first = await request('act', body);
    assert.equal(first.error, '');
    assert.equal(first.battle.formation, 1);
    const dup = await request('act', body);
    assert.equal(dup.error, '');
    assert.equal(dup.battle.pairVersion, action.version + 1);
    const expired = await request('act', {
        ...body,
        requestId: 'outdated',
        action: { ...action, recipe: 3 },
    });
    assert.match(expired.error, /搭配已更新/);
    assert.equal(expired.battle.formation, 1);
    const again = await request('join');
    assert.equal(again.battle.formation, 1);
    assert.equal(again.battle.pairVersion, action.version + 1);
    assert.equal(again.battle.points, 0);
    console.log('本机第二账号 · 搭配确认、重发去重、过期拒绝、重连恢复通过');
    console.log(
        '微信本机房间 · 过期选项拒绝、重新打开选卡、确认后扣 1 点并升阶通过',
    );
} catch (e) {
    const p = browser?.contexts()[0]?.pages()[0];
    if (p) console.log(await p.evaluate(() => window.words.slice(-42)));
    throw e;
} finally {
    await browser?.close();
    await server.close();
}
