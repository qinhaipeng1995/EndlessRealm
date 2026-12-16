import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';

const out = 'build/action_polish/';
await mkdir(out, { recursive: true });
const media = {};
for (const name of MINI.assets) media[name] = 'data:image/webp;base64,' +
    await readFile('client/mini/assets/' + name + '.webp', 'base64');
for (const [key, name] of [['hit', 'hit_0'], ['heavy', 'slam']])
    media[key] = 'data:audio/mpeg;base64,' + await readFile('build/sfx/game/encoded/' + name + '.mp3', 'base64');

const field = await readFile('client/mini/field.ts', 'utf8');
const runner = await readFile('client/runner.ts', 'utf8');
await writeFile(out + 'runner.ts', runner.replaceAll("from '.","from '../../client/."));
await writeFile(out + 'field.ts', field.replaceAll("from '.","from '../../client/mini/.")
    .replace('../../client/mini/../runner.ts','./runner.ts'));
for (const platform of ['wx','tt']) {
    const result = await build({ entryPoints:['client/actionTrial.ts'], bundle:true, minify:true,
        write:false, define:{ PLATFORM: JSON.stringify(platform) },
        plugins:[{ name:'action', setup(api) {
            api.onLoad({filter:/[\\/]client[\\/]runner\.ts$/}, () => ({contents:runner, loader:'ts'}));
            api.onLoad({filter:/[\\/]mini[\\/]field\.ts$/}, () => ({contents:field, loader:'ts'}));
        }}] });
    await writeFile(out + (platform === 'wx' ? 'index' : 'tt') + '.html', `<!doctype html>
<html lang="zh-CN"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>无尽荒境 · 动作室</title><style>
body{margin:0;background:#102e35;color:#fff4ce;font:15px system-ui}main{width:min(96vw,720px);margin:auto}
h2{font-size:20px}canvas{width:100%;border-radius:20px}nav{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
button,select{padding:10px 0;background:#25535a;color:white;border:0;border-radius:10px;cursor:pointer}
.active,select{background:#ffda94;color:#442f22}output{display:block;padding:10px;color:#9df6d6}
</style><main><h2>无尽荒境　/　动作室 · ${platform}</h2><canvas width="1440" height="640"></canvas>
<output>载入中</output><nav><select></select></nav><p>左为上一轮，右为本轮。两侧共用同一次结算。暂停后可逐帧检查，声音需手动开启。</p></main>
<script>const media=${JSON.stringify(media)};${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></html>`);
}

// 无 DOM 宿主仅编译验证脚本，不生成发行清单或资源包。
const template = await readFile('tools/build-mini.mjs','utf8');
const adapter = template.slice(template.indexOf('const miniThree ='),template.indexOf('for (const platform'));
await writeFile(out+'host.mjs', `
import { build, transform } from 'esbuild';
import { readFile } from 'node:fs/promises';
${adapter}
for (const platform of ['wx','tt']) {
    await build({
        entryPoints:['client/mini/start.ts'], bundle:true, platform:'neutral', target:'es2018',
        format:'iife', minify:true, inject:['client/mini/compat.ts'],
        banner:{js:'/*!'+await readFile('client/three-license.txt','utf8')+'*/'},
        plugins:[miniThree,{name:'polish',setup(api) {
            api.onLoad({filter:/mini[\\\\/]field[.]ts$/},async () => ({
                contents: await readFile('${out}field.ts','utf8'),
                resolveDir:process.cwd()+'/${out}', loader:'ts'
            }));
        }}],
        define:{AUDIO_PREVIEW:'false',PARTY_URL:JSON.stringify('http://127.0.0.1:4399/party'),PLATFORM:JSON.stringify(platform)},
        outfile:'${out}'+platform+'/game.js'
    });
}
`);
const hostTest = await readFile('tests/mini-wardrobe-host.mjs','utf8');
await writeFile(out+'simulate.mjs',hostTest.replaceAll("from '../","from '../../").replaceAll('build/mini/',out));
