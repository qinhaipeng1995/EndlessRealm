import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { SKILLS } from '../configs/skills.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 740 },
    });
    const errors = [];
    // 只在独立测试页面测量合成总线，避免读取系统输入或麦克风。
    await page.addInitScript(() => {
        const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (destination, ...args) {
            if (
                destination === this.context.destination &&
                this instanceof GainNode
            ) {
                const meter = this.context.createAnalyser();
                meter.fftSize = 2048;
                connect.call(this, meter);
                window.meter = meter;
            }
            return connect.call(this, destination, ...args);
        };
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.goto(
        new URL('../build/careers/index.html', import.meta.url).href,
    );
    await page.locator('nav button').first().waitFor();
    await page.getByText('御剑使', { exact: true }).click();
    await page.waitForFunction(() =>
        /伤害 [1-9]/.test(document.querySelector('output').textContent),
    );
    await page.waitForTimeout(55);
    await page.screenshot({ path: 'build/careers/slash.png' });
    await page.locator('#sound').click();
    await page.waitForFunction(
        () =>
            document.querySelector('#sound').getAttribute('aria-pressed') ===
            'true',
    );
    for (const [i, job] of Object.keys(SKILLS.branches).entries()) {
        await page.getByText(job, { exact: true }).click();
        await page.waitForFunction(() =>
            /伤害 [1-9]/.test(document.querySelector('output').textContent),
        );
        await page.locator('#awake').click();
        assert.ok(await page.locator('#awake').isDisabled());
        await page.waitForFunction(() => {
            const samples = new Float32Array(2048);
            window.meter.getFloatTimeDomainData(samples);
            return samples.some((x) => Math.abs(x) > 0.001);
        });
        await page.waitForTimeout(460);
        assert.equal(await page.locator('#mode').textContent(), '实时 3D');
        await page.screenshot({ path: 'build/careers/trial_' + i + '.png' });
        assert.deepEqual(errors, []);
        console.log(job, await page.locator('output').textContent());
    }
    await page.locator('#sound').click();
    await page.waitForFunction(
        () =>
            document.querySelector('#sound').getAttribute('aria-pressed') ===
            'false',
    );
    await page.locator('#tools').click();
    await page.locator('#speed').click();
    assert.equal(await page.locator('#speed').textContent(), '恢复原速');
    await page.locator('#pause').click();
    const score = await page.locator('output').textContent();
    await page.locator('#zoom').click();
    await page.locator('#mode').click();
    await page.waitForFunction(
        () => document.querySelector('#mode').textContent === '原画',
    );
    await page.locator('#mode').click();
    await page.waitForFunction(
        () => document.querySelector('#mode').textContent === '实时 3D',
    );
    assert.equal(await page.locator('output').textContent(), score);
    await page.locator('#tools').click();
    await page.screenshot({ path: 'build/careers/close.png' });
    await page.locator('#tools').click();
    await page.locator('#step').click();
    assert.equal(await page.locator('#pause').textContent(), '继续');
    await page.locator('#pause').click();
    for (const job of Object.keys(SKILLS.branches)) {
        await page.getByText(job, { exact: true }).click();
        await page.waitForFunction(() =>
            /伤害 [1-9]/.test(document.querySelector('output').textContent),
        );
        assert.equal(await page.locator('#mode').textContent(), '实时 3D');
    }
    // 半速下从起手后 80 毫秒反向，验证背射、同场觉醒与危险圈。
    await page.locator('#zoom').click();
    for (const job of ['血怒战士', '御剑使', '元素术士', '星界召唤师']) {
        await page.getByText(job, { exact: true }).click();
        await page.evaluate(async () => {
            document.querySelector('#drill').click();
            for (let i = 0; i < 11; i++) {
                document.querySelector('#step').click();
                await new Promise(requestAnimationFrame);
            }
            document.querySelector('#tools').click();
        });
        assert.match(await page.locator('output').textContent(), /伤害 [1-9]/);
        if (job === '星界召唤师' || job === '御剑使')
            await page.screenshot({
                path:
                    'build/careers/' +
                    (job === '御剑使' ? 'reverse' : 'backcast') +
                    '.png',
            });
        await page.locator('#tools').click();
        await page.locator('#pause').click();
        await page.waitForTimeout(350);
        await page.locator('#drill').click();
        await page.locator('#tools').click();
        await page.locator('#awake').click();
        await page.waitForTimeout(390);
        assert.equal(await page.locator('#mode').textContent(), '实时 3D');
        if (job === '元素术士')
            await page.screenshot({ path: 'build/careers/dense.png' });
        await page.locator('#tools').click();
        await page.locator('#drill').click();
    }
    assert.deepEqual(errors, []);
    await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, ...args) {
            return name === 'webgl2' ? null : get.call(this, name, ...args);
        };
    });
    await page.reload();
    await page.waitForFunction(() =>
        document.querySelector('#mode').textContent.includes('重试'),
    );
    await page.waitForFunction(() =>
        /伤害 [1-9]/.test(document.querySelector('output').textContent),
    );
    assert.deepEqual(errors, []);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.locator('#tools').click();
    await page.locator('#step').click();
    assert.ok(await page.locator('#awake').isVisible());
    console.log('近景、暂停、原画对照、重复切换及 WebGL2 回退通过');
} finally {
    await browser.close();
}
