import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';
import { makeTone } from './mini-tones.mjs';

const fourth = process.argv.includes('--wave4');
const third = fourth || process.argv.includes('--wave3');
const base = 'build/sfx/wave2/';
const dir = third ? 'build/sfx/wave3/' : base;
const catalog = third ? JSON.parse(await readFile(dir + 'catalog.json', 'utf8')) : [];
const images = {}, sounds = {};
const output = fourth ? 'build/sfx/wave4/' : dir;
for (const key of MINI.assets) {
    images[key] = 'data:image/webp;base64,' + (await readFile('client/mini/assets/' + key + '.webp')).toString('base64');
}
for (const folder of new Set([base, dir])) {
    const picks = JSON.parse(await readFile(folder + 'picks.json', 'utf8'));
    for (const [key, names] of Object.entries(picks)) {
        sounds[key] = await Promise.all(names.map(async name =>
            (await readFile(folder + 'clips/' + name + '.wav')).toString('base64')));
    }
}
if (third) {
    sounds.epic = [(await readFile('build/sfx/review/epic_a.wav')).toString('base64')];
    catalog.splice(25, 0, ['epic', '史诗', 1200]);
    if (catalog.length !== 32 || catalog.some(([key]) => !sounds[key])) throw Error('音效缺失');
}
for (const key of ['hit', 'burst']) sounds['old' + key] = [makeTone(key).toString('base64')];
if (fourth) {
    const picks = JSON.parse(await readFile(output + 'picks.json', 'utf8'));
    const extras = JSON.parse(await readFile(output + 'catalog.json', 'utf8'));
    for (const [key, [name]] of Object.entries(picks)) {
        sounds[key] = [(await readFile(output + 'clips/' + name + '.wav')).toString('base64')];
    }
    catalog.push(...extras);
    const variations = {
        hit: ['hit1_2'], pop: ['pop1_2','pop2_2'], swing: ['blade1_2','rage1_1'],
        rage: ['rage2_1'], blade: ['blade2_2'], orb: ['orb1_1'], pet: ['pet1_2'],
    };
    for (const [key, names] of Object.entries(variations)) {
        sounds[key] ??= [];
        for (const name of names) sounds[key].push((await readFile(base+'clips/'+name+'.wav')).toString('base64'));
    }
    const labels = {hit:'普通命中',crit:'暴击',swing:'破风',pop:'怪物消散',burst:'群杀',rage:'血怒',blade:'御剑',orb:'元素',pet:'星兽'};
    for (const [key,label] of Object.entries(labels)) {
        sounds[key].forEach((_,i) => catalog.push([key+'#'+i,label+(i+1),0]));
    }
    if (catalog.length !== 94 || catalog.some(([k])=>!sounds[k.split('#')[0]]) || !sounds.bgcamp || !sounds.bgfield || !sounds.bgboss)
        throw Error('第四轮素材不完整');
}
const result = await build({entryPoints:['client/sfxTrial.ts'],bundle:true,write:false,minify:true});
await writeFile(output + 'index.html', `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>晨曦谷 · 怪潮听音室</title>
<style>
*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;background:#102b32;color:#fff5d8;font:15px system-ui;height:100dvh}
main{width:min(100vw,61dvh);height:100dvh;position:relative;overflow:hidden;background:#1d4747}
canvas{position:absolute;width:100%;height:100%;object-fit:cover}header,footer{position:absolute;left:3%;right:3%;background:#102e36ed;border:1px solid #fff2;border-radius:20px;padding:12px;box-shadow:0 4px 12px #19362f45}
header{top:max(10px,env(safe-area-inset-top))}footer{bottom:max(10px,env(safe-area-inset-bottom))}
div,nav{display:flex;gap:5px;align-items:center}div+div,nav+div{margin-top:9px}
strong{flex:1;font-size:17px}output{color:#a3f2d5;font-size:13px}
button{font:bold clamp(11px,3.3vw,14px) system-ui;flex:1;border:none;background:#31545c;color:white;padding:10px 0;border-radius:11px;cursor:pointer;touch-action:manipulation}
button[aria-pressed=true],#play{background:#ffdb81;color:#442f19}#play{flex:1.5}input{min-width:0;width:40%;accent-color:#85e3be}
small{color:#b7d8d4;font-size:12px}section{position:absolute;inset:0;display:grid;place-content:center;background:#0c293678;text-align:center;gap:10px}section button{font-size:18px;padding:14px 38px;background:#ffdc85;color:#382711}
dialog{background:#102e36;color:#fff5d8;border:1px solid #70958e;border-radius:20px;width:min(90vw,420px);max-height:78dvh;padding:16px}
dialog::backdrop{background:#061f29b8}dialog div{display:grid;grid-template-columns:repeat(3,1fr)}
dialog h3{font-size:14px;color:#a3f2d5;margin:13px 0 6px}dialog button{padding:10px 3px}
#cue{display:block;color:#ffdb81;font-weight:bold;text-align:center;margin-top:5px}
#cue:empty,[hidden]{display:none}#close{float:right;padding:6px 12px}
#mix{margin-top:7px}#mix summary{cursor:pointer;color:#a3f2d5;font-size:13px}
#mix label{display:flex;align-items:center;justify-content:space-between;font-size:13px;margin-top:6px}
#mix select,#mix input{width:68%;border:0;border-radius:7px;padding:4px;color:#173738;background:#e4f2db}
dialog>header{position:sticky;top:-16px;margin:-16px -16px 8px;padding:15px;background:#102e36;border:none;border-radius:0;z-index:2}
dialog h3{scroll-margin-top:65px}dialog button{min-height:36px}
</style><main><canvas width="780" height="1380"></canvas>
<header><div><strong>晨曦谷 · 怪潮听音室</strong><output>准备中</output></div>
<div><button id="old">原版</button><button id="fresh" aria-pressed="true">新版</button><input type="range" min="0" max="100" value="65" aria-label="音量"></div>
${fourth ? `<details id="mix"><summary>混音台 · 音乐与环境</summary>
<label>配乐<select id="song"><option value="auto">自动跟随场景</option><option value="bgcamp">晨曦营地</option><option value="bgfield">谷地疾行</option><option value="bgboss">果冻王的挑战</option><option value="">关闭</option></select></label>
<label>环境<select id="nature"><option value="breeze">草地微风</option><option value="leaves">林间树叶</option><option value="birds">远处鸟鸣</option><option value="stream">溪水</option><option value="night">夜虫</option><option value="">关闭</option></select></label>
<label>音乐<input id="musicGain" type="range" value="28"></label><label>环境<input id="ambientGain" type="range" value="13"></label><label>音效<input id="fxGain" type="range" value="85"></label>
</details><div><button id="bag">背包锻造</button><button id="level">升级</button><button id="team">队友救援</button></div>` : ''}</header>
${third ? '<dialog><header><button id="close">返回</button><strong>音效库 · '+catalog.length+' 条</strong></header></dialog>' : ''}
<footer><nav></nav><div><button id="play">暂停</button><button id="dense">密集怪潮</button><button id="crit">试听暴击</button><button id="burst">试听群杀</button></div>
${third ? '<div><button id="awake">觉醒</button><button id="leader">首领演示</button><button id="loot">掉落试听</button><button id="library">音效库</button></div><small id="cue"></small>' : ''}</footer>
<section><button disabled id="go">正在加载…</button><b>模拟怪潮 · 不读写存档</b></section></main>
<script id="data" type="application/json">${JSON.stringify({images,sounds,catalog})}</script>
<script>${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></html>`);
