import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { startPartyServer } from '../server/party.mjs';
import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
const server = await startPartyServer();
try {
    for (const mage of [false, true]) {
        const p = await browser.newPage({
            viewport: mage
                ? { width: 320, height: 568 }
                : { width: 390, height: 693 },
            hasTouch: true,
        });
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('requestfailed', (r) => errors.push(r.url()));
        p.setDefaultTimeout(15000);
        const b = new Battle(mage ? '法师' : '剑士');
        b.world.seed = 93;
        b.level = 28;
        b.started = true;
        b.waves.phase = 'rest';
        b.waves.left = 30000;
        b.enemies = [];
        b.job = mage ? '元素术士' : '御剑使';
        const s = (b.inventory = createGear(true, false));
        const set = mage ? 2 : 1;
        for (let slot = 0; slot < 8; slot++) {
            const id = s.next++;
            s.items.push({
                ...s.items[0],
                slot,
                id,
                set,
                quality: 4,
                level: 18,
                plus: slot ? 2 : 12,
            });
            s.worn[slot] = id;
        }
        const key = 'endless-realm.preview.1' + (mage ? '.mage' : '');
        await p.addInitScript(
            ({ key, state }) => {
                if (localStorage.getItem(key) === null)
                    localStorage.setItem(key, state);
            },
            { key, state: JSON.stringify(b) },
        );
        await p.goto(server.url + '/' + (mage ? '?class=mage' : ''));
        const shot = (name) => p.screenshot({ path: '.test-' + name + '.png' });
        const tap = (selector) => p.locator(selector).tap();
        const read = () =>
            p.evaluate(
                (k) => JSON.parse(localStorage.getItem(k)).inventory,
                key,
            );
        await p.getByText('继续冒险').tap();
        await tap('#bag');
        await tap('[data-id="1"]');
        const art = p.locator('.wear-toggle canvas');
        const actual = Array(8).fill(set);
        const outfit = () => art.getAttribute('data-outfit');
        assert.equal(await outfit(), actual.join(','));
        const before = await read();
        await p.waitForTimeout(250);
        await shot(mage ? 'wear_mage' : 'wear_sword');
        const box = await art.boundingBox();
        assert.ok(box.width >= 130 && box.height >= 130);
        const snapshot = () => art.evaluate((c) => c.toDataURL());
        assert.equal(await art.getAttribute('data-view'), 'model');
        const moving = await snapshot();
        await p.waitForTimeout(300);
        assert.notEqual(
            (await snapshot()) === moving,
            true,
            '立体角色应有待机动作',
        );
        await p.emulateMedia({ reducedMotion: 'reduce' });
        await p.waitForTimeout(160);
        const front = await snapshot();
        const x = box.x + box.width / 2,
            y = box.y + box.height / 2;
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(x + 50, y, { steps: 4 });
        await p.mouse.up();
        assert.ok((await snapshot()) !== front);
        assert.equal(await outfit(), actual.join(','));
        await shot(mage ? 'rotate_mage' : 'rotate_sword');
        const pixels = await snapshot();
        await tap('.wear-toggle');
        actual[0] = 0;
        assert.equal(await outfit(), actual.join(','));
        assert.ok((await snapshot()) !== pixels, '试穿应改变角色');
        assert.deepEqual(await read(), before);
        await tap('.wear-toggle');
        assert.ok((await snapshot()) === pixels, '取消试穿应还原角色');
        await tap('.wear-mode');
        assert.equal(await art.getAttribute('data-view'), 'flat');
        await tap('.wear-mode');
        assert.equal(await art.getAttribute('data-view'), 'model');
        await p.emulateMedia({ reducedMotion: 'no-preference' });
        await tap('[data-cmd="sets"]');
        await shot(mage ? 'wear_compare_mage' : 'wear_compare');
        await tap('[data-cmd="cancel"]');
        await tap('[data-action="toggle"]');
        assert.ok(await p.locator('.gear-box').isVisible());
        await tap('[data-cmd="back"]');
        await p.locator('#veil').waitFor({ state: 'hidden' });
        const closed = await snapshot();
        await p.waitForTimeout(250);
        assert.ok((await snapshot()) === closed, '关包后停止绘制');
        assert.equal((await read()).worn[0], 1);
        await p.addInitScript(() => {
            const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (type, ...args) {
                const ctx = get.call(this, type, ...args);
                if (type === 'webgl2' && !this.isConnected)
                    window.studioContext = ctx;
                return ctx;
            };
        });
        await p.reload();
        await p.getByText('继续冒险').tap();
        await tap('#bag');
        assert.equal(await outfit(), actual.join(','));
        await tap('[data-id="2"]');
        await p.evaluate(() =>
            window.studioContext.getExtension('WEBGL_lose_context').loseContext(),
        );
        await p.waitForSelector('.wear-toggle canvas[data-view="flat"]');
        assert.equal(await outfit(), actual.join(','));
        await tap('[data-action="toggle"]');
        assert.ok(await p.locator('.gear-box').isVisible());
        await tap('[data-cmd="back"]');
        await p.locator('#veil').waitFor({ state: 'hidden' });
        await p.keyboard.down('d');
        await p.waitForTimeout(310);
        await p.keyboard.up('d');
        await p.waitForTimeout(160);
        await shot(mage ? 'dressed_mage' : 'dressed');
        {
            await tap('#settings');
            await p.getByText(/角色外观/).tap();
            await p.getByText('继续冒险').tap();
            await p.waitForSelector('html[data-renderer="webgl2"]');
            await p.waitForTimeout(450);
            await shot(mage ? 'dressed_mage_model' : 'dressed_model');
            if (mage) {
                await p.evaluate(() => {
                    const stage = [...document.querySelectorAll('canvas')].find(
                        (c) => c.getContext('webgl2'),
                    );
                    stage
                        .getContext('webgl2')
                        .getExtension('WEBGL_lose_context')
                        .loseContext();
                });
                await p.waitForSelector('html[data-renderer="sprite"]');
                await p.waitForTimeout(250);
                await shot('mage_fallback');
                assert.equal((await read()).worn[0], 2);
            }
        }
        await p.close();
    }
    assert.deepEqual(errors, []);
    console.log(
        'Edge 剑士和法师试穿、还原、切换、持久化、动作及 双职业 3D 与上下文丢失回退检查通过',
    );
} finally {
    await browser.close();
    await server.close();
}
