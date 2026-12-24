import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { WAVES } from '../configs/waves.ts';

// 默认重烘焙已批准的 JV05 原稿。原三维预览仍可用 --models 单独导出。
if (!process.argv.includes('--models')) {
    await import('./bake-jv05.mjs');
} else {

const hd = process.argv.includes('--hd');
if (hd) await mkdir('build/hd/raw', { recursive: true });
const bundle = await build({
    stdin: {
        contents: `import * as T from 'three';
import {enemyScene} from './client/enemyScene.ts';
window.bake={T,enemyScene};`,
        resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    minify: true,
});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const p = await browser.newPage();
    await p.addScriptTag({ content: bundle.outputFiles[0].text });
    const { webp, preview, stats } = await p.evaluate(
        ({ kinds, tile }) => {
            const { T, enemyScene } = window.bake;
            const renderer = new T.WebGLRenderer({
                alpha: true,
                antialias: true,
                preserveDrawingBuffer: true,
            });
            renderer.setSize(384, 384, false);
            const scene = new T.Scene(),
                camera = new T.OrthographicCamera(-48, 48, 48, -48, 1, 2000);
            camera.position.set(-38, 600, 800);
            camera.lookAt(-38, 0, 0);
            const key = new T.DirectionalLight(0xfff4e3, 2.18),
                rim = new T.DirectionalLight(0xffedad, 2.7);
            key.position.set(-5, 9, 4);
            rim.position.set(4, 5, -6);
            scene.add(
                new T.HemisphereLight(0xfffaff, 0xffdecb, 1.68),
                key,
                rim,
            );
            const draw = enemyScene(scene, () => {});
            function surface(w, h) {
                const c = document.createElement('canvas');
                c.width = w;
                c.height = h;
                const ctx = c.getContext('2d', { willReadFrequently: true });
                ctx.imageSmoothingQuality = 'high';
                return ctx;
            }
            const atlas = surface(4 * tile, 7 * tile),
                sheet = surface(4 * 124, 7 * 124);
            sheet.fillStyle = '#b2dba9';
            sheet.fillRect(0, 0, 496, 868);
            const stats = [];
            for (let row = 0; row < 7; row++) {
                const kind = kinds[row],
                    variant = Math.min(6, row + 1);
                const strip = surface(384 * 4, 384);
                let x0 = 384,
                    x1 = 0,
                    y0 = 384,
                    y1 = 0;
                for (let i = 0; i < 4; i++) {
                    const e = {
                        x: -38,
                        y: 0,
                        id: 0,
                        boss: false,
                        elite: false,
                        kind,
                        variant,
                        cooldown: 0,
                        hp: row === 6 ? 50 : 100,
                        max: 100,
                        flash: i === 3 ? 118 : 0,
                    };
                    if (i === 2)
                        e.warning = { x: 0, y: 0, left: 120, total: 1000 };
                    const speed =
                        kind === 'spark'
                            ? 7
                            : kind === 'sprinter'
                              ? 10
                              : kind === 'shell' || kind === 'guard'
                                ? 5
                                : 6;
                    draw(
                        [e],
                        { x: 0, y: 0 },
                        (i === 0 ? 4.71 : i === 1 ? 1.57 : 0) / speed,
                    );
                    renderer.render(scene, camera);
                    strip.drawImage(renderer.domElement, i * 384, 0);
                    const data = strip.getImageData(i * 384, 0, 384, 384).data;
                    let filled = 0;
                    for (let j = 3; j < data.length; j += 4)
                        if (data[j] > 32) {
                            const x = (j >> 2) % 384,
                                y = ((j >> 2) / 384) | 0;
                            x0 = Math.min(x0, x);
                            x1 = Math.max(x1, x);
                            y0 = Math.min(y0, y);
                            y1 = Math.max(y1, y);
                            filled++;
                        }
                    if (
                        filled < 3000 ||
                        x0 === 0 ||
                        x1 === 383 ||
                        y0 === 0 ||
                        y1 === 383
                    )
                        throw Error(
                            '模型越界或空白 ' +
                                row +
                                ' ' +
                                i +
                                ' ' +
                                [x0, y0, x1, y1, filled],
                        );
                }
                const span = Math.max(x1 - x0, y1 - y0) + 12,
                    startX = (x1 + x0 - span) / 2,
                    startY = (y1 + y0 - span) / 2;
                stats.push([kind, span]);
                for (let i = 0; i < 4; i++) {
                    atlas.drawImage(
                        strip.canvas,
                        384 * i + startX,
                        startY,
                        span,
                        span,
                        i * tile,
                        row * tile,
                        tile,
                        tile,
                    );
                    sheet.drawImage(
                        atlas.canvas,
                        i * tile,
                        row * tile,
                        tile,
                        tile,
                        i * 124 + 5,
                        row * 124 + 5,
                        114,
                        114,
                    );
                }
            }
            renderer.dispose();
            return {
                webp: atlas.canvas.toDataURL('image/webp', 0.94),
                preview: sheet.canvas.toDataURL(),
                stats,
            };
        },
        {
            kinds: [...WAVES.regions.slice(1).map((v) => v.kind), 'guard'],
            tile: hd ? 240 : 160,
        },
    );
    assert.ok(webp.startsWith('data:image/webp;base64,'));
    await writeFile(
        hd
            ? 'build/hd/raw/region_models.webp'
            : 'build/region_models.webp',
        Buffer.from(webp.split(',')[1], 'base64'),
    );
    await writeFile(
        hd ? 'build/hd/region_models.png' : 'build/region_models.png',
        Buffer.from(preview.split(',')[1], 'base64'),
    );
    console.log('7 组地域形态 × 4 帧', stats);
} finally {
    await browser.close();
}
}
