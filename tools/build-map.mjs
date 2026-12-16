import { cp, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
const cwd = 'build/map_button';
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
    await cp(folder, cwd + '/' + folder, { recursive: true });
}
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
