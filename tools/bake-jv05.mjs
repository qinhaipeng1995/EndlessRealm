// JV05 R1 · 将批准的原画及动作分层烘焙到原有的 4 × 7 帧布局。
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const folder = 'tools/art/jv05/';
const sources = ['approved', 'wild', 'deep'].map(
    (n) => 'data:image/png;base64,' + readFileSync(folder + n + '.png').toString('base64'),
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const data = await page.evaluate(async (urls) => {
        function canvas(w, h) {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.imageSmoothingQuality = 'high';
            return ctx;
        }
        const images = await Promise.all(
            urls.map(async (src) => {
                const i = new Image();
                i.src = src;
                await i.decode();
                return i;
            }),
        );
        const raw = [
            [0, 451, 881, 1328, 1774],
            [0, 449, 887],
        ];
        const wild = [
            [0, 368, 711, 1085, 1448],
            [0, 367, 706, 1086],
        ];
        const deep = [
            [0, 414, 817, 1254],
            [0, 420, 827, 1254],
        ];
        const frames = [];
        // 各列的实际分界跟随原稿，保留翅尖、光环、熔珠，清掉远处的低透明度散点。
        function frame(which, col, row) {
            const [xs, ys] = [raw, wild, deep][which];
            const x = xs[col],
                y = ys[row],
                w = xs[col + 1] - x,
                h = ys[row + 1] - y;
            const ctx = canvas(w, h);
            ctx.drawImage(images[which], x, y, w, h, 0, 0, w, h);
            const px = ctx.getImageData(0, 0, w, h);
            let l = w,
                t = h,
                r = -1,
                b = -1,
                solid = 0;
            for (let i = 0; i < w * h; i++) {
                const v = i * 4 + 3,
                    a = px.data[v];
                px.data[v] = Math.max(0, Math.min(255, ((a - 14) * 255) / 230));
                if (a < 118) continue;
                const u = i % w,
                    j = (i / w) | 0;
                l = Math.min(l, u);
                t = Math.min(t, j);
                r = Math.max(r, u);
                b = Math.max(b, j);
                solid++;
            }
            if (solid < 30000) throw Error('缺帧 ' + [which, col, row]);
            ctx.putImageData(px, 0, 0);
            return { img: ctx.canvas, l, t, w: r - l + 1, h: b - t + 1 };
        }
        // 帧序为平稳、跃起、起手、受击。以各族对应的脚底或悬浮线定位。
        const width = [
            [73, 81, 85, 84],
            [82, 81, 82, 83],
            [85, 86, 86, 86],
            [76, 70, 85, 84],
            [78, 80, 86, 78],
            [84, 85, 82, 85],
            [95, 94, 95, 94],
        ];
        for (let row = 0; row < 7; row++) {
            const key = frame(0, row % 4, row >> 2);
            const others = [0, 1, 2].map((p) => frame(row < 4 ? 1 : 2, row % 4, p));
            const pair = [0, 4].includes(row) ? [others[0], key] : [key, others[0]];
            frames.push([...pair, others[1], others[2]]);
        }
        function sheet(s, levels = 0) {
            const g = canvas(4 * s, 7 * s);
            for (let row = 0; row < 7; row++)
                for (let p = 0; p < 4; p++) {
                    const { img, l, t, w, h } = frames[row][p];
                    const floor =
                        [0.88, 0.88, 0.86, 0.88, 0.88, 0.845, 0.845][row] -
                        (p === 1 && [2, 5, 6].includes(row) ? 0.01 : 0);
                    const scale =
                        (Math.min(width[row][p] / w, ((floor - 0.078) * 100) / h) * s) / 100;
                    const left = s * (p + 0.5) - (w * scale) / 2,
                        top = s * (row + floor) - h * scale;
                    g.save();
                    g.beginPath();
                    g.rect(s * p + 2, s * row + 2, s - 4, s - 4);
                    g.clip();
                    g.drawImage(
                        img,
                        left - l * scale,
                        top - t * scale,
                        img.width * scale,
                        img.height * scale,
                    );
                    g.restore();
                }
            if (levels) {
                const box = g.getImageData(0, 0, 4 * s, 7 * s);
                for (let i = 3; i < box.data.length; i += 4)
                    box.data[i] = (Math.round((box.data[i] * levels) / 255) * 255) / levels;
                g.putImageData(box, 0, 0);
            }
            return g.canvas;
        }
        const webp = (c, q) => c.toDataURL('image/webp', q).split(',')[1];
        const preview = sheet(160);
        const small = sheet(120, 7),
            sizes = {};
        let low;
        for (const q of [0.6, 0.53, 0.46, 0.39, 0.32, 0.26, 0.2]) {
            low = webp(small, q);
            sizes[q] = Math.floor(low.length * 0.75);
            if (low.length * 0.75 < 58500) break;
        }
        return {
            web: webp(preview, 0.91),
            high: webp(sheet(240), 0.86),
            low,
            sizes,
            proof: preview.toDataURL().split(',')[1],
        };
    }, sources);
    const bytes = (name) => Buffer.from(data[name], 'base64');
    const hd = bytes('high'),
        web = bytes('web'),
        low = bytes('low');
    const path =
        'region_forms_' + createHash('sha256').update(hd).digest('hex').slice(0, 16) + '.webp';
    console.log({ web: web.length, hd: hd.length, base: low.length, path, sizes: data.sizes });
    assert(low.length < 73000 && hd.length < 650000);
    const hdInfo = { path, bytes: hd.length, crc: crc32(hd), w: 960, h: 1680 };
    for (const [dir, group] of [
        ['build/hd/cdn/', {}],
        ['build/subpackages/qiniu/', { group: 'monsters' }],
    ]) {
        const list = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8'));
        list.region_forms = { ...hdInfo, ...group };
        writeFileSync(dir + path, hd);
        writeFileSync(dir + 'manifest.json', JSON.stringify(list, null, 4) + '\n');
    }
    writeFileSync('client/assets/region_forms.webp', web);
    writeFileSync('client/mini/assets/region_forms.webp', low);
    writeFileSync('build/subpackages/base/region_forms.webp', low);
    mkdirSync('build/jv05', { recursive: true });
    writeFileSync('build/jv05/poses.png', bytes('proof'));
} finally {
    await browser.close();
}
