import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';

// 网页保留双倍尺寸。小游戏单格绘制宽 47，主包版本压缩透明通道。
const source = process.argv[2] ?? 'docs/art/sc01/badges_r1.png';
const png = await readFile(source, 'base64');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage();
    const [web, mini] = await p.evaluate(async bytes => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + bytes;
        await img.decode();
        if (img.width !== 3 * img.height) throw Error('需要横排三格徽章');
        const sheet = document.createElement('canvas');
        return [112, 72].map(size => {
            sheet.width = size * 3;
            sheet.height = size;
            const ctx = sheet.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, sheet.width, size);
            if (size === 72) {
                const a = ctx.getImageData(0, 0, sheet.width, size);
                for (let i = 3; i < a.data.length; i += 4)
                    a.data[i] = Math.round(a.data[i] / 17) * 17;
                ctx.putImageData(a, 0, 0);
            }
            return sheet.toDataURL('image/webp', size === 72 ? 0.68 : 0.91);
        });
    }, png);
    for (const [dir, data] of [['client/assets/', web], ['client/mini/assets/', mini]]) {
        if (!data.startsWith('data:image/webp;')) throw Error('需要 WebP 支持');
        const bytes = Buffer.from(data.split(',')[1], 'base64');
        await writeFile(dir + 'skill_badges.webp', bytes);
        console.log(dir + 'skill_badges.webp', bytes.length);
    }
} finally {
    await browser.close();
}
