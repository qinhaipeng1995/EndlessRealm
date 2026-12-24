// 从原 FB01 内存试玩的同一机位读取地表绘制结果，仅供排版审稿。
// 不存储玩家资料，也不向游戏注入自定义参数。
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { campAt } from '../../../build/integration_16_0_12/shared/camps.ts';
import { baseAt } from '../../../build/integration_16_0_12/shared/boundaries.ts';
import { createWorld } from '../../../build/integration_16_0_12/shared/world.ts';
const w = createWorld(793), c = campAt(w, 0, 0);
console.log(c, 'north edge', c.y - 150, 'west edge', c.x);
for (const offset of [86, 87, 91, 92, 104, 112])
    console.log(offset, baseAt(w, { x: c.x, y: c.y - offset })?.key);
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-gpu', '--disable-background-networking'] });
try {
    const page = await browser.newPage({ viewport: { width: 390, height: 693 }, deviceScaleFactor: 1 });
    await page.addInitScript(() => {
        const p = CanvasRenderingContext2D.prototype, arc = p.arc, text = p.fillText;
        window.drawn = new Set();
        p.fillText = function (value, ...args) {
            window.drawn.add(String(value));
            return text.call(this, value, ...args);
        };
        p.arc = function (x, y, r, ...args) {
            if (r === 86 && window.captureTerrain && !window.ground && this.canvas.width === 390) {
                const pos = this.getTransform().transformPoint({ x, y });
                if (Math.abs(pos.x - 195) <= 1 && Math.abs(pos.y - 373) <= 1)
                    window.ground = this.canvas.toDataURL();
            }
            return arc.call(this, x, y, r, ...args);
        };
    });
    await page.goto(new URL('../../../build/integration_16_0_11/build/fb01/wx.html?scene=death', import.meta.url).href);
    const waitFor = async (s) => page.waitForFunction((s) => [...window.drawn].some(t => t.includes(s)), s, { timeout: 21000 });
    await waitFor('继续冒险');
    await page.mouse.click(195, 412);
    await waitFor('选择复活营地');
    await page.mouse.click(203, 478);
    await waitFor('进入营地');
    await page.waitForTimeout(1600);
    await page.evaluate(() => window.captureTerrain = true);
    await page.waitForFunction(() => window.ground, null, { timeout: 12000 });
    const data = await page.evaluate(() => window.ground);
    await writeFile(fileURLToPath(new URL('ground.png', import.meta.url)), Buffer.from(data.split(',')[1], 'base64'));
} finally {
    await browser.close();
}
