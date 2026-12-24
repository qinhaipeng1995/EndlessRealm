import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage({
        viewport: { width: 390, height: 693 },
        hasTouch: true,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
        if (m.type() === 'error' || m.text().includes('TypeError'))
            errors.push(m.text().slice(0, 450));
    });
    p.setDefaultTimeout(50000);
    await p.goto(pathToFileURL('index.html').href);
    await p.waitForFunction(
        () => document.querySelector('#xp').style.width === '0%',
    );
    await p.screenshot({ path: '.test-start.png' });
    assert.equal(
        await p.evaluate(() => document.documentElement.dataset.renderer),
        'sprite',
    );
    await p.mouse.move(68, 550);
    await p.mouse.down();
    await p.mouse.move(100, 540);
    await p.waitForSelector('#hint', { state: 'hidden' });
    await p.mouse.up();
    await p.waitForTimeout(2150);
    await p.screenshot({ path: '.test-play.png' });
    // 朝向普攻不会自动清理身后。短距离转身找怪，仍由实战击杀和拾取触发升级。
    async function fightUntilUpgrade() {
        for (let i = 0; i < 155 && !(await p.locator('.card').first().isVisible()); i++) {
            const key = ['w', 'a', 's', 'd'][i % 4];
            await p.keyboard.down(key);
            await p.waitForTimeout(260);
            await p.keyboard.up(key);
            await p.waitForTimeout(300);
        }
        await p.waitForSelector('.card', { timeout: 3000 });
    }
    await fightUntilUpgrade();
    await p.screenshot({ path: '.test-choice.png' });
    await p.getByText(/收起 ×/).tap();
    await p.locator('#later').tap();
    await p.locator('.card').first().tap();
    await fightUntilUpgrade();
    await p.locator('.card').nth(1).tap();
    await p.waitForTimeout(800);
    await p.locator('#bag').tap();
    await p.screenshot({ path: '.test-bag.png' });
    // 控制两次触控间隔，避免慢设备渲染超过 450 毫秒防连点窗口。
    await p.getByText('卸下', { exact: true }).tap();
    const start = Date.now() + 600;
    await p.clock.setFixedTime(start);
    await p.getByText('穿戴', { exact: true }).tap();
    await p.clock.setFixedTime(start + 100);
    await p.getByText('卸下', { exact: true }).tap();
    assert.ok(await p.getByText('卸下', { exact: true }).isVisible());
    await p.clock.setFixedTime(start + 500);
    await p.getByText('卸下', { exact: true }).tap();
    assert.ok(await p.getByText('穿戴', { exact: true }).isVisible());
    await p.clock.setFixedTime(start + 1000);
    await p.getByText('穿戴', { exact: true }).tap();
    assert.equal(await p.locator('.gear-grid > *').count(), 15);
    await p.getByRole('button', { name: '返回战斗' }).tap();
    await p.locator('#settings').tap();
    await p.reload();
    await p.getByText('继续冒险').tap();
    await p.locator('#bag').tap();
    await p.getByText('卸下', { exact: true }).tap();
    assert.ok(await p.getByText('穿戴', { exact: true }).isVisible());
    await p.getByRole('button', { name: '返回战斗' }).tap();
    await p.locator('#settings').tap();
    await p.getByText(/角色外观/).tap();
    await p.getByText('继续冒险').tap();
    await p.waitForFunction(
        () => document.documentElement.dataset.renderer === 'webgl2',
    );
    await p.screenshot({ path: '.test-models.png' });
    assert.equal(
        await p.evaluate(() => document.documentElement.dataset.renderer),
        'webgl2',
    );
    await p.goto(pathToFileURL('docs/gallery.html').href);
    assert.equal(
        await p.evaluate(
            () =>
                Array.from(document.images).filter((i) => i.naturalWidth > 0)
                    .length,
        ),
        6,
    );
    await p.setViewportSize({ width: 1060, height: 1360 });
    await p.screenshot({ path: '.test-gallery.png', fullPage: true });
    assert.deepEqual(errors, []);
    console.log('Edge OK');
} finally {
    await browser.close();
}
