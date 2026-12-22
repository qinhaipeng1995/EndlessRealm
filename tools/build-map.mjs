import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
const cwd = 'build/map_button_15_9';
const base = 'build/integration_15_9_detail';
await mkdir(cwd, { recursive: true });
await build({
    entryPoints: ['tools/map-preview.ts'],
    bundle: true,
    minify: true,
    outfile: cwd + '/map.js',
});
await writeFile(
    cwd + '/map.html',
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>晨曦谷 · 地图试览</title>
<style>body{margin:0;background:#153d42;display:grid;place-items:center;height:100dvh}canvas{width:min(100vw,56.27dvh);touch-action:none}</style>
<canvas width="1170" height="2079"></canvas><script src="map.js"></script>`,
);
for (const folder of [
    'client',
    'configs',
    'shared',
    'tests',
    'tools',
    'server',
    'index.html',
    'tsconfig.json',
    'package.json',
    'build/hd/cdn',
]) {
    await cp(base + '/' + folder, cwd + '/' + folder, { recursive: true });
}
for (const file of [
    'client/mapArt.ts',
    'client/mini/map.ts',
    'client/worldMap.ts',
    'client/map.css',
    'tests/map-preview.mjs',
    'tests/map-button.test.mjs',
]) {
    await cp(file, cwd + '/' + file);
}
for (const name of ['map_button', 'map_frame', 'map_sprites']) {
    for (const dir of ['client/assets', 'client/mini/assets']) {
        const path = dir + '/' + name + '.webp';
        await cp(path, cwd + '/' + path);
    }
}
// 只在归档副本接入工作区的地图分支，不带入同期图鉴与职业试验。
async function merge(file, from, to) {
    const path = cwd + '/' + file;
    const text = (await readFile(path, 'utf8')).replaceAll('\r\n', '\n');
    if (text.split(from).length !== 2)
        throw Error('请复核接入点 ' + file + ' ' + from);
    await writeFile(path, text.replace(from, to));
}
await merge(
    'configs/mini.ts',
    "'wardrobe_items',",
    "'wardrobe_items', 'map_frame', 'map_sprites', 'map_button',",
);
await merge(
    'client/mini/host.ts',
    'image.onerror = () => reject(new Error(name));',
    "image.onerror = () => name.startsWith('map_') ? resolve() : reject(new Error(name));",
);
await merge(
    'client/mini/start.ts',
    'map.draw(g, b);',
    'map.draw(g, b, images.map_sprites, images.map_frame);',
);
await merge(
    'client/mini/start.ts',
    'b.isMage ? images.mage : images.hero,',
    'b.isMage ? images.mage : images.hero, images.map_button,',
);
await merge(
    'client/mini/hud.ts',
    'portrait: HTMLImageElement,',
    'portrait: HTMLImageElement, mapButton?: HTMLImageElement,',
);
await merge(
    'client/mini/hud.ts',
    'if (canExplore(b)) {',
    'if (canExplore(b) && mapButton) g.drawImage(mapButton,318,141,56,56); else if (canExplore(b)) {',
);
await merge(
    'tests/mini-ui.mjs',
    'ctx.drawImage = (img, ...args) => {',
    `ctx.drawImage = (img, ...args) => {
    if(img.src?.endsWith('/assets/map_button.webp'))window.mapButton=args;`,
);
await merge(
    'tests/mini-ui.mjs',
    'await loadScout();\n        await click(346, 169);\n        const startTime',
    `await loadScout();
        assert.deepEqual(await p.evaluate(()=>window.mapButton),[318,141,56,56]);
        await screenshot('map_button');
        await click(346, 169);
        const startTime`,
);
await merge(
    'index.html',
    '<button id="map" hidden>地图</button>',
    `<button id="map" hidden aria-label="地图" style="background:transparent;padding:0;width:14cqw;height:14cqw;border:none;box-shadow:none"><img src="client/assets/map_button.webp" alt="地图" style="width:100%;display:block"></button>`,
);
await build({
    entryPoints: [cwd + '/client/main.ts'],
    bundle: true,
    minify: true,
    outfile: cwd + '/client/play.js',
});
execFileSync(process.execPath, ['tools/build-mini.mjs', '--public-split'], {
    cwd,
    stdio: 'inherit',
});
