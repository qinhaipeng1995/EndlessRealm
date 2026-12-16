import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const inputs = await Promise.all(
        ['world_map_concept_v1', 'map_meadow'].map(
            async (n) =>
                'data:image/png;base64,' +
                (await readFile('docs/art/' + n + '.png')).toString('base64'),
        ),
    );
    const page = await browser.newPage();
    const data = await page.evaluate(async (sources) => {
        const [ref, grass] = await Promise.all(
            sources.map(async (src) => {
                const im = new Image();
                im.src = src;
                await im.decode();
                return im;
            }),
        );
        const c = document.createElement('canvas');
        c.width = 780;
        c.height = 1898;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(ref, 0, 0, 780, 1386);
        const frame = g.getImageData(0, 0, 780, 1386);
        // 仅保留边缘、标题、工具和卡片，擦除示例地图以及随存档变化的数值。
        for (let j = 0; j < 1386; j++)
            for (let i = 0; i < 780; i++) {
                const x = (i * 941) / 780,
                    y = (j * 1672) / 1386,
                    k = (j * 780 + i) * 4;
                if (y < 133 || y > 973) continue;
                const side = Math.min(x, 941 - x);
                const tool = Math.min(
                    ...[72, 167, 867].map((cx) =>
                        Math.hypot(
                            Math.max(0, Math.abs(x - cx) - 13),
                            Math.max(0, Math.abs(y - 902) - 13),
                        ),
                    ),
                );
                const edge = Math.max(
                    (160 - y) / 27,
                    (y - 906) / 67,
                    (74 - side) / 54,
                    (y - 700 - side * 1.1) / 146,
                    (282 - y - side * 0.9) / 122,
                );
                const alpha = Math.min(1, Math.max(0, edge, (51 - tool) / 19));
                frame.data[k + 3] = Math.round(alpha * 15) * 17;
            }
        g.putImageData(frame, 0, 0);
        g.save();
        g.scale(780 / 941, 1386 / 1672);
        const paper = (x, y, w, h, a, b) => {
            const fill = g.createLinearGradient(x, y, x, y + h);
            fill.addColorStop(0, a);
            fill.addColorStop(1, b);
            g.fillStyle = fill;
            g.fillRect(x, y, w, h);
        };
        paper(464, 49, 269, 58, '#fcf9f0', '#f2eee5');
        paper(414, 1177, 293, 239, '#fffaf1', '#fcf8ed');
        paper(702, 1261, 201, 155, '#fdf9f1', '#fbf7ee');
        paper(778, 1200, 96, 39, '#ffdf98', '#ffda8a');
        g.restore();
        g.filter = 'saturate(78%)';
        g.drawImage(grass, 0, 1386, 512, 512);
        g.filter = 'none';
        // 空白列存放从原稿轮廓裁下的独立贴图，不含任何定位数据。
        const cut = (cell, x, y, w, h, path) => {
            g.save();
            g.translate(
                518 + (cell % 2) * 130,
                1386 + Math.floor(cell / 2) * 128,
            );
            g.scale(124 / w, 124 / h);
            g.translate(-x, -y);
            g.clip(new Path2D(path));
            g.drawImage(ref, 0, 0);
            g.restore();
        };
        cut(
            0,
            383,
            339,
            136,
            136,
            'M390 440L405 412L432 389L434 349Q438 336 449 344L495 348L495 378L453 378L454 391L493 398L513 431L510 449L463 463L445 457Z',
        );
        cut(
            1,
            160,
            606,
            90,
            90,
            'M162 665L163 636Q170 608 189 612L227 617Q250 620 247 649L247 674L218 690L166 680Z',
        );
        cut(
            2,
            594,
            651,
            96,
            96,
            'M598 686Q602 662 624 658L674 663Q689 668 687 686L687 722L658 741L599 730Z',
        );
        cut(
            3,
            682,
            394,
            158,
            158,
            'M687 498L692 470L719 449L742 448L739 431L759 410L788 446L811 456L835 479L831 509L792 529L735 529Z',
        );
        cut(
            4,
            102,
            380,
            176,
            176,
            'M105 519L113 493L127 492L127 437L157 422L184 402L238 411L241 447L222 454L222 492L235 490L236 463L269 457L275 523L245 530L218 524L169 542Z',
        );
        cut(
            5,
            489,
            485,
            122,
            122,
            'M492 566L507 525Q551 495 601 530L609 555L597 587L581 582Q552 531 518 579Z',
        );
        cut(
            6,
            392,
            505,
            70,
            70,
            'M395 555L428 512Q434 507 439 516L459 559Q460 570 451 567L427 555L400 564Z',
        );
        const mini = document.createElement('canvas');
        mini.width = 585;
        mini.height = 1424;
        const ctx = mini.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(c, 0, 0, 585, 1424);
        const pixels = ctx.getImageData(0, 0, 585, 1424);
        for (let i = 3; i < pixels.data.length; i += 4)
            pixels.data[i] = Math.round(pixels.data[i] / 51) * 51;
        ctx.putImageData(pixels, 0, 0);
        return [
            c.toDataURL('image/webp', 0.88),
            mini.toDataURL('image/webp', 0.62),
        ].map((url) => url.split(',')[1]);
    }, inputs);
    for (const [i, folder] of [
        'client/assets',
        'client/mini/assets',
    ].entries()) {
        const buf = Buffer.from(data[i], 'base64');
        await writeFile(folder + '/map_frame.webp', buf);
        console.log(folder, buf.length);
    }
} finally {
    await browser.close();
}
