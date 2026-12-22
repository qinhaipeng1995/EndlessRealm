import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = 'build/peer_motion';
const files = {};
for (const key of ['hero_moves', 'hero_states', 'mage', 'run_legs', 'turf']) {
    files[key] =
        'data:image/webp;base64,' +
        readFileSync(root + '/build/mini/wx/assets/' + key + '.webp').toString(
            'base64',
        );
}
const { outputFiles } = await build({
    stdin: {
        contents: `
import * as painters from './client/mini/peers.ts';
import {advanceGait,Gait} from './client/motion.ts';
import {RULES} from './configs/battle.ts';
async function main(){
    const images=${JSON.stringify(files)};
    await Promise.all(Object.keys(images).map(async key=>{
        const img=new Image();
        img.src=images[key];
        await img.decode();
        images[key]=img;
    }));
    const g=document.querySelector('canvas').getContext('2d');
    g.scale(2,2);
    const b={timer:0,player:{x:180,y:184}};
    const players=Array.from({length:6},(_,i)=>({
        player:{x:60+120*(i%3),y:i<3?142:303},seat:i<3?1:2,job:i<3?'剑士':'法师',
        hp:100,maxHealth:100,facing:1,moving:i%3===0,walk:new Gait(),
    }));
    let last=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    const button=document.querySelector('button'),slider=document.querySelector('input');
    function draw(t){
        b.timer=t;
        slider.value=Math.floor(t%2400);
        g.drawImage(images.turf,0,0,360,360);
        g.fillStyle='#163e37ca';
        g.fillRect(0,0,360,39);
        g.textAlign='center';g.textBaseline='middle';g.font='bold 15px sans-serif';
        g.fillStyle='#fff';
        ['跑动','受击','倒地'].forEach((name,i)=>g.fillText(name,60+i*120,20));
        for(const [i,p] of players.entries()){
            if(i%3===0){
                const speed=i===0?1:0.68;
                const u=(t*speed*RULES.speed/1000+32)%88;
                p.player.x=38+Math.min(u,88-u);
                p.facing=u<44?1:-1;
                advanceGait(p.walk,p,t);
            }else if(i%3===1){
                const age=(t+60)%1200;
                p.hurtMs=age<150?age:undefined;
                p.hp=age<720?63:100;
            }else{
                p.hp=0;p.downMs=5800-t%5000;p.rescueMs=t%1500;
            }
        }
        painters.drawPeers(g,b,players,images);
        painters.drawPeerLabels?.(g,b,players,false);
    }
    function frame(now){
        if(playing)draw(b.timer+Math.min(34,now-last));
        last=now;
        requestAnimationFrame(frame);
    }
    function caption(){button.textContent=playing?'暂停动作':'播放动作'}
    button.onclick=()=>{playing=!playing;caption()};
    slider.oninput=e=>{
        playing=false;caption();
        const target=Number(e.target.value);
        for(const [idx,p] of players.entries()){
            if(!p.moving)continue;
            p.walk=new Gait();
            const speed=idx===0?1:0.68;
            for(let t=0;t<target;t+=16){
                const u=(t*speed*RULES.speed/1000+32)%88;
                p.player.x=38+Math.min(u,88-u);
                p.facing=u<44?1:-1;
                advanceGait(p.walk,p,t);
            }
        }
        draw(target);
    };
    caption();draw(0);document.body.dataset.ready="1";requestAnimationFrame(frame);
}
main();`,
        resolveDir: resolve(root),
    },
    minify: true,
    bundle: true,
    write: false,
});
writeFileSync(
    root + '/poses.html',
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>晨曦谷 · 队友动作</title>
<style>body{color:#16443c;background:#eef7ec;margin:0;font:16px system-ui}main{max-width:580px;margin:auto;padding:16px}h1{font-size:24px}canvas{width:100%;border-radius:22px}button{font:inherit;border:none;background:#087a66;color:white;border-radius:26px;padding:10px 20px}footer{display:flex;gap:18px;align-items:center;margin-top:18px}input{flex:1;min-width:0;accent-color:#087a66}p{line-height:1.55}</style>
<main><h1>晨曦谷 · 队友动作</h1><p>上排为剑士，下排为法师。拖动时间条慢看受击，跑动按实际位移换帧。</p>
<canvas width="720" height="720" aria-label="双职业动作演示"></canvas><footer><button></button><input type="range" aria-label="演示时间" min="0" max="2399" value="0"></footer>
<p>本地动作演示使用游戏基础图和模拟数据。不会连接服务器或修改角色存档。</p></main>
<script>${outputFiles[0].text}</script></html>`,
);
