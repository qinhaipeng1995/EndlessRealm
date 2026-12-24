import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import {
    ICON_NAMES,
    ICON_COLUMNS,
    ICON_CELL,
    ICON_INSET,
} from '../client/mini/icon.ts';

assert.equal(new Set(ICON_NAMES).size, ICON_NAMES.length);
const sources = await Promise.all(
    ICON_NAMES.map(async (name) => {
        const dir = 'client/assets/icons/' + name;
        if (['wind','fire','moon','ember','star','frost','bolt','lotus','glacier','volta','blaze','twin'].includes(name))
            return 'data:image/webp;base64,' + (await readFile(dir + '.webp')).toString('base64');
        const file = await readFile(dir + '.svg');
        return 'data:image/svg+xml;base64,' + file.toString('base64');
    }),
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const url = await page.evaluate(
        async ({ sources, columns, cell, inset }) => {
            const canvas = document.createElement('canvas');
            canvas.width = columns * cell;
            canvas.height = Math.ceil(sources.length / columns) * cell;
            const g = canvas.getContext('2d', { willReadFrequently: true });
            const size = cell - inset * 2;
            for (const [index, src] of sources.entries()) {
                const img = new Image();
                img.src = src;
                await img.decode();
                const x = (index % columns) * cell + inset;
                const y = Math.floor(index / columns) * cell + inset;
                g.drawImage(img, x, y, size, size);
            }
            const encoded = canvas.toDataURL('image/webp', 0.78);
            const decoded = new Image();
            decoded.src = encoded;
            await decoded.decode();
            g.clearRect(0, 0, canvas.width, canvas.height);
            g.drawImage(decoded, 0, 0);
            for (const index of sources.keys()) {
                const x = (index % columns) * cell;
                const y = Math.floor(index / columns) * cell;
                const pixels = g.getImageData(x, y, cell, cell).data;
                let visible = 0;
                for (let n = 3; n < pixels.length; n += 4) {
                    if (pixels[n] > 127) visible++;
                }
                if (visible < 100) throw Error('图标为空，序号 ' + index);
            }
            return encoded;
        },
        { sources, columns: ICON_COLUMNS, cell: ICON_CELL, inset: ICON_INSET },
    );
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    await mkdir('client/mini/assets', { recursive: true });
    await writeFile('client/mini/assets/gear.webp', bytes);
    console.log('图标已验证', sources.length, '图集字节', bytes.length);
} finally {
    await browser.close();
}
