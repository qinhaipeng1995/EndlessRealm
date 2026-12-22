import { chromium } from 'playwright-core';
import { readFile, mkdir, writeFile, readdir, stat } from 'node:fs/promises';
import { crc32 } from 'node:zlib';
import { createHash } from 'node:crypto';

export const ROOT = 'build/subpackages';
const GROUPS = {
    heroes: ['hero_moves', 'hero_states', 'mage'],
    monsters: [
        'creatures',
        'bosses',
        'creature_states',
        'boss_states',
        'region_forms',
    ],
    terrain: ['turf', 'bridge', 'flora'],
    wardrobe: ['wardrobe_garden', 'wardrobe_items'],
    guide: ['guide_book'],
};
export const MUSIC = ['bgfieldb', 'bgfieldc', 'bgfieldd', 'bgcamp', 'bgboss'];
export const PACKAGES = [...Object.keys(GROUPS), 'music'].map((name) => ({
    name,
    root: 'packs/' + name + '/',
}));
export function soundPath(path) {
    return MUSIC.includes(path.slice(7, -4)) ? 'packs/music/' + path : path;
}

export async function prepare(files, reuse) {
    const dir = ROOT + '/qiniu/';
    await mkdir(dir, { recursive: true });
    await mkdir(ROOT + '/base', { recursive: true });
    const small = {};
    const browser = reuse
        ? null
        : await chromium.launch({ channel: 'msedge', headless: true });
    try {
        const page = await browser?.newPage();
        for (const [group, names] of Object.entries(GROUPS)) {
            for (const name of names) {
                const f = files[name];
                // 旧版十三图清单由主包独立提供地域图。
                if (name === 'region_forms' && !f) continue;
                const bytes = await readFile('build/hd/cdn/' + f.path);
                if (
                    bytes.length !== f.bytes ||
                    crc32(bytes) !== f.crc ||
                    f.path !==
                        name +
                            '_' +
                            createHash('sha256')
                                .update(bytes)
                                .digest('hex')
                                .slice(0, 16) +
                            '.webp'
                )
                    throw Error(name);
                await writeFile(dir + f.path, bytes);
                f.group = group;
                const path = ROOT + '/base/' + name + '.webp';
                if (page) {
                    const data = await page.evaluate(
                        async ({ name, url }) => {
                            const image = new Image();
                            image.src = url;
                            await image.decode();
                            const c = document.createElement('canvas');
                            // 保证帧宽高为整数，书页沿用原始 960:1330 比例。
                            const sizes = {
                                hero_moves: [640, 320],
                                mage: [640, 320],
                                hero_states: [480, 320],
                                bosses: [400, 200],
                                boss_states: [360, 360],
                                creatures: [360, 240],
                                creature_states: [360, 480],
                                region_forms: [480, 840],
                                flora: [450, 450],
                                guide_book: [672, 931],
                                wardrobe_items: [300, 360],
                                wardrobe_garden: [450, 800],
                                turf: [384, 384],
                                bridge: [256, 170],
                            };
                            [c.width, c.height] = sizes[name];
                            const g = c.getContext('2d');
                            g.imageSmoothingQuality = 'high';
                            g.drawImage(image, 0, 0, c.width, c.height);
                            return c
                                .toDataURL('image/webp', 0.73)
                                .split(',')[1];
                        },
                        {
                            name,
                            url:
                                'data:image/webp;base64,' +
                                bytes.toString('base64'),
                        },
                    );
                    await writeFile(path, Buffer.from(data, 'base64'));
                }
                small[name] = await readFile(path);
            }
        }
    } finally {
        await browser?.close();
    }
    await writeFile(
        dir + 'manifest.json',
        JSON.stringify(files, null, 4) + '\n',
    );
    return small;
}
export async function writePacks(dir, files) {
    for (const pack of PACKAGES) {
        await mkdir(dir + '/' + pack.root + 'assets', { recursive: true });
        await writeFile(dir + '/' + pack.root + 'game.js', "'use strict';\n");
    }
    for (const f of Object.values(files))
        await writeFile(
            dir + '/packs/' + f.group + '/assets/' + f.path,
            await readFile(ROOT + '/qiniu/' + f.path),
        );
}
export async function measure(dir) {
    const sizes = { main: 0 };
    for (const path of await readdir(dir, { recursive: true })) {
        const info = await stat(dir + '/' + path);
        if (!info.isFile()) continue;
        const parts = path.replaceAll('\\', '/').split('/');
        const key = parts[0] === 'packs' ? parts[1] : 'main';
        sizes[key] = (sizes[key] || 0) + info.size;
    }
    const total = Object.values(sizes).reduce((a, b) => a + b, 0);
    console.log(dir, sizes, total);
    if (sizes.main >= 3000000 || total > 20000000) throw Error('超出分包预算');
    await writeFile(
        dir + '-sizes.json',
        JSON.stringify({ ...sizes, total }, null, 4) + '\n',
    );
}
