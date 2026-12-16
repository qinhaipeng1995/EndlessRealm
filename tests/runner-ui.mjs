import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const dir = 'build/motion_15_1/';
await mkdir(dir, { recursive: true });
const bundle = await build({
    entryPoints: ['client/runner.ts'], bundle: true, write: false, globalName: 'rig',
});
const files = await Promise.all(['hero_moves', 'mage', 'run_legs', 'hero_states'].map(
    async file => 'data:image/webp;base64,' +
        (await readFile('client/mini/assets/' + file + '.webp')).toString('base64'),
));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({ viewport: { width: 960, height: 900 } });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const counts = await page.evaluate(async urls => {
        const images = await Promise.all(urls.map(async src => {
            const image = new Image();
            image.src = src;
            await image.decode();
            return image;
        }));
        document.body.style.margin = '0';
        const canvas = document.createElement('canvas');
        canvas.width = 960;
        canvas.height = 900;
        canvas.style.background = '#c5e4d4';
        document.body.append(canvas);
        const g = canvas.getContext('2d');
        const counts = [];
        for (let i = 0; i < 36; i++) {
            const x = i % 6 * 160, y = Math.floor(i / 6) * 150;
            const job = i < 24 ? Math.floor(i / 12) : Math.floor((i - 24) / 6);
            g.save();
            g.translate(x + 10, y + 6);
            g.scale(140 / 444, 140 / 444);
            if (i < 24) {
                const part = rig.runPart(!!job, Math.floor(i % 12 / 3), 0, i % 12);
                rig.drawRunner(g, images[job], images[2], part, i * 344 / 12);
            } else if (i % 6 < 3) {
                const part = rig.runPart(!!job, 0, i % 6 + 4, 1);
                rig.drawRunner(g, images[job], images[2], part, 35);
            } else rig.drawRest(g, images[3], !!job, [800, 2240, 3200][i % 3]);
            g.restore();
            const pixels = g.getImageData(x, y, 160, 150).data;
            counts.push(pixels.filter((v, j) => j % 4 === 3 && v > 120).length);
        }
        return counts;
    }, files);
    await page.screenshot({ path: dir + 'cycle.png' });
    assert.ok(counts.every(n => n > 2900));
    console.log('双职业 24 个跑步帧和 12 个攻击、待机姿势已渲染');
} finally {
    await browser.close();
}
