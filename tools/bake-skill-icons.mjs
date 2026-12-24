// 默认处理 SK01，第二个参数传 SK02 时使用 2×2 的独立原稿。
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
const source = await readFile(process.argv[2] || 'docs/art/sk01/icons_r1.png');
const extra = process.argv[3] === 'SK02';
const names = extra ? ['glacier','volta','blaze','twin'] : [
    'wind',
    'fire',
    'moon',
    'ember',
    'star',
    'frost',
    'bolt',
    'lotus',
];
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const cells = await page.evaluate(
        async ({url,columns}) => {
            const sheet = new Image();
            sheet.src = url;
            await sheet.decode();
            const sw = sheet.width / columns,
                sh = sheet.height / 2;
            if (Math.abs(sw - sh) > 2) throw Error('请核对图标原稿比例');
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 96;
            const g = canvas.getContext('2d');
            g.imageSmoothingQuality = 'high';
            g.beginPath();
            g.roundRect(0, 0, 96, 96, 24);
            g.clip();
            return Array.from({ length: columns * 2 }, (_, i) => {
                g.clearRect(0, 0, 96, 96);
                g.drawImage(
                    sheet,
                    (i % columns) * sw,
                    Math.floor(i / columns) * sh,
                    sw,
                    sh,
                    0,
                    0,
                    96,
                    96,
                );
                return canvas.toDataURL('image/webp', 0.94).split(',')[1];
            });
        },
        {url:'data:image/png;base64,' + source.toString('base64'),columns:extra ? 2 : 4},
    );
    for (let i = 0; i < names.length; i++)
        await writeFile(
            'client/assets/icons/' + names[i] + '.webp',
            Buffer.from(cells[i], 'base64'),
        );
} finally {
    await browser.close();
}
