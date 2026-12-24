import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';

// 固定输入复核同帧图层。使用游戏地表、角色、预警和绘制函数，不修改玩家数据。
const path = 'build/sk02/quality.html';
const bundle = await build({
    bundle: true,
    write: false,
    stdin: {
        resolveDir: process.cwd(),
        loader: 'ts',
        contents: `
import { full } from './tests/sk02-scenes.mjs';
import { drawField } from './client/mini/field.ts';
import { MINI } from './configs/mini.ts';
import { style } from './client/skillQuality.ts';
import { drawQuality,tapQuality } from './client/mini/hdPanel.ts';
const g=document.querySelector('canvas').getContext('2d');
g.scale(2,2);
const images={};
window.ready=Promise.all(MINI.assets.map(async name=>{
    const img=new Image();
    img.src='../mini/wx/assets/'+name+'.webp';
    await img.decode();
    images[name]=img;
}));
const hd={open:true,quality:2,mode:0,status:'',wifi:true};
window.frame=i=>{
    const b=full();
    const p=b.player;
    const at=(x,y)=>({x:p.x+x,y:p.y+y});
    const e=b.enemies[0];
    b.enemies=[[-115,128],[-124,-32],[99,-124],[17,-156],[-95,83],[-19,139],[114,103],[149,34],[143,-51],[108,211],[35,174],[-146,191],[-30,-195],[50,-203]].map(([x,y],j)=>({...e,...at(x,y),id:j+10}));
    const ram=b.enemies[0];
    ram.kind='ram';ram.warning={type:'dash',...at(28,25),radius:41,left:445,total:850};
    const peer={player:at(-121,-110),hp:130,maxHealth:130,job:'法师',level:18,seat:2,facing:1,ready:false,downMs:0,rescueMs:0,moving:false,lightning:[at(-121,-110),at(17,-156),at(99,-124),at(143,-51)]};
    b.effects=[
        {...p,kind:'ring',amount:183,time:184,angle:0,rank:5},
        {...p,kind:'moon',amount:250,time:106,angle:-.46,rank:5},
        ...[100,100,68].map((amount,j)=>({...at(94,-34),kind:'hit',sourceSkill:3,targetId:11,channel:'physical',time:80-j*24,angle:0,amount})),
        {...at(144,39),kind:'hit',channel:'physical',time:66,angle:0,amount:124},
    ];
    tapQuality(hd,139+i*83,201);
    g.clearRect(0,0,390,693);
    let total='',alpha=-1;
    const text=CanvasRenderingContext2D.prototype.fillText;
    const stroke=CanvasRenderingContext2D.prototype.stroke;
    g.fillText=function(msg,...args){if(msg.includes('×'))total=msg;return text.call(this,msg,...args)};
    g.stroke=function(...args){if(this.strokeStyle==='#9929ff')alpha=this.globalAlpha;return stroke.call(this,...args)};
    drawField(g,b,images,b.timer,[peer]);
    return [style.level,total,alpha,b.effects.length];
};
window.settings=()=>drawQuality(g,hd);
`,
    },
});
writeFileSync(
    path,
    '<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{width:390px;height:693px;display:block}</style><canvas width=780 height=1386></canvas><script>' +
        bundle.outputFiles[0].text +
        '</script>',
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 693 },
        deviceScaleFactor: 1.5,
    });
    await page.goto(pathToFileURL(path).href);
    await page.evaluate(() => window.ready);
    for (let i = 0; i < 3; i++) {
        const [level, number, alpha, count] = await page.evaluate(
            (i) => window.frame(i),
            i,
        );
        assert.equal(level, i);
        assert.equal(number, '268 ×3');
        assert.equal(count, 6);
        assert.ok(
            Math.abs(alpha - [0.43, 0.26, 0.09][i]) < 0.001,
            'opacity ' + alpha,
        );
        await page.screenshot({
            path: 'build/sk02/shots/quality_' + i + '.png',
        });
    }
    await page.evaluate(() => window.settings());
    await page.screenshot({ path: 'build/sk02/shots/quality_settings.png' });
    console.log('固定帧三档画质、队友导雷透明度、飘字及事件数通过');
} finally {
    await browser.close();
}
