import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
    args: ['--disable-gpu', '--disable-background-networking', '--no-first-run'],
});
const root = 'build/fbshots';
await mkdir(root, { recursive: true });
const errors = [];
try {
    for (const pf of process.argv.slice(2).length ? process.argv.slice(2) : ['wx', 'tt']) {
        const page = await browser.newPage({
            viewport: { width: 390, height: 693 },
            deviceScaleFactor: 1,
        });
        page.on('pageerror', (e) => {
            console.log('ERROR', e.stack?.slice(0, 350));
            errors.push(e.message);
        });
        await page.addInitScript(() => {
            window.labels = [];
            const proto = CanvasRenderingContext2D.prototype,
                draw = proto.fillText;
            proto.fillText = function (label, ...rest) {
                if (this.canvas === document.querySelector('canvas'))
                    window.labels.push(String(label));
                if (window.labels.length > 900) window.labels.splice(0, 500);
                return draw.call(this, label, ...rest);
            };
        });
        const pause = (ms) => page.waitForTimeout(ms);
        async function tap(x, y) {
            await page.evaluate(() => {
                window.labels = [];
            });
            await page.mouse.click(x, y);
            await pause(150);
        }
        const labels = async () =>
            await page.evaluate(() => [...new Set(window.labels)].slice(-55).join('|'));
        const expect = async (title) => {
            try {
                await page.waitForFunction((t) => window.labels.some((v) => v.includes(t)), title, {
                    timeout: 18000,
                });
            } catch {
                await page.screenshot({ path: root + '/' + pf + '-err.png' });
                throw Error(title + ' missing ' + (await labels()));
            }
        };
        const snap = async (name, title) => {
            if (title) await expect(title);
            await page.evaluate(() =>
                document.querySelector('a')?.style.setProperty('visibility', 'hidden'),
            );
            await page.screenshot({ path: root + '/' + pf + '-' + name + '.png' });
            console.log(pf, name);
        };
        const open = async (mode) => {
            await page.goto(
                pathToFileURL(resolve('build/fb01/' + pf + '.html')).href + '?scene=' + mode,
            );
            await expect('继续冒险');
            await pause(230);
            await tap(195, 412);
        };
        const camp = async (mode) => {
            await open(mode);
            await expect('进入营地');
            await tap(242, 611);
            await expect('前往四位');
            if (mode === 'camp') {
                await snap('a03');
                await tap(244, 618);
                await expect('已绑定');
                await snap('bound');
            }
            await tap(240, 552);
            await expect('找锻造师');
        };
        await camp('camp');
        await snap('b01');
        await tap(119, 259);
        await tap(251, 622);
        await snap('b04', '商人 · 交易');
        await tap(250, 615);
        await snap('sold', '出售成功');
        await camp('camp');
        await tap(278, 252);
        await tap(251, 622);
        await snap('b05', '分解师 · 回收');
        await tap(250, 615);
        await snap('scrapped', '分解成功');
        await tap(246, 609);
        await snap('b06', '稳妥强化');await expect('15%');await expect('每次独立判定');
        await tap(268, 432);
        await snap('risk', '确认冒险强化');
        await tap(258, 612);
        await snap('boosted', '强化');
        await camp('fail');
        await tap(114, 469);
        await tap(252, 626);
        await snap('recover', '可恢复');
        await tap(240, 609);
        await snap('restored', '已恢复');
        await camp('camp');
        await tap(247, 616);
        await snap('b07', '查看合成图');
        await tap(243, 614);
        await snap('b08', '查看制作委托');
        await tap(237, 615);
        await snap('order', '接取并追踪');
        await tap(242, 610);
        await snap('sources', '追踪首领区域');
        await tap(95, 612);
        await snap('buy', '购买 4 份');
        await tap(251, 618);
        await expect('已买入');
        await camp('craft');
        await tap(242, 616);
        await tap(240, 608);
        await tap(243, 613);
        await snap('before', '确认制作 1 件');
        await tap(249, 612);
        await snap('b09', '锻造成功');
        await tap(274, 608);
        await snap('dressed', '已穿戴');
        await camp('full');
        await tap(241, 616);
        await tap(240, 609);
        await tap(243, 610);
        await snap('full', '需要空位');
        await open('fairy');
        await snap('b02', '精灵服务');
        await tap(234, 611);
        await snap('b03', '首领精灵');
        await tap(287, 502);
        await snap('port', '确认传送');
        await tap(251, 592);
        await expect('进入营地');
        await open('bag');
        await tap(343, 95);
        await snap('a06', '角色装备');
        await tap(321, 652);
        await expect('已穿戴');
        await expect('升级 × 1');
        await open('route');
        await snap('a01', '地图');
        await tap(53, 112);
        await snap('a02', '已探索');
        await open('boss');
        await snap('a04', '将至');
        await page.waitForFunction(
            () => window.labels.some((l) => l.includes('第5波') && l.includes('果冻王')),
            null,
            { timeout: 60000 },
        );
        await snap('king');
        await open('death');
        await snap('a05', '第 3 波 · 再战');
        await tap(203, 478);
        await snap('revive', '进入营地');
        await page.goto(pathToFileURL(resolve('build/mini/mini-' + pf + '.html')).href);
        await expect('剑士');
        await pause(380);
        await tap(195, 583);
        await expect('地图');
        await snap('intro');
        await tap(53, 112);
        await snap('first-map', '已探索');
        await page.close();
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
