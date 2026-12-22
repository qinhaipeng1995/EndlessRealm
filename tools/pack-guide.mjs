import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';

// 四张独立怪物原画与原书框。数值、选中态与图鉴文案在游戏中绘制。
const inputs = [
    'monster_common',
    'monster_region',
    'monster_moves',
    'elite_guide_concept',
    'monster_ranged',
].map(
    (name) =>
        'data:image/png;base64,' +
        readFileSync('docs/art/' + name + '.png').toString('base64'),
);
const hd = process.argv.includes('--hd');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const data = await (
        await browser.newPage()
    ).evaluate(async ({ inputs, hd }) => {
        const sheets = await Promise.all(
            inputs.map(async (src) => {
                const img = new Image();
                img.src = src;
                await img.decode();
                return img;
            }),
        );
        const canvas = document.createElement('canvas');
        canvas.width = hd ? 1728 : 864;
        canvas.height = hd ? 2394 : 1197;
        const g = canvas.getContext('2d');
        g.scale(hd ? 1.8 : 0.9, hd ? 1.8 : 0.9);
        g.imageSmoothingQuality = 'high';
        const put = (id, x, y, w, h, ...target) => {
            const img = sheets[id],
                sx = img.width / 941,
                sy = img.height / 1672;
            g.drawImage(img, x * sx, y * sy, w * sx, h * sy, ...target);
        };
        put(3, 0, 0, 941, 281, 0, 0, 940, 280);
        put(3, 0, 1450, 941, 222, 0, 280, 940, 222);
        for (const [page, img] of sheets.slice(0, 2).entries()) {
            const w = img.width / 3,
                h = img.height / 2;
            for (let i = 0; i < 6; i++) {
                const x = i % 3,
                    y = Math.floor(i / 3);
                g.drawImage(
                    img,
                    w * x + 3,
                    h * y + 3,
                    w - 6,
                    h - 6,
                    page * 480 + x * 160,
                    504 + y * 160,
                    160,
                    160,
                );
            }
        }
        const moves = sheets[2],
            w = moves.width / 2,
            h = moves.height / 3;
        for (let i = 0; i < 3; i++)
            for (const col of [0, 1])
                g.drawImage(
                    moves,
                    w * col + 3,
                    h * i + 3,
                    w - 6,
                    h - 6,
                    i * 320,
                    824 + 188 * col,
                    320,
                    188,
                );
        put(3, 110, 1290, 345, 145, 0, 1200, 306, 130);
        const ranged = sheets[4];
        const half = ranged.width / 2;
        for (let i = 0; i < 2; i++)
            g.drawImage(ranged, i * half + 2, 0, half - 4, ranged.height,
                320 + i * 132, 1200, 130, 130);
        if (hd) return canvas.toDataURL('image/webp', 0.92).split(',')[1];
        for (const q of [0.78, 0.74, 0.7, 0.66, 0.62, 0.58]) {
            const raw = canvas.toDataURL('image/webp', q).split(',')[1];
            if (raw.length * 0.75 <= 158000) return raw;
        }
        throw Error('图鉴超过 158000 字节，请检查卡片和包体');
    }, { inputs, hd });
    const bytes = Buffer.from(data, 'base64');
    writeFileSync(hd ? 'build/hd/raw/guide_book.webp' : 'client/mini/assets/guide_book.webp', bytes);
    console.log('图鉴图集', bytes.length);
} finally {
    await browser.close();
}
