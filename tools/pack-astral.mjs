// R1 transparent art, packed once. The two source PNGs stay out of runtime packages.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
const sources = resolve(process.argv[2] || 'docs/art/jv08/source');
const input = await Promise.all(
    ['beasts', 'magic'].map(
        async (n) =>
            'data:image/png;base64,' +
            (await readFile(resolve(sources, n + '.png'))).toString('base64'),
    ),
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const output = await page.evaluate(async (urls) => {
        const [pet, fx] = await Promise.all(
            urls.map(async (url) => {
                const im = new Image();
                im.src = url;
                await im.decode();
                return im;
            }),
        );
        if (pet.width !== 1774 || pet.height !== 887 || fx.width !== 1254 || fx.height !== 1254)
            throw Error('wrong R1 masters');
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 256;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(pet, 140, 103, 656, 666, 0, 0, 152, 154);
        g.drawImage(pet, 832, 107, 922, 664, 156, 0, 214, 154);
        g.drawImage(fx, 110, 49, 490, 521, 374, 0, 136, 146);
        g.drawImage(fx, 830, 16, 210, 562, 0, 160, 36, 96);
        g.drawImage(fx, 200, 615, 250, 592, 40, 160, 41, 96);
        g.drawImage(fx, 672, 677, 523, 501, 86, 160, 96, 94);
        // Small baked additive sprites avoid new gradients or shadow blur in particle loops.
        for (const [i, color] of [
            '#ff853a',
            '#1df1dc',
            '#86cfff',
            '#db9aff',
            '#ffe390',
        ].entries()) {
            const x = 218 + i * 65,
                y = 208;
            const r = g.createRadialGradient(x, y, 0, x, y, 32);
            r.addColorStop(0, '#fffcdcdd');
            r.addColorStop(0.38, color + 'ac');
            r.addColorStop(1, color + '00');
            g.fillStyle = r;
            g.fillRect(x - 32, y - 32, 64, 64);
        }
        return c.toDataURL('image/webp', 0.94);
    }, input);
    if (!output.startsWith('data:image/webp;')) throw Error('webp not supported');
    const buf = Buffer.from(output.split(',')[1], 'base64');
    await writeFile('client/assets/astral.webp', buf);
    console.log('astral.webp 512 x 256', buf.length);
} finally {
    await browser.close();
}
