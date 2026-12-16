import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const base of ['剑士', '法师']) {
        for (const [i, job] of new Battle(base).branches.entries()) {
            const b = new Battle(base);
            b.level = 30;
            b.started = true;
            b.promote(job);
            b.energy = RULES.chargeMax;
            const p = await browser.newPage({ viewport: { width: 390, height: 693 } });
            const errors = [];
            p.on('pageerror', (e) => errors.push(e.message));
            p.setDefaultTimeout(8000);
            const key = 'endless-realm.preview.' + RULES.version + (b.isMage ? '.mage' : '');
            await p.addInitScript(([k, value]) => localStorage.setItem(k, value),
                [key, JSON.stringify(b)]);
            await p.goto(pathToFileURL('index.html').href + (b.isMage ? '?class=mage' : ''));
            await p.getByText(/角色外观/).click();
            await p.getByText('继续冒险').click();
            assert.equal(await p.locator('html').getAttribute('data-renderer'), 'webgl2');
            await p.locator('#awaken').click();
            await p.keyboard.down('a');
            await p.waitForTimeout(430);
            await p.screenshot({ path: '.test-career-' + (b.isMage ? 'mage' : 'sword') + i + '.png' });
            await p.keyboard.up('a');
            await p.locator('#settings').click();
            const state = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
            assert.equal(state.job, job);
            assert.ok(state.awakened > 0);
            assert.ok(state.player.x < b.player.x);
            assert.deepEqual(errors, []);
            await p.close();
            console.log(job, '正式入口模型、觉醒、左移和保存通过');
        }
    }
} finally {
    await browser.close();
}
