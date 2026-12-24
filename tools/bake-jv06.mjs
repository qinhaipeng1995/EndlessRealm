// JV06 R1 定妆手描轮廓与原画动作。只读原图，生成两种密度，不依赖线上资源。
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { createHash } from 'node:crypto';
import { crc32 } from 'node:zlib';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2] || 'docs/art/jv06');
const sources = ['r1_01', 'source/action', 'source/elite'].map(
    (k) => 'data:image/png;base64,' + fs.readFileSync(dir + '/' + k + '.png').toString('base64'),
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const manifest = 'build/hd/cdn/manifest.json',
    sub = 'build/subpackages/qiniu/manifest.json';
const hd = read(manifest),
    pack = read(sub);
try {
    const page = await browser.newPage();
    const data = await page.evaluate(async (src) => {
        const [art, action, elite] = await Promise.all(
            src.map(async (url) => {
                const i = new Image();
                i.src = url;
                await i.decode();
                return i;
            }),
        );
        if (art.width !== 2172 || action.width !== 1254 || elite.width !== 2172)
            throw Error('请核对 JV06 R1 原画');
        const masks = [
            'M277 467Q260 414 303 370Q255 308 338 270C322 230 357 179 381 211L390 192C364 179 391 144 409 166Q416 172 415 184L423 185L454 157C431 128 483 110 487 145L482 158L517 184L522 182C524 147 565 156 558 182L548 192L557 214C583 176 624 230 600 270Q691 309 648 367Q691 401 683 449C737 480 698 539 635 502L616 501Q617 531 574 529Q548 529 536 513Q499 522 451 513Q441 534 402 531Q369 533 369 504L348 500C291 536 225 514 256 472Q266 472 277 467Z',
            'M997 426L978 398L981 386Q947 341 957 333L978 314L982 306L963 273L970 244L976 238L1015 241L1026 223L1019 202L1036 170L1078 180L1083 160L1099 153L1096 136L1124 101L1148 110L1164 122L1202 66L1234 54L1257 86L1275 131L1290 122L1313 121L1328 158L1323 171L1335 176L1341 198L1361 187L1380 185L1394 218L1381 251L1386 259L1405 252L1422 257L1428 285L1412 311L1420 328L1439 348L1431 379L1408 415Q1453 477 1447 513Q1446 530 1378 528L1325 528Q1287 526 1283 500Q1214 513 1134 502Q1130 532 1107 530L1013 528Q976 527 979 493Q988 470 997 426Z',
            'M1815 217Q1821 210 1820 200L1827 193Q1806 151 1850 155L1861 145L1889 133Q1882 111 1904 111Q1924 115 1917 133L1957 161Q1995 138 1986 189L1997 214C2095 98 2155 177 2114 238Q2138 284 2098 306Q2097 337 2056 347C2134 370 2114 445 2064 434Q2113 477 2087 482Q2101 521 2044 515Q2024 551 1971 518Q1937 555 1881 514Q1833 553 1796 521Q1748 522 1742 490Q1722 486 1755 432C1695 451 1676 373 1757 350Q1734 344 1717 330L1706 307Q1666 300 1689 281L1680 246C1647 184 1709 109 1815 217Z',
        ];
        const clips = [
            [3, 78, 417, 320],
            [436, 8, 414, 393],
            [876, 12, 361, 393],
            [6, 421, 416, 379],
            [429, 410, 436, 398],
            [837, 440, 398, 370],
            [2, 821, 415, 411],
            [418, 813, 416, 424],
            [811, 831, 430, 412],
        ];
        const avoid = {
            4: 'M426 409H817V660L870 730V811H426Z',
            5: 'M835 421H1240V811H872L870 698L835 665Z',
            7: 'M420 811H810V1100L834 1145V1245H420Z',
            8: 'M811 830H1250V1245H849L833 1140L810 1100Z',
        };
        const bodies = [
            [239, 117, 484, 418],
            [948, 48, 510, 486],
            [1664, 105, 472, 442],
            [74, 128, 608, 535],
            [730, 24, 682, 643],
            [1481, 82, 642, 594],
        ];
        function sheet(poses, n, q) {
            const c = document.createElement('canvas');
            c.width = n * 3;
            c.height = (poses ? 3 : 2) * n;
            const g = c.getContext('2d');
            g.imageSmoothingQuality = 'high';
            (poses ? clips : bodies).forEach(([x, y, w, h], i) => {
                const floor = poses
                    ? [0.88, 0.89, 0.862, 0.873, 0.894, 0.868, 0.88, 0.89, 0.873][i]
                    : [0.88, 0.89, 0.865, 0.876, 0.89, 0.88][i];
                const z =
                    n *
                    Math.min(
                        (poses ? 0.904 : i < 3 ? 0.9 : 0.924) / Math.max(w, h),
                        (floor - 0.039) / h,
                    );
                g.save();
                g.translate(((i % 3) + 0.5) * n, (Math.floor(i / 3) + floor) * n);
                g.scale(z, z);
                g.translate(-x - w / 2, -y - h);
                const mask = poses ? avoid[i] : masks[i];
                if (mask) g.clip(new Path2D(mask));
                g.drawImage(poses ? action : i < 3 ? art : elite, x, y, w, h, x, y, w, h);
                g.restore();
            });
            // 消除原稿透明留边的亚像素杂点。小图保留半透明抗锯齿。
            const p = g.getImageData(0, 0, c.width, c.height);
            for (let i = 3; i < p.data.length; i += 4) {
                const a = p.data[i];
                p.data[i] = a < 16 ? 0 : a > 240 ? 255 : n < 160 ? Math.round(a / 17) * 17 : a;
            }
            g.putImageData(p, 0, 0);
            for (let j = 0; j < c.height; j++)
                for (let k = 0; k < c.width; k++) {
                    if (
                        (j % n < 2 || k % n < 2 || j % n >= n - 2 || k % n >= n - 2) &&
                        p.data[(j * c.width + k) * 4 + 3] > 30
                    )
                        throw Error('格边溢出 ' + [poses, n, k, j]);
                }
            return c.toDataURL('image/webp', q).split(',')[1];
        }
        return [false, true].map((p) => [
            sheet(p, 320, 0.88),
            sheet(p, 160, 0.8),
            sheet(p, 108, 0.72),
        ]);
    }, sources);
    for (const [i, key] of ['bosses', 'boss_states'].entries()) {
        const [full, mid, low] = data[i].map((x) => Buffer.from(x, 'base64'));
        const path =
            key + '_' + createHash('sha256').update(full).digest('hex').slice(0, 16) + '.webp';
        hd[key] = { path, bytes: full.length, crc: crc32(full), w: 960, h: i ? 960 : 640 };
        pack[key] = { ...hd[key], group: 'monsters' };
        for (const d of ['build/hd/cdn', 'build/subpackages/qiniu'])
            fs.writeFileSync(d + '/' + path, full);
        fs.writeFileSync('client/assets/' + key + '.webp', full);
        fs.writeFileSync('client/mini/assets/' + key + '.webp', mid);
        fs.writeFileSync('build/subpackages/base/' + key + '.webp', low);
        console.log(path, full.length, mid.length, low.length);
    }
    for (const [f, d] of [
        [manifest, hd],
        [sub, pack],
    ])
        fs.writeFileSync(f, JSON.stringify(d, null, 4) + '\n');
} finally {
    await browser.close();
}
