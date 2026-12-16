import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';

const dir = 'build/careers';
await mkdir(dir, { recursive: true });
const images = {};
for (const name of MINI.assets) {
    const bytes = await readFile('client/mini/assets/' + name + '.webp');
    images[name] = 'data:image/webp;base64,' + bytes.toString('base64');
}
const result = await build({
    entryPoints: ['client/careerTrial.ts'],
    bundle: true,
    minify: true,
    write: false,
});
await writeFile(
    dir + '/index.html',
    `<!doctype html><html lang="zh-CN">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>晨曦谷 · 四转职试炼</title>
<style>${await readFile('client/careerTrial.css','utf8')}</style><main><canvas width="780" height="1386"></canvas>
<header><div><h1>晨曦谷 · 试炼</h1><strong>正在加载…</strong></div>
<button id="sound" aria-label="开启音效" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3z"/><path id="waves" d="M16 10l5 5m0-5-5 5"/></svg></button>
<button id="tools" aria-label="观察工具" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M3 7h6m5 0h7M3 17h10m5 0h3"/><circle cx="11" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg></button></header>
<aside hidden><p></p><output></output>
<div><button id="mode">实时 3D</button><button id="zoom">看近景</button><button id="pause">暂停</button><button id="speed">半速观察</button><button id="step">单步 20 毫秒</button><button id="drill">常规靶场</button></div>
<small>30 级模拟靶场 · 切换重置 · 不读写存档</small></aside>
<footer><button id="awake" disabled>觉醒</button><nav></nav></footer></main>
<script type="application/json" id="images">${JSON.stringify(images)}</script>
<script>${result.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`,
);
