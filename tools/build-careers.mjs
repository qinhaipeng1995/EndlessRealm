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
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>晨曦谷 · 四转职试炼</title>
<style>
body{background:#143744;color:#16424b;margin:0;font:14px system-ui;display:grid;min-height:100dvh;place-items:center}
main{width:min(96vw,420px);background:#effbf4;border-radius:24px;overflow:hidden;text-align:center}
h1{font-size:21px;margin:15px 0 9px}nav,footer{display:flex;gap:4px;padding:0 9px}
button{border:0;border-radius:12px;color:#14625d;background:#d6efe9;flex:1;font:bold clamp(12px,3.4vw,14px) system-ui;padding:11px 0;cursor:pointer}
[aria-pressed=true],#awake{background:#087d79;color:white}#awake:disabled{background:#936221}
canvas{width:100%;display:block}p{margin:10px 0}output,small{display:block;padding:11px 0}small{color:#47696f}
</style><main><h1>晨曦谷 · 四转职试炼</h1><nav></nav><p>正在加载场景…</p>
<canvas width="780" height="780"></canvas><output></output>
<footer><button id="speed">半速观察</button><button id="awake">觉醒</button></footer>
<small>30 级演示 · 切换重置 · 模拟靶位 · 不读写存档</small></main>
<script type="application/json" id="images">${JSON.stringify(images)}</script>
<script>${result.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`,
);
