import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const flow = process.argv.includes('--flow');
const fitted = flow || process.argv.includes('--fit');
const root = flow
    ? 'build/cape_flow'
    : fitted
      ? 'build/cloth_fit'
      : 'build/party_wear';
const cdn = root + '/build/hd/cdn/';
const manifest = JSON.parse(readFileSync(cdn + 'manifest.json'));
const assets = {};
for (const name of [
    'hero_moves',
    'hero_states',
    'mage',
    'run_legs',
    ...(fitted ? ['cloth_fit'] : []),
]) {
    const file = manifest[name]
        ? cdn + manifest[name].path
        : root + '/build/mini/wx/assets/' + name + '.webp';
    assets[name] =
        'data:image/webp;base64,' + readFileSync(file).toString('base64');
}
const js = await build({
    bundle: true,
    minify: true,
    write: false,
    stdin: {
        resolveDir: resolve(root),
        contents: `
import {drawWearPose,drawPeerWear} from './client/mini/wear.ts';
import {drawActor,anchors,actorFrame} from './client/mini/heroPose.ts';
import {runFrame} from './client/motion.ts';
import {drawRunner,runPart,legFrame} from './client/runner.ts';
import {appearance} from './shared/appearance.ts';
import {GEAR} from './configs/equipment.ts';
async function run(){
    const images=${JSON.stringify(assets)};
    await Promise.all(Object.keys(images).map(async name=>{
        const img=new Image();img.src=images[name];await img.decode();images[name]=img;
    }));
    const dynamic=${flow};
    const grid=document.querySelector('main');
    const cards=[];
    for(let i=0;i<6;i++){
        const mage=i>=3,set=i%3;
        const inventory={items:Array.from({length:8},(_,slot)=>({slot,id:slot+1,set,quality:5,plus:slot===0?12:0})),worn:[1,2,3,4,5,6,7,8]};
        const el=document.createElement('article');
        el.innerHTML='<canvas width="512" height="460"></canvas><b>'+GEAR.sets[set]+' · '+(mage?'法师':'剑士')+'</b>';
        grid.append(el);
        cards.push({mage,inventory,look:appearance(inventory),g:el.firstChild.getContext('2d')});
    }
    let mode=0,remote=true,dressed=true,request=0,volume=true;
    const fabric=document.querySelector('#fabric');
    const grade=document.querySelector('#grade');
    if(fabric){
        for(const control of [fabric,grade])control.onchange=()=>{
            for(const [i,card] of cards.entries()){
                for(const item of card.inventory.items){
                    item.set=fabric.value==='mix'?(i+item.slot+1)%3:i%3;
                    item.quality=Number(grade.value);
                }
                card.look=appearance(card.inventory);
            }
            volume=fabric.value!=='base';
            dressed=true;
            buttons[6].textContent='卸下套装';
            paint(performance.now());
        };
    }
    const play=document.querySelector('#breeze');
    if(play)play.onchange=()=>paint(performance.now());
    function paint(time){
        cancelAnimationFrame(request);
        const phase=time%1350;
        for(const {g,mage,inventory,look} of cards){
            g.clearRect(0,0,512,460);
            g.save();g.translate(22,19);
            g.fillStyle='#173a3b35';
            g.beginPath();g.ellipse(225,389,138,22,0,0,7);g.fill();
            const frame=mode===1?runFrame(time):actorFrame(mode===4,mode===2&&phase<340,mode===2&&phase>=340?phase-340:undefined,false,time,mode===3?45:Infinity);
            const cape=dynamic&&volume&&dressed;
            const clock=dynamic&&mode<3&&(mode!==0||play?.checked)?time:undefined;
            const step=mode===1?time:undefined;
            let pose;
            if(mode===1){
                const part=runPart(mage,frame,0,legFrame(time));
                drawRunner(g,mage?images.mage:images.hero_moves,images.run_legs,part,time,0,0,cape);
                pose=part.anchors;
            }else{
                drawActor(g,images,mage,frame,cape);
                pose=anchors(mage,frame);
            }
            if(dressed){
                const sheet=volume?images.cloth_fit:undefined;
                if(remote)drawPeerWear(g,look,pose,mage,sheet,clock,step);
                else drawWearPose(g,{isMage:mage,inventory},frame,undefined,pose,sheet,clock,step);
            }
            g.restore();
        }
        if(mode===1||mode===2||(mode===0&&play?.checked))request=requestAnimationFrame(paint);
    }
    const buttons=[...document.querySelectorAll('button')];
    buttons.forEach((button,i)=>button.onclick=()=>{
        if(i<5)mode=i;
        if(i===5)remote=!remote;
        if(i===6)dressed=!dressed;
        buttons[5].textContent=remote?'队友视角':'本人视角';
        buttons[6].textContent=dressed?'卸下套装':'穿上套装';
        buttons.slice(0,5).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===mode)));
        paint(performance.now());
    });
    buttons[0].click();document.body.dataset.ready='1';
}
run();`,
    },
});
writeFileSync(
    root + '/outfits.html',
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>晨曦谷 · 套装试衣间</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:22px 12px;max-width:860px;background:#f7f5e8;color:#154b47;font-family:system-ui,"Microsoft YaHei",sans-serif;text-align:center}h1{font-size:clamp(20px,4vw,31px);margin:0 0 6px;letter-spacing:.06em}p{margin:6px 0 14px;color:#47665e;font-size:13px}nav,footer{display:flex;justify-content:center;gap:6px}button{color:#175a56;font-weight:bold;font-size:14px;padding:10px clamp(8px,3vw,22px);border-radius:20px;border:1px solid #c3dace;background:white;cursor:pointer}button[aria-pressed=true],footer button:first-child{background:#08796d;color:white;border-color:#08796d}main{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(5px,1.4vw,14px);margin:15px 0}article{background:radial-gradient(ellipse at 55% 46%,#fff,#c6e8f6);border-radius:18px;padding-bottom:13px;border:2px solid white;box-shadow:0 3px 8px #1c514218}article:nth-child(3n+2){background:radial-gradient(ellipse at 55% 46%,#fff,#e0d0fb)}article:nth-child(3n){background:radial-gradient(ellipse at 55% 46%,#fff,#c2edcb)}canvas{width:100%;display:block}b{font-size:clamp(12px,2.3vw,17px)}
select{color:#175a56;background:white;border:1px solid #c3dace;font:inherit;border-radius:8px;padding:5px;margin:0 4px}
</style><h1>晨曦谷 · 套装试衣间</h1>
${fitted ? '<p><select id="fabric" aria-label="服饰模式"><option value="full">立体套装</option><option value="mix">混搭 · 按上衣分组</option><option value="base">缺图回退</option></select><select id="grade" aria-label="装备品质"><option value="5">史诗</option><option value="4">传说</option><option value="3">神器</option><option value="2">稀有</option><option value="1">精良</option><option value="0">普通</option></select>主手 +12</p>' : '<p>八件史诗装备　·　主手强化 +12　·　离线预览</p>'}
<nav><button>待机</button><button>跑动</button><button>出手</button><button>受击</button><button>倒地</button></nav>
<main></main>${flow ? '<p><label><input type="checkbox" id="breeze"> 待机披风与宝石动效</label></p>' : ''}<footer><button>队友视角</button><button>卸下套装</button></footer>
<p>点击切换视角和穿戴状态，预览不会修改存档。</p><script>${js.outputFiles[0].text}</script></html>`,
);
