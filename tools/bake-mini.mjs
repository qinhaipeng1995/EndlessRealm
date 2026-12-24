// 从已有图集烘焙小游戏纹理。离线完成缩放和透明边缘，手机不需要离屏画布。
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';
import { BIOMES } from '../shared/world.ts';
import { build } from 'esbuild';
const hd = process.argv.includes('--hd');
const dir = hd ? 'build/hd/raw/' : 'client/mini/assets/';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    for (const name of MINI.assets) {
        if (name === 'bosses' || name === 'boss_states') continue; // tools/bake-jv06.mjs
        if (
            // 地域双档由 tools/bake-jv05.mjs 分别从原稿生成。
            ['gear', 'ruin', 'land', 'spring', 'chests', 'headwater', 'region_forms'].includes(
                name,
            )
        )
            continue;
        if (process.argv.length > 2 && !process.argv.slice(2).includes(name))
            continue;
        // JV04 画幅和分格已更新。直接复用同批次两档图，避免按旧三格裁剪。
        if (['creatures','creature_states','ranged','jelly_faces'].includes(name)) {
            if (hd) {
                const spec = JSON.parse(await readFile('build/hd/cdn/manifest.json','utf8'))[name];
                const src = spec?.path ? 'build/hd/cdn/' + spec.path : 'client/assets/' + name + '.webp';
                await writeFile(dir + name + '.webp',await readFile(src));
            }
            console.log(name, '由 tools/pack-jv04.mjs 单独打包');
            continue;
        }
        const stateSheet = name.endsWith('_states');
        const input = await readFile(
            stateSheet
                ? 'docs/art/' + name + '.png'
                : 'client/assets/' + name + '.webp',
        );
        const url = await page.evaluate(
            async ({ name, data, hd }) => {
                const img = new Image();
                img.src = data;
                await img.decode();
                const sizes = {
                    meadow: 850,
                    hero: 288,
                    hero_moves: 1024,
                    hero_states: 768,
                    mage: 1024,
                    creatures: 576,
                    creature_states: 576,
                    bridge: 320,
                    turf: 512,
                    camp: 512,
                    biomes: 960,
                    waymarks: 960,
                };
                const c = document.createElement('canvas');
                const w = (c.width =
                    name === 'flora'
                        ? 720
                        : name === 'brook'
                          ? 256
                          : name === 'jelly_faces'
                            ? 576
                            : Math.min(img.width, sizes[name] ?? img.width));
                const h = (c.height =
                    name === 'flora'
                        ? 720
                        : name === 'brook'
                          ? 288
                          : name === 'jelly_faces'
                            ? 174
                            : Math.round((w * img.height) / img.width));
                const g = c.getContext('2d');
                g.imageSmoothingQuality = 'high';
                if (hd) {
                    const factor = name === 'flora' ? 1.25 : ['creature_states', 'mage', 'hero_moves'].includes(name) ? 1.5 : 2;
                    c.width = w * factor;
                    c.height = h * factor;
                    g.scale(factor, factor);
                    g.imageSmoothingQuality = 'high';
                }
                if (name === 'creature_states') {
                    if (img.width !== 1086 || img.height !== 1448)
                        throw Error('怪物图集尺寸不符');
                    // 各行手工留出透明隔离带，保留原图宽高比。
                    const rows = [
                              [0, 356, 347, 706],
                              [358, 719, 347, 710],
                              [726, 1072, 352, 722],
                              [1074, 1448, 352, 702],
                          ];
                    for (const [row, [top, bottom, x1, x2]] of rows.entries()) {
                        const edges = [0, x1, x2, img.width];
                        for (let col = 0; col < 3; col++) {
                            const sw = edges[col + 1] - edges[col],
                                sh = bottom - top;
                            const k = 184 / Math.max(sw, sh);
                            const x = col * 192,
                                y = row * 192;
                            g.drawImage(
                                img,
                                edges[col],
                                top,
                                sw,
                                sh,
                                x + 96 - (sw * k) / 2,
                                y + 96 - (sh * k) / 2,
                                sw * k,
                                sh * k,
                            );
                            const factor = c.width / w;
                            const pixels = g.getImageData(x * factor, y * factor, 192 * factor, 192 * factor).data;
                            let count = 0;
                            for (let i = 3; i < pixels.length; i += 4)
                                if (pixels[i] > 127) count++;
                            count /= factor ** 2;
                            if (count < 8500 || count > 31000)
                                throw Error(
                                    '怪物格透明异常 ' + row + ',' + col,
                                );
                        }
                    }
                } else if (name === 'hero_states') {
                    if (img.width !== 1536 || img.height !== 1024)
                        throw Error('角色图集尺寸不匹配');
                    g.drawImage(img, 0, 0, w, h);
                    for (let i = 0; !hd && i < 6; i++) {
                        const rgba = g.getImageData(
                            (i % 3) * 256,
                            Math.floor(i / 3) * 256,
                            256,
                            256,
                        ).data;
                        let opaque = 0;
                        for (let j = 0; j < 65536; j++) {
                            if (rgba[j * 4 + 3] < 128) continue;
                            if (
                                j % 256 === 0 ||
                                j % 256 === 255 ||
                                j < 256 ||
                                j >= 65280
                            )
                                throw Error('角色跨格 ' + i);
                            opaque++;
                        }
                        if (opaque < 13000 || opaque > 50000)
                            throw Error('角色透明通道异常 ' + i);
                    }
                } else if (name === 'flora') {
                    const crops = [
                        [50, 77, 330, 295],
                        [460, 76, 330, 301],
                        [870, 123, 331, 239],
                        [49, 438, 330, 347],
                        [450, 493, 354, 285],
                        [875, 446, 325, 332],
                        [69, 852, 304, 328],
                        [447, 854, 367, 329],
                        [880, 842, 305, 340],
                    ];
                    crops.forEach(([x, y, a, b], i) =>
                        g.drawImage(
                            img,
                            x,
                            y,
                            a,
                            b,
                            (i % 3) * 240,
                            Math.floor(i / 3) * 240,
                            240,
                            240,
                        ),
                    );
                } else if (name === 'jelly_faces') {
                    [72, 780, 1500].forEach((x, i) =>
                        g.drawImage(img, x, 70, 644, 580, i * 192, 0, 192, h),
                    );
                } else if (name === 'brook')
                    g.drawImage(img, 0, 0, 724, 726, 0, 0, w, h);
                else g.drawImage(img, 0, 0, w, h);
                function feather(x, y, edge) {
                    const gradient = g.createLinearGradient(0, 0, x, y);
                    gradient.addColorStop(0, 'transparent');
                    gradient.addColorStop(edge, 'black');
                    gradient.addColorStop(1 - edge, 'black');
                    gradient.addColorStop(1, 'transparent');
                    g.globalCompositeOperation = 'destination-in';
                    g.fillStyle = gradient;
                    g.fillRect(0, 0, w, h);
                }
                if (name === 'meadow') {
                    feather(w, 0, 0.079);
                    feather(0, h, 0.079);
                }
                if (name === 'brook') feather(w, 0, 0.18);
                if (name === 'turf') {
                    // 同一草地覆盖晨曦谷四周，降低黄绿色饱和度使过渡更柔和。
                    g.fillStyle = 'rgba(196,214,153,.43)';
                    g.fillRect(0, 0, w, h);
                }
                return c.toDataURL('image/webp', 0.93);
            },
            {
                name,
                hd,
                data:
                    (stateSheet
                        ? 'data:image/png;base64,'
                        : 'data:image/webp;base64,') + input.toString('base64'),
            },
        );
        const bytes = Buffer.from(url.split(',')[1], 'base64');
        if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw Error(name);
        await writeFile(dir + name + '.webp', bytes);
        console.log(name, bytes.length);
    }
    if (
        process.argv.length === 2 ||
        process.argv.some((n) => n === 'brook' || n === 'headwater')
    ) {
        const source = await readFile(dir + 'brook.webp');
        const url = await page.evaluate(
            async (src) => {
                const img = new Image();
                img.src = src;
                await img.decode();
                const canvas = document.createElement('canvas');
                canvas.width = 256;
                canvas.height = 288;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                const stream = ctx.getImageData(0, 0, 256, 288).data;
                canvas.height = 256;
                const caps = ctx.createImageData(256, 256);
                // 两处断流端的纹理纵坐标与河流镜像周期对齐。将岸边绕半圆展开，水面保持连续。
                for (let side = 0; side < 2; side++)
                    for (let v = 0; v < 128; v++)
                        for (let u = 0; u < 256; u++) {
                            const x = u - 127.5,
                                y = v + 0.5,
                                radius = Math.hypot(x, y);
                            if (radius >= 127.5) continue;
                            const edge = Math.max(
                                0,
                                Math.min(1, (radius - 44) / 28),
                            );
                            const blend = edge * edge * (3 - 2 * edge);
                            const dx =
                                x * (1 - blend) + Math.sign(x) * radius * blend;
                            const dy =
                                y * (1 - blend) +
                                Math.atan2(y, Math.abs(x)) * radius * blend;
                            const sy = side === 0 ? Math.abs(4 - dy) : 94 + dy;
                            const offset =
                                (Math.round(sy) * 256 +
                                    Math.round(127.5 + dx)) *
                                4;
                            const dest = ((side * 128 + v) * 256 + u) * 4;
                            for (let c = 0; c < 4; c++)
                                caps.data[dest + c] = stream[offset + c];
                        }
                ctx.putImageData(caps, 0, 0);
                return canvas.toDataURL('image/webp', 0.94);
            },
            'data:image/webp;base64,' + source.toString('base64'),
        );
        await writeFile(
            dir + 'headwater.webp',
            Buffer.from(url.split(',')[1], 'base64'),
        );
    }
    if (process.argv.length === 2 || process.argv.includes('land')) {
        const turf = await readFile('client/assets/turf.webp');
        const { outputFiles } = await build({
            stdin: {
                contents:
                    "export {detail} from './client/biomeGround.ts';export {terrainHash} from './shared/world.ts';",
                resolveDir: process.cwd(),
            },
            format: 'iife',
            globalName: 'groundArt',
            bundle: true,
            write: false,
        });
        await page.addScriptTag({ content: outputFiles[0].text });
        const url = await page.evaluate(
            async ({ colors, src }) => {
                const img = new Image();
                img.src = src;
                await img.decode();
                const c = document.createElement('canvas'),
                    s = 320;
                c.width = s * 3;
                c.height = s * 2;
                const g = c.getContext('2d');
                const smooth = (t) =>
                    t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
                for (const [index, color] of colors.entries()) {
                    const left = (index % 3) * s,
                        top = Math.floor(index / 3) * s;
                    g.drawImage(img, left, top, s, s);
                    const pixels = g.getImageData(left, top, s, s);
                    const rgb = [1, 3, 5].map((n) =>
                        parseInt(color.slice(n, n + 2), 16),
                    );
                    for (let y = 0; y < s; y++)
                        for (let x = 0; x < s; x++) {
                            const i = (y * s + x) * 4;
                            const light =
                                (pixels.data[i] + pixels.data[i + 1] - 385) *
                                    0.3 +
                                4 * Math.sin(x / 7 + y / 12);
                            for (let k = 0; k < 3; k++)
                                pixels.data[i + k] = rgb[k] + light;
                            const dx =
                                Math.min(x, s - 1 - x) - Math.sin(y * 0.13) * 5;
                            const dy =
                                Math.min(y, s - 1 - y) - Math.cos(x * 0.09) * 6;
                            pixels.data[i + 3] =
                                255 *
                                smooth((dx - 7) / 60) *
                                smooth((dy - 7) / 60);
                        }
                    g.putImageData(pixels, left, top);
                    // 复用浏览器生态细节。离线合成到地表，边缘保持渐隐，不增加每帧绘制。
                    for (let i = 0; i < 9; i++)
                        for (let j = 0; j < 9; j++) {
                            const hash = groundArt.terrainHash(
                                719 + index,
                                i,
                                j,
                            );
                            if (hash % 4 === 0) continue;
                            g.save();
                            g.globalCompositeOperation = 'source-atop';
                            g.translate(
                                left + 15 + i * 35 + (hash % 10),
                                top + 17 + j * 35 + ((hash >>> 8) % 11),
                            );
                            g.scale(0.56, 0.56);
                            g.lineCap = 'round';
                            g.lineJoin = 'round';
                            groundArt.detail(g, index + 1, hash);
                            g.restore();
                        }
                }
                return c.toDataURL('image/webp', 0.85);
            },
            {
                colors: BIOMES.slice(1).map((b) => b.color),
                src: 'data:image/webp;base64,' + turf.toString('base64'),
            },
        );
        const bytes = Buffer.from(url.split(',')[1], 'base64');
        if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw Error('land');
        await writeFile(dir + 'land.webp', bytes);
        console.log('land', bytes.length);
    }
    if (process.argv.length === 2 || process.argv.includes('ruin')) {
        const sources = await Promise.all(
            ['clue', 'gate', 'open', 'cache'].map(async (part) => {
                const svg = await readFile(
                    'client/assets/ruin_' + part + '.svg',
                );
                return 'data:image/svg+xml;base64,' + svg.toString('base64');
            }),
        );
        const url = await page.evaluate(async (list) => {
            const c = document.createElement('canvas');
            c.width = 640;
            c.height = 160;
            const g = c.getContext('2d');
            for (const [i, src] of list.entries()) {
                const img = new Image();
                img.src = src;
                await img.decode();
                g.drawImage(img, i * 160, 0, 160, 160);
                if (
                    !g
                        .getImageData(i * 160, 0, 160, 160)
                        .data.some((byte, n) => n % 4 === 3 && byte > 128)
                )
                    throw Error('遗迹图集为空');
            }
            return c.toDataURL('image/webp', 0.96);
        }, sources);
        const data = Buffer.from(url.split(',')[1], 'base64');
        if (data.toString('ascii', 8, 12) !== 'WEBP') throw Error('ruin');
        await writeFile(dir + 'ruin.webp', data);
        console.log('ruin', data.length);
    }
} finally {
    await browser.close();
}
