import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
const b = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const platform of ['wx', 'tt']) {
        const p = await b.newPage({ viewport: { width: 390, height: 693 } });
        p.on('pageerror', (e) => console.log(e.message));
        const hero = new Battle(platform === 'wx' ? '剑士' : '法师');
        hero.level = 15;
        hero.points = 14;
        await p.addInitScript(
            ({ platform, hero }) => {
                const capture = Element.prototype.setPointerCapture;
                Element.prototype.setPointerCapture = function (id) {
                    if (id !== 2) capture.call(this, id);
                };
                localStorage.setItem(
                    'browser-only.endless-realm.mini.' + platform + '.v1',
                    JSON.stringify({ version: 1, platform, battle: hero }),
                );
                const orig = CanvasRenderingContext2D.prototype.fillText;
                window.words = [];
                CanvasRenderingContext2D.prototype.fillText = function (
                    t,
                    ...args
                ) {
                    window.words.push(String(t));
                    return orig.call(this, t, ...args);
                };
            },
            { platform, hero },
        );
        await p.goto(
            pathToFileURL('build/mini/mini-' + platform + '.html').href,
        );
        const see = (t) =>
            p.waitForFunction((t) => words.includes(t), t, { timeout: 11000 });
        const shot = (name) => p.screenshot({ path: 'build/integration_15_5/public/' + platform + name + '.png' });
        await p.waitForTimeout(1100);
        if (platform === 'tt') await p.mouse.click(285, 260);
        await p.mouse.click(195, 583);
        await p.waitForTimeout(300);
        await shot('cards');
        console.log(await p.evaluate(() => words.slice(-25)));
        await see('收起 ×14');
        await p.mouse.move(64, 635);
        await p.mouse.down();
        await p.mouse.move(109, 640);
        await p.mouse.up();
        await p.mouse.move(60, 530);
        await p.mouse.down();
        await p.mouse.move(102, 510);
        await p.evaluate(() => {
            for (let i = 0; i < 2; i++)
                for (const type of ['pointerdown', 'pointerup'])
                    document
                        .querySelector('canvas')
                        .dispatchEvent(
                            new PointerEvent(type, {
                                pointerId: 2,
                                clientX: 195,
                                clientY: 638,
                            }),
                        );
        });
        await p.waitForTimeout(400);
        await p.mouse.up();
        await p.waitForTimeout(100);
        await shot('moving');
        await see('收起 ×13');
        await p.mouse.click(346, 102);
        await p.waitForFunction(() => words.some((w) => w.startsWith('背包')));
        await p.mouse.click(36, 30);
        await p.waitForTimeout(300);
        await p.mouse.click(346, 169);
        await see('世界地图');
        await p.mouse.click(348, 34);
        await see('升级 ×13');
        await shot('fold');
        await p.mouse.click(335, 232);
        await p.waitForTimeout(200);
        await p.mouse.click(335, 283);
        await p.waitForTimeout(200);
        await shot('branch');
        await see('选择转职方向');
        await p.mouse.click(195, 300);
        await p.waitForTimeout(250);
        console.log(await p.evaluate(() => words.slice(-22)));
        await p.close();
    }
} finally {
    await b.close();
}

