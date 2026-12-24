import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
const src = await readFile(process.argv[2] || 'docs/art/ad01/crests_r1.png');
const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--disable-gpu'],
});
try {
    const page = await browser.newPage();
    const url = await page.evaluate(
        async (data) => {
            const im = new Image();
            im.src = data;
            await im.decode();
            const canvas = document.createElement('canvas');
            canvas.width = 864;
            canvas.height = 576;
            const g = canvas.getContext('2d');
            g.imageSmoothingQuality = 'high';
            g.drawImage(im, 0, 0, 864, 576);
            return canvas.toDataURL('image/webp', 0.92);
        },
        'data:image/png;base64,' + src.toString('base64'),
    );
    if (!url.startsWith('data:image/webp;')) throw Error('webp');
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    await writeFile('client/assets/gifts.webp', bytes);
    console.log('AD01 webp', bytes.length);
} finally {
    await browser.close();
}
