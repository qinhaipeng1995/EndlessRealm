import { build } from 'esbuild';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, ['tools/build-wardrobe.mjs', '--stardust']);

const dir = 'build/wardrobe/stardust';
await mkdir(dir, { recursive: true });
await build({
    entryPoints: ['client/stardust.ts'],
    bundle: true,
    minify: true,
    outfile: dir + '/compare.js',
});
await cp('client/three-license.txt', dir + '/three-license.txt');
await writeFile(
    dir + '/index.html',
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>晨曦谷 · 试衣间</title>
<style>
body{margin:0;background:#f5f4fe;color:#30254e;text-align:center;font:16px system-ui}
h1{font-size:26px;margin:32px 0 8px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;max-width:1480px;margin:28px auto;padding:0 16px}
figure{margin:0;background:radial-gradient(ellipse 30% 4% at 50% 79%,#6256a153,transparent),linear-gradient(#d8d6ff,#fff 80%);border-radius:24px;box-shadow:0 5px 15px #42337310}
canvas{width:100%;display:block}figcaption{padding:0 0 20px;font-weight:bold}
button,a{background:#493485;color:white;font:inherit;padding:10px 18px;border:0;border-radius:22px;text-decoration:none;cursor:pointer}
input{width:28vw;vertical-align:middle;accent-color:#6743bd;margin:0 18px}
@media(max-width:820px){main{grid-template-columns:1fr 1fr}figcaption,button,a{font-size:14px}input{margin:0 4px}button,a{padding:9px}}
body{background:#f7f3ed;color:#423449}figure{background:linear-gradient(#ffe7cf,#fffaf3)}
@media(max-width:560px){input{display:block;width:75%;margin:20px auto}h1{margin-top:12px}main{margin:12px auto}}
</style><h1>晨曦谷 · 试衣间</h1>拖动滑杆，同步查看四套造型
<main>${['初始', '星砂', '晨风', '青岚'].map((label) => '<figure><canvas width="444" height="444"></canvas><figcaption>' + label + '</figcaption></figure>').join('')}</main>
<button>查看法师</button> <button id="mode">比较品质</button><input aria-label="转身" type="range" min="-180" max="180" value="14"><a href="trial/index.html">试穿混搭</a>
<script src="compare.js"></script></html>`,
);
