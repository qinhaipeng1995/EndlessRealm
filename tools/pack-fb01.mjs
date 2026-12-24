// FB01 营地纹理分包。与项目现有 subpackages 一样只烘焙纹理尺寸及编码，不修改原画。
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { crc32 } from 'node:zlib';
import { createHash } from 'node:crypto';
const root = 'build/hd/cdn/',
    base = 'build/subpackages/base/';
await mkdir(base, { recursive: true });
const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--disable-gpu', '--disable-background-networking'],
});
const extra = {};
try {
    const page = await browser.newPage();
    for (const [name, path, w, h, fullW, fullH] of [
        ['hazards','client/assets/hazards.png',318,314,828,818],
        ['friends', 'docs/art/fb01_b/friends.png', 324, 324, 900, 900],
        ['gate', 'docs/art/fb01/camp_r1.png', 270, 480, 780, 1386],
        ['courtyard', 'docs/art/fb01_b/courtyard.png', 270, 480, 780, 1386],
        ['biomes', 'client/mini/assets/biomes.webp', 384, 256],
        ['waymarks', 'client/mini/assets/waymarks.webp', 350, 175],
    ]) {
        const original = await readFile(path);
        const [low, high, width, height] = await page.evaluate(
            async ({ url, w, h, fullW, fullH }) => {
                const im = new Image();
                im.src = url;
                await im.decode();
                function pack(x, y, q) {
                    const c = document.createElement('canvas');
                    c.width = x;
                    c.height = y;
                    const ctx = c.getContext('2d');
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(im, 0, 0, x, y);
                    return c.toDataURL('image/webp', q).split(',')[1];
                }
                return [
                    pack(w, h, 0.6),
                    fullW ? pack(fullW, fullH, 0.94) : null,
                    fullW || im.width,
                    fullH || im.height,
                ];
            },
            {
                url:
                    'data:image/' +
                    path.split('.').pop() +
                    ';base64,' +
                    original.toString('base64'),
                w,
                h,
                fullW,
                fullH,
            },
        );
        const bytes = high ? Buffer.from(high, 'base64') : original;
        const file =
            name + '_' + createHash('sha256').update(bytes).digest('hex').slice(0, 16) + '.webp';
        extra[name] = { path: file, bytes: bytes.length, crc: crc32(bytes), w: width, h: height };
        await writeFile(base + name + '.webp', Buffer.from(low, 'base64'));
        await writeFile(root + file, bytes);
        console.log(name, Buffer.from(low, 'base64').length, bytes.length);
    }
    await writeFile(root + 'fb01.json', JSON.stringify(extra, null, 4) + '\n');
} finally {
    await browser.close();
}
