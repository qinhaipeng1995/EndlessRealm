import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';

// 56 设计像素，覆盖小游戏 2 倍像素密度，首屏无需高清包。
const src = await readFile('docs/art/map_button_v1.png', 'base64');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const data = await page.evaluate(async (src) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + src;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 112;
        const g = canvas.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.beginPath();
        g.roundRect(2, 2, 108, 108, 31);
        g.clip();
        g.fillStyle = '#0c7469';
        g.fillRect(0, 0, 112, 112);
        g.drawImage(image, 0, 0, 112, 112);
        return canvas.toDataURL('image/webp', 0.79).split(',')[1];
    }, src);
    const bytes = Buffer.from(data, 'base64');
    for (const dir of ['client/mini/assets', 'client/assets'])
        await writeFile(dir + '/map_button.webp', bytes);
    console.log('map_button.webp', bytes.length);
} finally {
    await browser.close();
}
