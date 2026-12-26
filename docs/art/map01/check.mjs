import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--disable-gpu', '--disable-background-networking'],
});
try {
    const page = await browser.newPage({ viewport: { width: 1266, height: 1200 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('requestfailed', (request) => errors.push(request.url()));
    await page.goto(new URL('../../map01.html', import.meta.url).href);
    const snap = async (id, file) => {
        await page.evaluate(() => document.fonts.ready);
        await page
            .locator('#' + id)
            .screenshot({ path: fileURLToPath(new URL(file + '.png', import.meta.url)) });
    };
    const click = (id, i) =>
        page.locator('#' + id + ' [data-mode="' + i + '"]').click({ timeout: 5000 });
    const has = async (id, label) =>
        assert((await page.locator('#' + id).innerText()).includes(label), label);
    await snap('board', 'map01_r1');
    const labels = ['晨曦', '幽暗森林', '遗忘墓地', '冰封峡谷', '熔岩山脉', '龙骨荒原', '无尽深渊'];
    for (const width of [1266, 970, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        for (const [i, label] of labels.entries()) {
            await click('levels', i);
            await has('revive', label + '营地');
            if (i) {
                await has('move', label);
                await click('move', 1);
                await has('move', '推迟');
                await click('revive', 1);
                await has('revive', '前往晨曦营地');
                await click('revive', 0);
            }
            await click('revive', 3);
            await has('revive', '已满血复活');
            await click('moveActions', 2);
            await has('move', label + '营地');
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
        await click('reviveActions', 2);
        await has('revive', '原地继续');
        await click('moveActions', 3);
        await has('move', '击败首领后');
        for (const [i, name] of ['追兵停在原区', '飞兔已锁定', '飞兔继续追', '停止追击'].entries()) {
            await click('pursuitActions', i);
            await has('pursuit', name);
        }
        console.log(width, '七区与追击状态已核对');
    }
    await page.setViewportSize({ width: 1266, height: 1200 });
    await click('levels', 3);
    await click('moveActions', 2);
    await click('reviveActions', 2);
    await snap('board', 'arrival');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
