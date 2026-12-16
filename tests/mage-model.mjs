import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const available of [true, false]) {
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
        });
        p.setDefaultTimeout(10000);
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text());
        });
        if (!available)
            await p.addInitScript(() => {
                const original = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function (
                    name,
                    ...args
                ) {
                    return name === 'webgl2'
                        ? null
                        : original.call(this, name, ...args);
                };
            });
        await p.goto(pathToFileURL('index.html').href + '?class=mage');
        const mode = async () => {
            await p.locator('#settings').tap();
            await p.getByText(/角色外观/).tap();
            await p.getByText('继续冒险').tap();
        };
        await mode();
        const renderer = () => p.locator('html').getAttribute('data-renderer');
        await p.waitForTimeout(500);
        assert.equal(await renderer(), available ? 'webgl2' : 'sprite');
        if (available) {
            await p.screenshot({ path: '.test-mage_model.png' });
            await p.keyboard.down('d');
            await p.waitForTimeout(650);
            await p.screenshot({ path: '.test-mage_run.png' });
            await p.keyboard.up('d');
            await mode();
            assert.equal(await renderer(), 'sprite');
        }
        assert.deepEqual(errors, []);
        await p.close();
    }
    console.log('法师初始模型、移动、手动切回与禁用 WebGL2 回退通过');
} finally {
    await browser.close();
}
