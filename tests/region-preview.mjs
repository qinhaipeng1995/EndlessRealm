import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';

const root = 'build/region_party/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage({ viewport: { width: 390, height: 693 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
        window.labels = [];
        const ctx = CanvasRenderingContext2D.prototype;
        const text = ctx.fillText,
            draw = ctx.drawImage;
        ctx.fillText = function (...args) {
            window.labels.push(args[0]);
            return text.apply(this, args);
        };
        ctx.drawImage = function (img, ...args) {
            if (img.width === 960 && img.height === 1680) window.hd = true;
            return draw.call(this, img, ...args);
        };
    });
    await p.goto(pathToFileURL(root + 'regions.html').href);
    await p.waitForSelector('body[data-ready]', { timeout: 5000 });
    for (const [x, y] of [
        [85, 209],
        [195, 565],
        [195, 284],
    ])
        await p.mouse.click(x, y);
    await p.waitForFunction(
        () => window.hd && window.labels.join('').includes('按住画面开始'),
        undefined,
        { timeout: 3000 },
    );
    await p.mouse.move(150, 350);
    await p.mouse.down();
    await p.mouse.move(150, 260);
    await p.mouse.up();
    await p.waitForFunction(
        () => window.labels.join('').includes('本轮结束'),
        undefined,
        { timeout: 8000 },
    );
    assert.equal(await p.evaluate(() => localStorage.length), 0);
    assert.deepEqual(errors, []);
    for (const [size, folder] of [
        [120, 'assets/'],
        [240, 'packs/monsters/assets/'],
    ]) {
        const dir = root + 'build/mini/wx/' + folder;
        const path =
            dir +
            readdirSync(dir).find((file) => file.startsWith('region_forms'));
        const asset = readFileSync(path);
        assert.ok(asset.equals(readFileSync(path.replace('/wx/', '/tt/'))));
        const min = await p.evaluate(
            async ([src, size]) => {
                const img = new Image();
                img.src = src;
                await img.decode();
                if (img.width !== size * 4 || img.height !== size * 7) return 0;
                const g = document
                    .createElement('canvas')
                    .getContext('2d', { willReadFrequently: true });
                let min = 576;
                for (let i = 0; i < 28; i++) {
                    g.clearRect(0, 0, 24, 24);
                    g.drawImage(
                        img,
                        (i % 4) * size,
                        Math.floor(i / 4) * size,
                        size,
                        size,
                        0,
                        0,
                        24,
                        24,
                    );
                    min = Math.min(
                        min,
                        g
                            .getImageData(0, 0, 24, 24)
                            .data.filter((a, k) => k % 4 === 3 && a > 120)
                            .length,
                    );
                }
                return min;
            },
            ['data:image/webp;base64,' + asset.toString('base64'), size],
        );
        assert.ok(min > 45);
        console.log(size, asset.length, min);
    }
    console.log('地域试玩与双端 28 帧基础、高清图集通过');
} finally {
    await browser.close();
}
