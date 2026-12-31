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
        'enemy_fx',
    ],
    terrain: ['turf', 'bridge', 'flora','gate','courtyard','biomes','waymarks','hazards'],
    wardrobe: ['wardrobe_garden', 'wardrobe_items','friends'],
    guide: ['guide_book'],
};
export const MUSIC = ['bgfieldb', 'bgfieldc', 'bgfieldd', 'bgcamp', 'bgboss', 'breeze'];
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
                if (name === 'mage') {
                    // JV03 两档的武器、动作及靴子裁切相同，不能再按旧八格缩放。
                    const bytes = await readFile('client/assets/casters.webp');
                    const path = 'mage_' + createHash('sha256').update(bytes).digest('hex').slice(0,16) + '.webp';
                    files.mage = {path, bytes:bytes.length, crc:crc32(bytes), w:2400, h:720, group};
                    small.mage = await readFile('client/assets/casters_base.webp');
                    await writeFile('build/hd/cdn/'+path, bytes);
                    await writeFile(dir+path, bytes);
                    await writeFile(ROOT+'/base/mage.webp', small.mage);
                    continue;
                }
                const f = files[name];
                // 旧版十三图清单由主包独立提供地域图。
                if ((name === 'region_forms' || name === 'enemy_fx') && !f) continue;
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
                if (name === 'region_forms') {
                    // JV05 的低清帧由原画直接采样，避免高清有损图再压一次。
                    small[name] = await readFile('client/mini/assets/region_forms.webp');
                    await writeFile(path, small[name]);
                    continue;
                }
                // JV06 两档均由 tools/bake-jv06.mjs 从原稿一次采样生成。
                if (page && name !== 'bosses' && name !== 'boss_states') {
                    const data = await page.evaluate(
                        async ({ name, url }) => {
                            const image = new Image();
                            image.src = url;
                            await image.decode();
                            const c = document.createElement('canvas');
                            // 保证帧宽高为整数，书页沿用原始 960:1330 比例。
                            const sizes = {
                                friends:[324,324], gate:[270,480],courtyard:[270,480],biomes:[384,256],waymarks:[350,175],hazards:[318,314],
                                hero_moves: [640, 320],
                                mage: [640, 320],
                                hero_states: [480, 320],
                                bosses: [324, 216],
                                boss_states: [324, 324],
                                creatures: [360, 240],
                                creature_states: [360, 480],
                                enemy_fx: [162, 162],
                                flora: [390, 390],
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
                            if (name === 'enemy_fx') {
                                // 54 像素小帧的辉光分级，避免透明背景噪点占满基础图。
                                const pixels = g.getImageData(0, 0, c.width, c.height);
                                for (let i = 3; i < pixels.data.length; i += 4)
                                    pixels.data[i] = 17 * Math.round(pixels.data[i] / 17);
                                g.putImageData(pixels, 0, 0);
                            }
                            return c
                                .toDataURL('image/webp', name === 'hero_moves' ? 0.53 : ['guide_book','flora','creature_states','wardrobe_garden'].includes(name) ? 0.46 : 0.61)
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
    // 仅高清战斗使用，主包继续用 hero_moves 和 hero_states。
    const astral = await readFile('client/assets/astral.webp');
    const fxPath = 'astral_' + createHash('sha256').update(astral).digest('hex').slice(0,16) + '.webp';
    files.astral = {path:fxPath, bytes:astral.length, crc:crc32(astral), w:512, h:256, group:'heroes'};
    await writeFile(dir + fxPath, astral);
    await writeFile('build/hd/cdn/' + fxPath, astral);
    const cloth = await readFile('client/assets/cloth_fit.webp');
    const plate = 'cloth_fit_' + createHash('sha256').update(cloth).digest('hex').slice(0,16) + '.webp';
    files.cloth_fit = {path:plate, bytes:cloth.length, crc:crc32(cloth), w:864, h:864, group:'wardrobe'};
    await writeFile(dir + plate, cloth);
    await writeFile('build/hd/cdn/' + plate, cloth);
    const jade = await readFile('client/assets/jade.webp');
    const path = 'jade_' + createHash('sha256').update(jade).digest('hex').slice(0,16) + '.webp';
    files.jade = {path, bytes:jade.length, crc:crc32(jade), w:2304, h:1368, group:'heroes'};
    // JV02 供战斗、选角和试衣复用，借用图鉴包的空间，给英雄和衣装包留出余量。
    const v = await readFile('client/assets/vanguard.webp');
    const asset = 'vanguard_' + createHash('sha256').update(v).digest('hex').slice(0,16) + '.webp';
    files.vanguard = {path:asset, bytes:v.length, crc:crc32(v), w:1280, h:1776, group:'guide'};
    const rage=await readFile('client/assets/rage.webp');
    const motion='rage_'+createHash('sha256').update(rage).digest('hex').slice(0,16)+'.webp';
    files.rage={path:motion,bytes:rage.length,crc:crc32(rage),w:2048,h:1292,group:'monsters'};
    await writeFile(dir+motion,rage);
    await writeFile('build/hd/cdn/'+motion,rage);
    await writeFile(dir + asset, v);
    await writeFile('build/hd/cdn/' + asset, v);
    await writeFile(dir + path, jade);
    await writeFile('build/hd/cdn/' + path, jade);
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
    await writeFile(
        dir + '-sizes.json',
        JSON.stringify({ ...sizes, total }, null, 4) + '\n',
    );
    // 微信小游戏主包上限 4MB，总包 20MB；两者超限直接失败。
    if (sizes.main >= 4 * 1024 * 1024 || total > 20000000)
        throw Error(
            '超出微信小游戏包体上限：主包 ' +
                sizes.main +
                ' / 总包 ' +
                total,
        );
    // 项目目标为主包小于 3,000,000 字节，只告警，避免不同编码器输出差异阻断出包。
    if (sizes.main >= 3000000)
        console.warn(
            '主包 ' +
                sizes.main +
                ' 超过项目目标 3,000,000，距微信上限余 ' +
                (4 * 1024 * 1024 - sizes.main) +
                ' 字节',
        );
}
