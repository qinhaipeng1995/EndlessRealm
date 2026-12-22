import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'build/guide_split/build';
const file = (...parts) => readFileSync(join(root, ...parts));
const hd = JSON.parse(file('hd/cdn/manifest.json')).guide_book;
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage();
    for (const platform of ['wx', 'tt']) {
        const pack = 'mini/' + platform;
        const groups = JSON.parse(file(pack, 'game.json')).subPackages;
        const dir = groups.find((group) => group.name === 'guide').root;
        for (const [name, actual, expected] of [
            [
                '基础',
                file(pack, 'assets/guide_book.webp'),
                file('subpackages/base/guide_book.webp'),
            ],
            [
                '高清',
                file(pack, dir, 'assets', hd.path),
                file('hd/raw/guide_book.webp'),
            ],
        ]) {
            assert.ok(actual.equals(expected));
            const pixels = await p.evaluate(
                async (src) => {
                    const img = new Image();
                    img.src = src;
                    await img.decode();
                    const c = document.createElement('canvas');
                    c.width = 32;
                    c.height = 32;
                    const g = c.getContext('2d');
                    const scale = img.width / 960;
                    return [320, 452].map((x) => {
                        g.clearRect(0, 0, 32, 32);
                        g.drawImage(
                            img,
                            x * scale,
                            1200 * scale,
                            130 * scale,
                            130 * scale,
                            0,
                            0,
                            32,
                            32,
                        );
                        const data = g.getImageData(0, 0, 32, 32).data;
                        let solid = 0,
                            green = 0,
                            purple = 0;
                        for (let i = 0; i < data.length; i += 4) {
                            if (data[i + 3] < 220) continue;
                            solid++;
                            if (data[i + 1] > data[i + 2] + 20) green++;
                            if (data[i + 2] > data[i + 1] + 20) purple++;
                        }
                        return { solid, green, purple };
                    });
                },
                'data:image/webp;base64,' + actual.toString('base64'),
            );
            console.log(platform, name, pixels);
            assert.ok(
                pixels.every((x) => x.solid > 900),
                '图块透明或缺失',
            );
            assert.ok(
                pixels[0].green > pixels[1].green &&
                    pixels[1].purple > pixels[0].purple,
                '豆荚与蝙蝠图块顺序异常',
            );
        }
    }
} finally {
    await browser.close();
}
