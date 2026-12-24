import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { adBattle } from './ad01-scenes.mjs';
const withSdk = process.env.AD01_HOST === 'test';
const root = process.env.AD01_SHOTS || 'build/ad01/shots';
await mkdir(root, { recursive: true });
const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
    timeout: 120000,
    args: ['--disable-gpu', '--disable-background-networking', '--no-first-run'],
});
const errors = [];
try {
    for (const platform of process.argv.length > 2 ? process.argv.slice(2) : ['wx', 'tt', 'web']) {
        const web = platform === 'web';
        const split = !!process.env.AD01_SPLIT;
        const configured =
            withSdk && !web && process.env.AD01_ID_PLATFORM?.split(',').includes(platform);
        const key = web
            ? 'endless-realm.preview.1'
            : (split ? 'split-preview.' : 'browser-only.') +
              'endless-realm.mini.' +
              platform +
              '.v1';
        const dest = web
            ? 'index.html'
            : (split ? 'build/subpackages/mini-' : 'build/mini/mini-') + platform + '.html';
        for (const index of (process.env.AD01_CASES || (configured ? '132645' : '13546')).split(
            '',
        )) {
            const n = index === 'm' ? 6 : index === 'r' ? 1 : +index;
            const page = await browser.newPage({
                viewport: { width: 390, height: 693 },
                deviceScaleFactor: 1,
            });
            page.setDefaultTimeout(35000);
            page.on('pageerror', (e) => {
                console.error(platform, n, String(e.stack).slice(0, 280));
                errors.push(e.message);
            });
            const battle = adBattle(n);
            // 测试宿主只在 Playwright 进程内提供。未配本端 ID 时，即使宿主 API 存在也不得展示。
            if (withSdk && !web) {
                const stub = `const wx={createRewardedVideoAd:({adUnitId})=>{
                    window.playCalls.push(adUnitId);
                    const ad={onClose(cb){ad.close=cb},onError(){},load:async()=>{},show:async()=>{window.adClose=ad.close}};
                    return ad;
                },`;
                const html = (await readFile(dest, 'utf8')).replace('const wx={', () => stub);
                assert(html.includes('window.playCalls.push'));
                await page.route(pathToFileURL(resolve(dest)).href, (r) =>
                    r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }),
                );
            }
            await page.addInitScript(
                ({ key, raw }) => {
                    localStorage.setItem(key, raw);
                    window.labels = [];
                    window.adsSeen = new Set();
                    window.playCalls = [];
                    const proto = CanvasRenderingContext2D.prototype,
                        write = proto.fillText;
                    proto.fillText = function (label, ...args) {
                        const text = String(label);
                        if (
                            /广告|共享余|精灵寻物|首领补给|额外补给|补给箱 ×|精粹补给|今日委托|刷新选项|额外刷新|再战首领|原地复活|明日再来/.test(
                                text,
                            )
                        )
                            window.adsSeen.add(text);
                        window.labels.push(text);
                        if (window.labels.length > 1300) window.labels.splice(0, 650);
                        return write.call(this, label, ...args);
                    };
                },
                { key, raw: JSON.stringify(web ? battle : { version: 1, platform, battle }) },
            );
            const shot = async (tag) => {
                await page.waitForTimeout(400);
                await page.screenshot({
                    timeout: 60000,
                    path: root + '/' + platform + '-' + tag + '.png',
                });
                console.log(platform, tag);
            };
            const read = () =>
                page.evaluate((k) => {
                    const d = JSON.parse(localStorage.getItem(k));
                    return d.battle || d;
                }, key);
            const expect = (title) =>
                page.waitForFunction((t) => window.labels.some((l) => l.includes(t)), title);
            const click = async (x, y, title) => {
                await page.waitForTimeout(160);
                await page.evaluate(() => {
                    window.labels = [];
                });
                await page.mouse.click(x, y);
                if (title) await expect(title);
            };
            try {
                await page.goto(pathToFileURL(resolve(dest)).href, { timeout: 90000 });
                if (web) {
                    await page.waitForFunction(
                        () =>
                            window.labels.some(
                                (l) => l.includes('再战首领') || l.includes('倒地原因'),
                            ) || document.body.innerText.includes('继续冒险'),
                    );
                    const resume = page.getByText('继续冒险', { exact: true }).first();
                    if (await resume.isVisible()) await resume.click();
                } else {
                    await expect('继续冒险');
                    await page.evaluate(() =>
                        document.querySelector('a')?.style.setProperty('visibility', 'hidden'),
                    );
                    await page.waitForTimeout(240);
                    await page.mouse.click(195, 412);
                }
                if (!configured) {
                    if (n === 1) {
                        await expect('继续挑战首领');
                        await shot('revive');
                        await click(195, 483, '进入营地');
                        const saved = await read();
                        assert(
                            saved.hp > 0 && saved.shield === 8000 && saved.benefits.serial === 0,
                        );
                    } else if (n === 5) {
                        await expect('免费换一组');
                        await click(201, 507, '保留升级点');
                        await shot('shuffle');
                        await click(195, 535, '已更换一组');
                        await shot('shuffled');
                        const saved = await read();
                        assert.equal(saved.points, 1);
                        assert.equal(saved.benefits.rolls, 1);
                        assert.equal(saved.benefits.counts.roll, undefined);
                        await click(84, 392);
                        await page.waitForFunction((k) => {
                            const d = JSON.parse(localStorage.getItem(k));
                            return (d.battle || d).points === 0;
                        }, key);
                    } else if (n === 6 || index === 'm') {
                        await expect('进入营地');
                        await click(54, 118);
                        // 导航按钮在小游戏使用预绘贴图，等选中箱号出现后实际点击并核对存档。
                        await click(198, 434, '遗失箱 1');
                        await shot('map');
                        await click(274, 638, '进入营地');
                        const saved = await read();
                        assert.equal(saved.lost.chests.length, 1);
                        assert.equal(saved.world.waypoint?.x, 354);
                        assert.equal(saved.benefits.serial, 0);
                    } else {
                        await expect('进入营地');
                        await click(246, 612, '每日赠礼');
                        if (n === 3 || n === 2) {
                            await shot('gate');
                            await click(80, 514, '免费领取');
                            await shot('daily');
                            await click(294, 449, '已领取');
                            await shot('claimed');
                            await click(294, 449);
                            const saved = await read();
                            assert.equal(saved.inventory.gold, battle.inventory.gold + 200);
                            assert.deepEqual(saved.benefits.counts, { coins: 1 });
                            assert.equal(saved.benefits.boxes.length, 1);
                        } else {
                            await click(250, 551, '强化师');
                            await click(112, 477);
                            await click(249, 622, '装备强化');
                            await shot('forge');
                        }
                    }
                    assert.deepEqual(await page.evaluate(() => [...window.adsSeen]), []);
                    assert.deepEqual(await page.evaluate(() => window.playCalls), []);
                    continue;
                }
                if (n === 1) await expect('再战首领');
                else if (n === 5) {
                    await expect('免费换一组');
                    await shot('skill');
                    await click(201, 507, '本段额外刷新');
                } else if (index === 'm') {
                    await expect('进入营地');
                    await click(54, 118);
                    await click(198, 434, '精灵寻物');
                    await shot('map');
                    await click(195, 85, '免费导航');
                    await click(195, 583, '进入营地');
                    const a = await read();
                    assert.equal(a.lost.chests.length, 1);
                    assert.equal(a.world.waypoint?.x, 354);
                    assert.equal(a.benefits.serial, 0);
                    await shot('navigate');
                    continue;
                } else {
                    await expect('进入营地');
                    await click(246, 612, '每日赠礼');
                    if (n === 3) {
                        await shot('gate');
                        await click(80, 514, '精灵的赠礼');
                    }
                    if (n === 2) await click(80, 572, '首领补给箱');
                    if (n === 6) await click(80, 629, '免费导航');
                    if (n === 4) {
                        await click(250, 551, '强化师');
                        await shot('town');
                        await click(112, 477);
                        await click(249, 622, '精粹补给');
                        await shot('boost');
                        await click(175, 37, '强化师的馈赠');
                    }
                }
                if (index === 'r') {
                    await click(195, 599, '进入营地');
                    const a = await read();
                    assert(a.hp > 0 && a.shield === 8000 && a.benefits.serial === 0);
                    await shot('free-camp');
                    continue;
                }
                await shot('0' + n);
                if (process.env.AD01_LOOK) continue;
                if (n === 5 || n === 3) {
                    if (n === 5) await click(195, 526, '已更换一组');
                    else await click(294, 318, '已领取');
                    await shot('0' + n + '-free');
                }
                const pos = n === 3 ? [294, 378] : [195, n === 1 ? 542 : 526];
                const before = await read();
                await page.evaluate((v) => {
                    window.testcase = v;
                }, n);
                const openVideo = async () => {
                    await click(...pos, '正在打开广告');
                    await page.waitForFunction(() => !!window.adClose);
                };
                const endVideo = async (isEnded) =>
                    page.evaluate((isEnded) => {
                        const close = window.adClose;
                        window.adClose = undefined;
                        close({ isEnded });
                        close({ isEnded: true });
                    }, isEnded);
                await openVideo();
                if (n === 3) {
                    await endVideo(false);
                    await expect('未看完');
                    assert.deepEqual((await read()).benefits, before.benefits);
                    await shot('cancel');
                    await openVideo();
                }
                assert.deepEqual(
                    await page.evaluate(() => window.playCalls),
                    Array(n === 3 ? 2 : 1).fill('adunit-test-' + platform),
                );
                await endVideo(true);
                await page.waitForFunction(
                    (k) => {
                        const raw = JSON.parse(localStorage.getItem(k)),
                            b = raw.battle || raw;
                        return (
                            b.benefits.counts[
                                ['', 'revive', 'box', 'crystal', 'forge', 'roll', 'lost'][
                                    +window.testcase
                                ]
                            ] === 1
                        );
                    },
                    key,
                    { timeout: 14000 },
                );
                const after = await read();
                if (n === 1) assert(after.hp > 0 && after.shield > 0);
                if (n === 2) assert.equal(after.inventory.gold - before.inventory.gold, 200);
                if (n === 3) assert.equal(after.inventory.stones - before.inventory.stones, 5);
                if (n === 4)
                    assert.equal(
                        after.inventory.workshop.essence - before.inventory.workshop.essence,
                        3,
                    );
                if (n === 5) assert.equal(after.points, before.points);
                if (n === 6) assert.equal(after.lost.chests.length, 0);
                await shot('0' + n + '-done');
                if (n === 5) {
                    await click(84, 350);
                    await page.waitForTimeout(450);
                    assert.equal((await read()).points, 0);
                }
            } catch (e) {
                errors.push(platform + n);
                console.error(
                    platform,
                    n,
                    String(e.message).slice(0, 170),
                    await page.evaluate(() =>
                        [...new Set(window.labels?.slice(-130))].slice(-22).join('|'),
                    ),
                );
                await shot('0' + n + '-error');
            } finally {
                await page.close();
            }
        }
    }
} finally {
    await browser.close();
}
assert.equal(errors.length, 0, errors.join(' '));
console.log('AD01 UI passed');
