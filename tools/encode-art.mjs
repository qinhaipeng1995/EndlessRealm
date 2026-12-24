// PNG 保留原始布局。新生态图集按显示尺寸生成轻量 WebP，运行时按原图坐标取样。
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const names = [
    'waymarks',
    'biomes',
    // 首领与精英使用 tools/bake-jv06.mjs 的透明分格。
    'bridge',
    'brook',
    'camp',
    'creatures',
    'flora',
    'hero',
    'hero_moves',
    'jelly_faces',
    'mage',
    'meadow',
    'turf',
];
const selected = process.argv.slice(2);
for (const name of selected)
    assert.ok(names.includes(name), '未登记图集 ' + name);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
let original = 0,
    total = 0;
try {
    const page = await browser.newPage();
    for (const name of selected.length ? selected : names) {
        // JV04 的透明原稿按动作分格。旧版 PNG 不能恢复这些格子。
        if (['creatures','jelly_faces'].includes(name)) {
            console.log(name, '由 tools/pack-jv04.mjs 单独打包');
            continue;
        }
        const path = 'client/assets/' + name;
        const source = await readFile(path + '.png');
        const { webp, alphaDiff, meanDiff } = await page.evaluate(
            async ({ data, scale }) => {
                async function decode(src) {
                    const image = new Image();
                    image.src = src;
                    await image.decode();
                    return image;
                }
                const img = await decode(data);
                const canvas = document.createElement('canvas');
                const w = (canvas.width = Math.round(img.naturalWidth * scale)),
                    h = (canvas.height = Math.round(img.naturalHeight * scale));
                const g = canvas.getContext('2d', { willReadFrequently: true });
                g.imageSmoothingQuality = 'high';
                g.drawImage(img, 0, 0, w, h);
                const webp = canvas.toDataURL('image/webp', 0.94);
                const dest = await decode(webp);
                if (dest.naturalWidth !== w || dest.naturalHeight !== h)
                    throw Error('尺寸错误');
                const original = g.getImageData(0, 0, w, h).data;
                g.clearRect(0, 0, w, h);
                g.drawImage(dest, 0, 0);
                const output = g.getImageData(0, 0, w, h).data;
                let alphaDiff = 0,
                    diff = 0,
                    sum = 0;
                for (let i = 0; i < output.length; i += 4) {
                    const a = original[i + 3];
                    if (a !== output[i + 3]) alphaDiff++;
                    for (let j = 0; j < 3; j++)
                        diff += Math.abs(output[i + j] - original[i + j]) * a;
                    sum += a;
                }
                return { webp, alphaDiff, meanDiff: diff / (3 * sum) };
            },
            {
                data: 'data:image/png;base64,' + source.toString('base64'),
                scale:
                    name === 'biomes' ? 0.5 : name === 'waymarks' ? 0.375 : 1,
            },
        );
        assert.ok(webp.startsWith('data:image/webp;base64,'));
        assert.equal(alphaDiff, 0);
        assert.ok(meanDiff < 5, name + ' 误差 ' + meanDiff);
        const packed = Buffer.from(webp.split(',')[1], 'base64');
        await writeFile(path + '.webp', packed);
        original += source.length;
        total += packed.length;
        console.log(name, source.length, packed.length, meanDiff.toFixed(2));
    }
    console.log({ original, total });
} finally {
    await browser.close();
}
