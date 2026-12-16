import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const src =
        'data:image/png;base64,' +
        (await readFile('docs/art/map_sprites.png')).toString('base64');
    const result = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = c.height = 512;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, 512, 512);
        const pixels = g.getImageData(0, 0, 512, 512),
            d = pixels.data;
        {
            for (let i = 0; i < d.length; i += 4) {
                const x = (i / 4) % 512,
                    y = Math.floor(i / 2048);
                const v = Math.min(d[i], d[i + 1], d[i + 2]);
                if (y >= 384 && x < 128)
                    d[i + 3] *= Math.min(1, Math.max(0, (238 - v) / 15));
                else if (v > 180)
                    d[i + 3] *= Math.min(1, Math.max(0, (218 - v) / 38));
                if (x >= 384 && y >= 384 && Math.hypot(x - 448, y - 448) > 51)
                    d[i + 3] = 0;
            }
        }
        g.putImageData(pixels, 0, 0);
        const out = document.createElement('canvas');
        out.width = out.height = 256;
        const ctx = out.getContext('2d');
        ctx.drawImage(c, 0, 0, 256, 256);
        const packed = ctx.getImageData(0, 0, 256, 256);
        for (let i = 3; i < packed.data.length; i += 4)
            packed.data[i] = Math.round(packed.data[i] / 51) * 51;
        ctx.putImageData(packed, 0, 0);
        return out.toDataURL('image/webp', 0.8).split(',')[1];
    }, src);
    for (const dir of ['client/assets', 'client/mini/assets'])
        await writeFile(
            dir + '/map_sprites.webp',
            Buffer.from(result, 'base64'),
        );
} finally {
    await browser.close();
}
