import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';

const dir = process.argv.includes('--next') ? 'build/motion_15_1/' :
    process.argv.includes('--refine') ? 'build/motion_refine/' : 'build/motion/';
await mkdir(dir, { recursive: true });
const textures = {};
for (const name of MINI.assets) {
    const data = await readFile('client/mini/assets/' + name + '.webp');
    textures[name] = 'data:image/webp;base64,' + data.toString('base64');
}
const code = await build({
    entryPoints: ['client/motionTrial.ts'],
    bundle: true, minify: true, write: false,
    define: { PLATFORM: '"wx"' },
});
await writeFile(dir + 'index.html', `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>晨曦谷 · 走攻演示</title>
<style>
body{margin:0;background:#112f36;color:#fffae9;font:16px system-ui;display:grid;place-items:center;min-height:100svh}
main{width:min(94vw,620px);padding:16px 0}header{display:flex;align-items:center;justify-content:space-between}
h1{font-size:22px}output{color:#8ce7c3;font-weight:700}
canvas{width:100%;border-radius:20px;background:#244d50}
nav{display:grid;gap:8px;grid-template-columns:repeat(3,1fr);margin-top:14px}
button{font:600 15px system-ui;color:#fffae9;background:#265259;border:1px solid #477479;border-radius:12px;padding:12px 0;cursor:pointer}
button:active,#turn{background:#ffd58b;color:#402f23}p{color:#c3dcd7;font-size:14px;line-height:1.6}
header button{padding:6px 10px;font-size:13px}h1{font-size:clamp(16px,4.5vw,22px)}
</style><main><header><h1>晨曦谷 · 走攻演示</h1><output>加载中</output><button id="zoom">看近景</button></header>
<canvas width="780" height="560"></canvas>
<nav><button id="job">剑士</button><button id="rear">前后夹击</button><button id="turn">立即转向</button>
<button id="speed">正常速度</button><button id="pause">暂停</button><button id="next">下一帧</button></nav>
<nav><button id="rest">待机</button><button id="hit">受击</button><button id="run">只跑步</button></nav>
<p>角色自动往返。点职业名切换角色，点「前后夹击」切换到仅身后有怪。暂停后可逐帧查看。陪练跟随移动，演示不读写存档。</p></main>
<script>const textures=${JSON.stringify(textures)};${code.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`);
