import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { WAVES } from '../configs/waves.ts';
import { ELITES } from '../configs/elites.ts';
import { RANGED } from '../configs/ranged.ts';
const ranged =
    process.argv.includes('--guide-split') ||
    process.argv.includes('--current');
const root = process.argv.includes('--guide-split')
    ? 'build/guide_split/'
    : process.argv.includes('--dev1581')
      ? 'build/guide_15_8_1/'
      : process.argv.includes('--dev156')
        ? 'build/guide_15_6/'
        : process.argv.includes('--current')
          ? 'build/guide_current/'
          : 'build/guide/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const [platform, width, height] of [
        ['wx', 390, 693],
        ['tt', 360, 640],
    ]) {
        const p = await browser.newPage({
            viewport: { width, height },
            deviceScaleFactor: 2,
        });
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        await p.addInitScript(() => {
            window.labels = [];
            const ctx = CanvasRenderingContext2D.prototype;
            const text = ctx.fillText;
            ctx.fillText = function (t, ...args) {
                if (window.labels.length >= 600) window.labels.splice(0, 300);
                window.labels.push(String(t));
                return text.call(this, t, ...args);
            };
        });
        await p.goto(
            pathToFileURL(root + (platform === 'wx' ? 'index' : 'tt') + '.html')
                .href,
        );
        const check = async (part) => {
            try {
                await p.waitForFunction(
                    (part) => window.labels.some((t) => t.includes(part)),
                    part,
                    { timeout: 6500 },
                );
            } catch (e) {
                console.log(
                    errors,
                    part,
                    await p.evaluate(() => window.labels.slice(-14)),
                );
                throw e;
            }
        };
        const tap = async (x, y) => {
            await p.evaluate(() => (window.labels = []));
            await p.mouse.click((x * width) / 390, (y * height) / 693);
        };
        const shot = async (name) =>
            p.screenshot({
                path: root + platform + '_' + name + '.png',
            });
        const cards = [
            (ranged
                ? [
                      'jelly',
                      'sprinter',
                      'bean',
                      'shell',
                      'spark',
                      'ram',
                      'bat',
                      'guard',
                  ]
                : ['jelly', 'sprinter', 'shell', 'spark', 'ram', 'guard']
            ).map((k) => (RANGED[k] ?? WAVES.monsters[k]).name),
            WAVES.leaders.map((k) => WAVES.monsters[k].name),
            WAVES.regions.filter(Boolean).map((t) => t.name),
            ELITES.rotation.map((k) => ELITES.moves[k].name),
        ];
        for (const [j, group] of cards.entries()) {
            await check(j + 1 + ' / 4');
            await shot(['common', 'boss', 'region', 'elite'][j]);
            for (const [i, name] of group.entries()) {
                if (j % 2 === 0) {
                    await tap(
                        ranged && !j ? 72 + (i % 4) * 82 : 85 + (i % 3) * 110,
                        209 + Math.floor(i / (ranged && !j ? 4 : 3)) * 121,
                    );
                    await check('物理防御');
                    await tap(195, 565);
                } else await tap(195, 222 + 127 * i);
                await check('返回图鉴');
                await check(name);
                if (j === 2 && i === 5) await check('蓝盾物防 8');
                if (j === 3)
                    await check(
                        '范围半径 ' + ELITES.moves[ELITES.rotation[i]].radius,
                    );
                if (i === 1) await shot('detail' + j);
                if (ranged && !j && (i === 2 || i === 6)) {
                    await shot('shooter' + i);
                    await tap(195, 284);
                    await check('第一遍');
                    await check('观察虚线');
                    await check('飞行中');
                    await p.waitForTimeout(320);
                    await shot('flight' + i);
                    await check('受到伤害');
                    await tap(195, 560);
                    await check('按住拖动练习');
                    await tap(94, 560);
                    await check('返回图鉴');
                }
                if (j % 2) {
                    await tap(195, 284);
                    await check('第一遍');
                    if (j === 1) {
                        await tap(291, 168);
                        await check('切换常态');
                        if (i === 2) {
                            await p.waitForTimeout(320);
                            await shot('rage');
                            await p.evaluate(() => (window.labels = []));
                            await check('穿过星落间隙');
                            await check('成功避开');
                        }
                        await tap(291, 168);
                        await check('切换狂暴');
                    }
                    if (i === 1) {
                        await p.waitForTimeout(370);
                        await shot('drill' + j);
                        await p.evaluate(() => {
                            window.labels = [];
                            window.dispatchEvent(new Event('pagehide'));
                        });
                        await p.waitForTimeout(260);
                        await p.evaluate(() => {
                            window.labels = [];
                            window.dispatchEvent(new Event('pageshow'));
                        });
                        await check('第一遍');
                        for (const status of [
                            '受到伤害',
                            '第二遍',
                            '成功避开',
                        ]) {
                            await p.evaluate(() => (window.labels = []));
                            await check(status);
                        }
                        await shot('dodge' + j);
                        await tap(271, 560);
                        await check('第一遍');
                    }
                    await tap(119, 560);
                    await check('返回图鉴');
                    await check(name);
                }
                await tap(195, 562);
                await check(j + 1 + ' / 4');
            }
            await tap(258, 626);
        }
        await check('1 / 4');
        await tap(132, 626);
        await check('4 / 4');
        await tap(152, 108);
        await check('2 / 4');
        await tap(342, 47);
        await p.waitForTimeout(200);
        assert.deepEqual(errors, []);
        assert.equal(
            await p.evaluate(() => window.labels.includes('2 / 4')),
            false,
        );
        assert.equal(await p.evaluate(() => localStorage.length), 0);
        if (platform === 'wx') {
            await p.goto(pathToFileURL(root + 'drill.html').href);
            await check('星芒女王 · 狂暴');
            await check('成功避开');
            await tap(119, 560);
            await check('返回图鉴');
            assert.deepEqual(errors, []);
        }
        console.log(
            platform,
            (ranged
                ? '四页、20 条详情、八种演示'
                : '四页、18 条详情、六种演示') +
                '、后台恢复、受击与躲避、重播、翻页、关闭、存档隔离通过',
        );
        await p.goto(
            pathToFileURL(
                root +
                    (platform === 'wx' ? 'practice.html' : 'practice_tt.html'),
            ).href,
        );
        await check('按住拖动练习');
        await shot('practice');
        await tap(88, 487);
        await check('受到伤害');
        await shot('miss');
        await tap(195, 560);
        await check('按住拖动练习');
        await p.evaluate(() => (window.labels = []));
        await p.mouse.move((88 * width) / 390, (487 * height) / 693);
        await p.mouse.down();
        await p.mouse.move((143 * width) / 390, (542 * height) / 693);
        await check('松手停步');
        await p.waitForTimeout(600);
        await shot('moving');
        await p.mouse.up();
        await check('成功避开');
        await shot('clear');
        await tap(291, 168);
        await check('切换狂暴');
        await check('按住拖动练习');
        await tap(296, 560);
        await check('第一遍');
        await tap(94, 560);
        await check('返回图鉴');
        assert.deepEqual(errors, []);
        assert.equal(await p.evaluate(() => localStorage.length), 0);
        console.log(
            platform,
            '练习直达、原地受击、重新练习、拖动躲避、阶段切换、返回通过',
        );
        await p.close();
    }
} finally {
    await browser.close();
}
