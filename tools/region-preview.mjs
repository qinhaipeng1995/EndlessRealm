import { build } from 'esbuild';
import { resolve } from 'node:path';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = 'build/region_party';
const dir = root + '/build/mini/wx/assets/';
const cdn = root + '/build/hd/cdn/';
const hd = JSON.parse(readFileSync(cdn + 'manifest.json', 'utf8'));
const images = {};
for (const file of readdirSync(dir)) {
    if (!file.endsWith('.webp') || file.startsWith('wardrobe')) continue;
    const name = file.slice(0, -5);
    const asset =
        hd[name] &&
        [
            'region_forms',
            'hero_moves',
            'mage',
            'hero_states',
            'guide_book',
        ].includes(name)
            ? cdn + hd[name].path
            : dir + file;
    images[name] =
        'data:image/webp;base64,' + readFileSync(asset).toString('base64');
}
const bundle = await build({
    write: false,
    bundle: true,
    minify: true,
    stdin: {
        resolveDir: resolve(root),
        contents: `
import {Bestiary} from './client/mini/bestiary.ts';
async function init(){
    const canvas=document.querySelector('canvas');
    const g=canvas.getContext('2d');
    g.scale(2,2);
    const images=${JSON.stringify(images)};
    await Promise.all(Object.keys(images).map(async name=>{
        const img=new Image();img.src=images[name];
        await img.decode();images[name]=img;
    }));
    let book,queued=false;
    function reset(){
        book=new Bestiary();
        book.touch(236,108);
    }
    function render(){
        if(queued||document.hidden)return;
        queued=true;
        requestAnimationFrame(now=>{
            queued=false;
            if(document.hidden)return;
            book.drill?.update(now);
            g.drawImage(images.turf,0,0,390,693);
            book.draw(g,images);
            if(book.drill?.playing)render();
        });
    }
    function at(event){
        const r=canvas.getBoundingClientRect();
        return [(event.clientX-r.left)*390/r.width,(event.clientY-r.top)*693/r.height];
    }
    canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId);
        const [x,y]=at(e);
        if(book.touch(x,y,false,e.pointerId)==='close')reset();
        render();
    };
    canvas.onpointermove=e=>{
        if(!book.drill?.held)return;
        const [x,y]=at(e);book.drill.move(e.pointerId,x,y);
    };
    canvas.onpointerup=e=>book.drill?.release(e.pointerId);
    canvas.onpointercancel=()=>{book.drill?.suspend();render()};
    document.onvisibilitychange=()=>{book.drill?.suspend();render()};
    reset();render();
    document.body.dataset.ready='1';
}
init();`,
    },
});
writeFileSync(
    root + '/regions.html',
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>晨曦谷 · 地域试炼</title>
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#0d3432}canvas{width:min(100vw,56.27dvh);display:block;touch-action:none;user-select:none}</style>
<canvas width="780" height="1386" aria-label="地域试炼，点选怪物再点下方详情，点插画试打"></canvas><script>${bundle.outputFiles[0].text}</script></html>`,
);
