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
const slowFitting = process.argv.includes('--slow-fitting');
const flatFitting = process.argv.includes('--flat-fitting');
const fittingGate = Promise.withResolvers();
let browser;
try {
    const store = new DatabaseSync(db);
    const party = createParty(93);
    const a = addMember(party, 1, '剑士'),
        b = addMember(party, 2, '法师');
    a.level = 4;
    a.points = 1;
    a.inventory = createGear(true, false);
    // 手动穿戴回归，避免战斗掉落在断言前自动补位。
    a.inventory.auto = { version: 1, wear: 0, salvage: 0 };
    for (let slot = 1; slot < 8; slot++) {
        const id = a.inventory.next++;
        a.inventory.items.push({ ...a.inventory.items[0], id, slot, set: 1 });
        a.inventory.worn[slot] = id;
    }
    if (slowFitting) {
        // 多件待选，背包默认打开总览，不能依赖单件自动展开。
        a.inventory.items.push({ ...a.inventory.items[1], id: a.inventory.next++ });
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
            page.setDefaultTimeout(process.argv.includes('--speed') ? 45000 : 12000);
            page.on('pageerror', (e) => {
                errors.push(e.message);
                console.error(e.message);
            });
            page.on('response', (res) => {
                if (res.status() >= 400)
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
    const swordId = a.inventory.items[0].id;
    async function selectSword() {
        const sword = host.locator('.gear-item[data-id="' + swordId + '"]');
        await sword.waitFor();
        if ((await sword.getAttribute('aria-pressed')) !== 'true') await sword.tap();
        assert.equal(await sword.getAttribute('aria-pressed'), 'true');
    }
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
    if (process.argv.includes('--speed')) {
        await host.locator('#speed[data-rate="lock"]').click();
        await host.locator('#speedTip').filter({hasText:'好友房统一使用 1×'}).waitFor();
        assert.equal(await host.locator('#speedPicker').isVisible(),false);
        await host.screenshot({path:'build/sp01/shots/web_party.png'});
        console.log('SP01 网页四人房锁定 1×，点击仅提示');
    }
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
    // 选卡条在 6 秒后收回，在同一帧展开并点选。
    await host.evaluate(() => {
        if (document.querySelector('#slowRow').hidden) document.querySelector('#later').click();
        document.querySelector('#slowRow .card').click();
    });
    await host.locator('#later').waitFor({state:'hidden'});
    await host.locator('#veil').waitFor({ state: 'hidden' });
    let fittingStart = 0;
    if (slowFitting || flatFitting) {
        await host.context().route((u) => u.search === '?fitting', async (route) => {
            fittingStart = Date.now();
            if (flatFitting) return route.abort();
            await fittingGate.promise;
            await route.continue();
        }, { times: 1 });
    }
    await host.locator('#bag').tap();
    // 新掉落会自动聚焦。穿戴和重入都明确检查同一件武器。
    await selectSword();
    // 窄屏的穿戴按钮在详情页下方，先滚到操作区，再计时验证队友同步。
    const equip = host.getByText('穿戴', { exact: true });
    await equip.waitFor({ state: 'visible' });
    await equip.scrollIntoViewIfNeeded();
    const observed = [];
    const updated = [mage, c, d].map((page, i) => page.waitForResponse(async (r) => {
        if (!r.url().endsWith('/party') || !r.ok()) return false;
        const peer = (await r.json()).peers?.find((q) => q.seat === 1);
        observed[i] = peer?.look?.sets;
        return peer?.look?.sets.join(',') === '0,1,1,1,1,1,1,1';
    }));
    const receipt = host.waitForResponse((r) => {
        if (!r.url().endsWith('/party')) return false;
        const action = r.request().postDataJSON()?.action;
        return action?.type === 'gear' && action.verb === 'toggle' && action.id === swordId;
    });
    try {
        const [response] = await Promise.all([receipt, equip.tap(), ...updated]);
        assert.equal(response.status(), 200);
        const result = await response.json();
        assert.equal(result.error, '');
        assert.equal(result.battle.inventory.worn[0], swordId);
        console.log('穿戴回执和三名队友的八槽外观一致');
    } catch (error) {
        console.log('队友最后收到的八槽', observed);
        await shot(host, 'equip_timeout');
        throw error;
    }
    await mage.waitForTimeout(200);
    await shot(mage, 'peer_wear');
    await host.getByText('卸下', { exact: true }).waitFor();
    const portrait = host.locator('.wear-toggle canvas');
    if (slowFitting) {
        assert.ok(fittingStart, '试衣线程应已启动');
        await host.waitForTimeout(Math.max(0, 5100 - (Date.now() - fittingStart)));
        assert.equal(await portrait.getAttribute('data-view'), 'flat');
        const live = await host.waitForResponse((r) => r.url().endsWith('/party') && r.ok());
        assert.equal((await live.json()).peers.length, 3);
        console.log('试衣等待', Date.now() - fittingStart, 'ms，穿戴已同步，四席在线');
        fittingGate.resolve();
        await host.locator('.wear-toggle canvas[data-view="model"]').waitFor();
        assert.equal(await portrait.getAttribute('data-outfit'), '0,1,1,1,1,1,1,1');
        assert.ok(await portrait.evaluate((el) =>
            el.getContext('2d').getImageData(0, 0, el.width, el.height).data
                .some((n, i) => i % 4 === 3 && n > 200)));
        await shot(host, 'party_model');
        await host.locator('.wear-mode').tap();
        assert.equal(await portrait.getAttribute('data-view'), 'flat');
        await host.locator('.wear-mode').tap();
        await host.locator('.wear-toggle canvas[data-view="model"]').waitFor();
        console.log('慢首帧后显示穿戴模型，图集切换与立体恢复通过');
    }
    if (flatFitting) {
        assert.ok(fittingStart);
        await host.locator('.wear-mode:disabled').waitFor();
        assert.equal(await portrait.getAttribute('data-view'), 'flat');
        console.log('试衣线程加载失败，图集穿戴正常');
    }
    await host.getByRole('button', { name: '返回战斗' }).tap();
    await host.locator('#settings').tap();
    // 战斗时大厅本来就不可见。等退出触发的单机页面加载完成再切到队友窗口。
    await Promise.all([
        host.waitForEvent('load'),
        host.getByText('离开好友世界').tap(),
    ]);
    await host.locator('#party-lobby').waitFor({ state: 'hidden' });
    await mage.bringToFront();
    await mage.waitForFunction(
        () =>
            document.querySelectorAll('.party-member:not([hidden])').length ===
            2,
    );
    // 后台窗口重新激活后等待第一份有效计时，再验证后续快照继续推进。
    await mage.waitForFunction(() => document.querySelector('#clock').textContent.includes('秒'));
    const timer = await mage.locator('#clock').innerText();
    const firstReply = await mage.waitForResponse(
        (r) => r.url().endsWith('/party') && r.ok(),
    );
    const { tick: firstTick } = await firstReply.json();
    const [snapshot] = await Promise.all([
        mage.waitForResponse(async (r) => {
            if (!r.url().endsWith('/party') || !r.ok()) return false;
            const body = await r.json();
            return body.tick > firstTick && body.peers.length === 2;
        }),
        mage.waitForFunction((prior) => {
            const current = document.querySelector('#clock').textContent;
            return current.includes('秒') && current !== prior;
        }, timer),
    ]);
    console.log('房主退出后服务端帧', firstTick, '→', (await snapshot.json()).tick,
        '队友计时', timer, '→', await mage.locator('#clock').innerText());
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
    await selectSword();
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
    fittingGate.resolve();
    await browser?.close();
    await s.close();
    await rm(dir, { recursive: true, force: true });
}
