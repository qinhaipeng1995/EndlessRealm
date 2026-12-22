import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const root = 'build/party_awake';
const dir = root + '/build/mini/wx/assets/';
const assets = {};
for (const file of readdirSync(dir)) {
    if (!file.endsWith('.webp') || /^(guide_book|wardrobe_)/.test(file))
        continue;
    assets[file.slice(0, -5)] =
        'data:image/webp;base64,' + readFileSync(dir + file).toString('base64');
}
const result = await build({
    bundle: true,
    minify: true,
    write: false,
    stdin: {
        resolveDir: resolve(root),
        contents: `
import {SkillDemo} from './client/mini/demo.ts';
async function run(){
    const images=${JSON.stringify(assets)};
    await Promise.all(Object.keys(images).map(async key=>{
        const img=new Image();
        img.src=images[key];
        await img.decode();
        images[key]=img;
    }));
    const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
    g.scale(2,2);
    const menu=document.querySelector('main');
    let demo,scheduled=false;
    function schedule(){
        if(scheduled||!demo||document.hidden)return;
        scheduled=true;
        requestAnimationFrame(now=>{
            scheduled=false;
            if(!demo||document.hidden)return;
            demo.update(now);
            demo.draw(g,images,false);
            if(demo.playing)schedule();
        });
    }
    const buttons=document.querySelectorAll('button');
    buttons.forEach((btn,i)=>{
        btn.disabled=false;
        btn.onclick=()=>{
            demo=new SkillDemo(i<2?'剑士':'法师',2,btn.dataset.job);
            menu.hidden=true;
            canvas.hidden=false;
            schedule();
        };
    });
    function close(){
        demo=undefined;canvas.hidden=true;menu.hidden=false;
    }
    canvas.onpointerdown=e=>{
        const rect=canvas.getBoundingClientRect();
        if(demo.touch((e.clientX-rect.left)*390/rect.width,(e.clientY-rect.top)*693/rect.height)==='close')close();
        else schedule();
    };
    document.onvisibilitychange=schedule;
    document.onkeydown=e=>{if(e.key==='Escape')close()};
}
run();
`,
    },
});
const { SKILLS } = await import('../configs/skills.ts');
const buttons = Object.entries(SKILLS.branches)
    .map(
        ([job, [, name]]) =>
            '<button disabled data-job="' +
            job +
            '"><strong>' +
            job +
            '</strong><span>' +
            name +
            '　›</span></button>',
    )
    .join('');
writeFileSync(
    root + '/trial.html',
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>晨曦谷 · 四职业试招</title><style>
body{display:grid;margin:0;place-items:center;background:#163e50;min-height:100dvh;font:16px system-ui;color:#164359}
main{background:#e0f5ee;border-radius:26px;width:min(82vw,340px);padding:22px}
h1{font-size:25px;margin:0}p{line-height:1.6;font-size:14px}
button{display:flex;align-items:center;justify-content:space-between;width:100%;border:0;border-radius:15px;background:#fcfffa;color:#164359;cursor:pointer;padding:17px;margin:10px 0;font-size:16px}
button:hover,button:focus{background:#087d79;color:white}span{font-size:14px}
canvas{width:min(100vw,56.27dvh);touch-action:none;cursor:pointer}</style>
<main><h1>晨曦谷 · 职业试招</h1><p>选一个职业，在同一组固定靶上对比常态和觉醒。点右上角的 × 返回选人。</p>${buttons}<p>独立演示 · 使用基础画质 · 不读写游戏存档</p></main>
<canvas hidden width="780" height="1386"></canvas><script>${result.outputFiles[0].text}</script></html>`,
);
