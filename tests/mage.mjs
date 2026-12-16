import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { stepWaves } from '../shared/waves.ts';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
    });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
    });
    const url = pathToFileURL('index.html').href;
    await p.goto(url);
    await p.waitForTimeout(500);
    await p.keyboard.down('s');
    await p.waitForTimeout(400);
    await p.keyboard.up('s');
    await p.locator('#face').tap();
    await p.getByText(/法师/).first().tap();
    await p.locator('#face.mage').waitFor();
    await p.waitForTimeout(500);
    await p.screenshot({ path: '.test-mage.png' });
    await p.keyboard.down('d');
    await p.waitForTimeout(510);
    await p.keyboard.up('d');
    await p.locator('#settings').tap();
    await p.getByText(/切换角色/).tap();
    await p.locator('.card').tap();
    await p.getByText('继续冒险').waitFor();
    const key = 'endless-realm.preview.1';
    const both = await p.evaluate(
        (k) =>
            [k, k + '.mage'].map(
                (i) => JSON.parse(localStorage.getItem(i))?.job,
            ),
        key,
    );
    assert.deepEqual(both, ['剑士', '法师']);
    const b = new Battle('法师');
    b.level = 30;
    b.ranks = [4, 3, 7];
    b.extras = [4, 4, 2, 2, 2];
    b.started = true;
    b.points = 1;
    b.wave = 15;
    b.enemies = [];
    stepWaves(b, 0);
    b.energy = 100;
    b.fire = 950;
    b.bolt = 1300;
    b.moon = 1100;
    const boss = b.enemies.find((e) => e.boss);
    Object.assign(boss, { x: 243, y: 239, hp: boss.max * 0.48, cooldown: 0 });
    await p.evaluate(
        ([k, b]) => localStorage.setItem(k + '.mage', JSON.stringify(b)),
        [key, b],
    );
    await p.goto(url + '?class=mage');
    await p.getByText('继续冒险').tap();
    await p.locator('#slowBranch').tap();
    await p.getByText(/星界召唤师/).tap();
    await p.locator('.card').first().tap();
    await p.locator('#awaken').tap();
    await p.waitForTimeout(360);
    await p.screenshot({ path: '.test-queen.png' });
    await p.locator('#settings').tap();
    await p.getByText('查看技能').tap();
    assert.match(await p.innerText('.skill-grid'), /元素普攻强化/);
    assert.equal(
        await p
            .locator('.skill-entry')
            .filter({ hasText: '物理自动技' })
            .count(),
        1,
    );
    assert.equal(
        await p
            .locator('.skill-entry')
            .filter({ hasText: '元素自动技' })
            .count(),
        3,
    );
    await p.screenshot({ path: '.test-skills.png' });
    const intro = new Battle();
    intro.started = true;
    intro.level = 2;
    intro.points = 1;
    await p.evaluate(
        ([key, b]) => localStorage.setItem(key, JSON.stringify(b)),
        [key, intro],
    );
    await p.goto(url);
    await p.getByText('继续冒险').tap();
    await p.locator('.skill-pick').first().waitFor();
    assert.deepEqual(await p.locator('.skill-pick em').allTextContents(), [
        '元素 · 新技能',
        '元素 · 新技能',
        '物理 · 新技能',
    ]);
    await p.screenshot({ path: '.test-channels.png' });
    assert.deepEqual(errors, []);
    console.log('Edge 双角色切换、转职、三选一、女王战、觉醒、技能总览 OK');
} finally {
    await browser.close();
}
