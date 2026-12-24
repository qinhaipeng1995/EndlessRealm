// 从批准的透明母图直接烘焙，整张审稿截图不入包。
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { crc32 } from 'node:zlib';

const source = process.argv[2] ?? 'docs/art/eb02/attack_r1.png';
const dir = 'build/hd/cdn/';
const files = JSON.parse(await readFile(dir + 'manifest.json', 'utf8'));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const encoded = await page.evaluate(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const c = document.createElement('canvas');
        c.width = c.height = 504;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(image, 0, 0, 504, 504);
        return c.toDataURL('image/webp', .92).split(',')[1];
    }, 'data:image/png;base64,' + await readFile(source, 'base64'));
    const data = Buffer.from(encoded, 'base64');
    const path = 'enemy_fx_' + createHash('sha256').update(data).digest('hex').slice(0, 16) + '.webp';
    files.enemy_fx = { path, bytes: data.length, crc: crc32(data), w: 504, h: 504 };
    for (const target of [dir + path, 'client/assets/enemy_fx.webp', 'client/mini/assets/enemy_fx.webp'])
        await writeFile(target, data);
    await writeFile(dir + 'manifest.json', JSON.stringify(files, null, 4) + '\n');
    console.log(files.enemy_fx);
} finally {
    await browser.close();
}
