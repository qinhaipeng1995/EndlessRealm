import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';

const hd = process.argv.includes('--hd');
const browser = await chromium.launch({ channel: 'msedge' });
try {
    const page = await browser.newPage();
    for (const name of ['wardrobe_garden', 'wardrobe_items']) {
        if (process.argv.includes('--garden') && name !== 'wardrobe_garden') continue;
        const source = name === 'wardrobe_garden' ? 'wardrobe_jade_garden' : name;
        const src = (await readFile('docs/art/' + source + '.png')).toString(
            'base64',
        );
        const result = await page.evaluate(
            async ({ src, name, hd }) => {
                const image = new Image();
                image.src = 'data:image/png;base64,' + src;
                await image.decode();
                const c = document.createElement('canvas');
                const g = c.getContext('2d');
                if (name === 'wardrobe_garden') {
                    c.width = hd ? 941 : 600;
                    c.height = hd ? 1672 : 1066;
                    g.drawImage(image, 0, 0, c.width, c.height);
                } else {
                    c.width = hd ? 800 : 400;
                    c.height = hd ? 960 : 480;
                    if (hd) g.scale(2, 2);
                    const xs = [16, 241, 455, 684, 911, 1138],
                        ys = [23, 247, 457, 685, 891, 1113, 1345];
                    const scale = image.width / 1144;
                    for (let i = 0; i < 30; i++) {
                        const x = i % 5,
                            y = Math.floor(i / 5);
                        const w = xs[x + 1] - xs[x],
                            h = ys[y + 1] - ys[y];
                        g.drawImage(
                            image,
                            xs[x] * scale,
                            ys[y] * scale,
                            w * scale,
                            h * scale,
                            x * 80 + 2,
                            y * 80 + 2,
                            76,
                            76,
                        );
                    }
                }
                return c.toDataURL('image/webp', hd ? 0.94 : 0.82).split(',')[1];
            },
            { src, name, hd },
        );
        const bytes = Buffer.from(result, 'base64');
        for (const dir of hd ? ['build/hd/raw'] : ['client/assets', 'client/mini/assets'])
            await writeFile(dir + '/' + name + '.webp', bytes);
        console.log(name, bytes.length);
    }
} finally {
    await browser.close();
}
