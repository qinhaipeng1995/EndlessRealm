import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const dir = 'build/eb04/';
await mkdir(dir, {recursive:true});
const bundle = await build({
    stdin: {
        contents: `
            import { drawTerrain } from './client/terrain.ts';
            import { createWorld } from './shared/world.ts';
            const world = createWorld(2026);
            const g = document.querySelector('canvas').getContext('2d');
            window.draw = () => {
                g.save();
                g.translate(-136, 256);
                drawTerrain(g, world, {x:331, y:90});
                g.restore();
            };
        `,
        resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
});
await writeFile(dir+'terrain.html', `<!doctype html><meta charset="utf-8"><base href="../../">
<title>晨曦谷 · 石桥地表</title><style>body{margin:0}canvas{display:block}</style>
<canvas width="390" height="693"></canvas><script>
const atlas=[];
window.Image=class extends Image {constructor(){super(); atlas.push(this)}};
${bundle.outputFiles[0].text}
window.terrainReady = Promise.all(atlas.filter(i=>i.src).map(i=>i.decode())).then(draw);
</script>`);
const browser = await chromium.launch({channel:'msedge', headless:true});
try {
    const page = await browser.newPage({viewport:{width:390,height:693}});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    for (const kind of ['web', 'base', 'no_shear', 'no_image']) {
        await page.goto(pathToFileURL(dir+'terrain.html').href);
        await page.evaluate(async kind => {
            // 等初始图集解码和首次绘制完成，避免换图或移除 src 中断正在解码的原图。
            await window.terrainReady;
            const stone = atlas.find(i=>i.src.endsWith('/bridge.webp'));
            if (kind==='base') stone.src='build/subpackages/base/bridge.webp';
            await Promise.all(atlas.filter(i=>i.src).map(i=>i.decode()));
            if (kind==='no_shear') document.querySelector('canvas').getContext('2d').transform=undefined;
            if (kind==='no_image') stone.removeAttribute('src');
            window.draw();
        },kind);
        await page.screenshot({path:dir+kind+'.png'});
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
