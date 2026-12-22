import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage({ viewport: { width: 390, height: 693 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.addInitScript(() => {
        const proto = CanvasRenderingContext2D.prototype,
            text = proto.fillText;
        window.labels = new Set();
        proto.fillText = function (s, ...args) {
            window.labels.add(s);
            return text.call(this, s, ...args);
        };
    });
    await p.goto(pathToFileURL('build/party_awake/trial.html').href);
    for (const job of ['血怒战士', '御剑使', '元素术士', '星界召唤师']) {
        await p.evaluate(() => window.labels.clear());
        await p.locator('[data-job="' + job + '"]').click();
        await p.waitForFunction(
            (job) => window.labels.has(job) && window.labels.has('职业试招'),
            job,
        );
        await p.mouse.click(108, 506);
        await p.waitForFunction(() =>
            [...window.labels].some((s) => s.startsWith('常态攻击')),
        );
        await p.mouse.click(348, 35);
        await p.locator('main').waitFor();
    }
    assert.deepEqual(errors, []);
    assert.equal(await p.evaluate(() => localStorage.length), 0);
    console.log('离线试招四个入口、切换、退出和存档隔离通过');
} finally {
    await browser.close();
}
