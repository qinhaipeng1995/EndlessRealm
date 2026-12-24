// 独立试玩。使用正式候选的游戏脚本和基础图集，预置数据只在本页内存生效。
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { scene, sample } from '../tests/eq01-scenes.mjs';

const modes = [
    ['settings','背包开关','点「继续冒险」，打开右上角背包，再点「整理」旁的「自动」。开启自动分解时可以先取消，查看哪些装备会留下。'],
    ['fill','补空位','点「继续冒险」。戒指栏原本为空，普通晨风戒指直接戴上，攻击增加 10。点提示卡查看已穿戴的戒指。'],
    ['upgrade','自动换装','点「继续冒险」。蓝戒指比原来的白戒指多 5 点攻击。打开背包能找到换下的白戒指。'],
    ['keep','留包对比','点「继续冒险」。新戒指能增加 2 点防御，却会少 6 点攻击。点「对比」自行决定。'],
    ['salvage','白装分解','本例已预先开启自动分解。点「继续冒险」，三枚无用白戒指合计返还 3 颗晶石。打开背包查看自动设置。'],
    ['full','满包保护','本例背包已满。点「继续冒险」，新戒指会留在地面。手动腾出空格后再靠近就能换上。'],
];
const states = Object.fromEntries(modes.map(([key])=>[key,key==='settings'?sample():scene(key)]));
const shell = `<style>
    body{background:radial-gradient(ellipse at 25% 35%,#32644e,#123c37 48%,#0a2829);color:#f7f4dc;display:flex;justify-content:center;gap:clamp(30px,5vw,86px);align-items:center;font:16px/1.75 "Microsoft YaHei",sans-serif}
    aside{max-width:345px;padding-left:12px}
    aside strong{font-size:14px;letter-spacing:2px;color:#c4e89b}
    aside h1{font-size:clamp(26px,3vw,42px);line-height:1.3;margin:14px 0 22px}
    nav{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    button{font:inherit;font-weight:bold;cursor:pointer;background:#ffffff0d;color:#eff8dd;border:1px solid #b2dfb84d;padding:9px 12px;border-radius:16px}
    button[aria-current=true]{background:linear-gradient(#fff5cf,#f5cb79);color:#603d24;border-color:#fff5cb}
    button:hover{border-color:#ffe9b4}
    aside p{min-height:6em;color:#eef9ec}
    aside small{display:block;color:#acd0bf}
    canvas{border-radius:22px;box-shadow:0 15px 55px #021f2496;height:min(96dvh,940px);width:min(53vw,49dvh,445px)}
    @media(max-width:740px){
        body{flex-direction:column-reverse;gap:8px}
        canvas{width:min(100vw,47dvh);height:83.5dvh;border-radius:10px}
        aside{width:min(98vw,490px);padding:0}
        aside h1,aside strong,aside small,aside p{display:none}
        nav{grid-template-columns:repeat(3,1fr);gap:4px}
        button{padding:4px 0;font-size:min(2.4dvh,14px)}
    }
</style>
<aside><strong>无尽荒境　·　EQ01 独立试玩</strong><h1>自动穿戴与分解</h1>
<nav>${modes.map(([key,title])=>'<button data-case="'+key+'">'+title+'</button>').join('')}</nav>
<p id="tip"></p><small>切换场景或再次点选即可重置。预置 23 级角色，所有变化仅在本页有效。</small></aside>
<canvas></canvas>`;
const start = `    const snapshots=${JSON.stringify(states)};
    const selected=location.hash.slice(1);
    const mode=Object.hasOwn(snapshots,selected)?selected:'settings';
    const memory=new Map([['endless-realm.mini.wx.v1',JSON.stringify({version:1,platform:'wx',battle:snapshots[mode]})]]);
    const tips=${JSON.stringify(Object.fromEntries(modes.map(([key,,tip])=>[key,tip])))};
    document.getElementById('tip').textContent=tips[mode];
    document.querySelectorAll('[data-case]').forEach(button=>{
        button.setAttribute('aria-current',String(button.dataset.case===mode));
        button.onclick=()=>{location.replace('#'+button.dataset.case);location.reload()};
    });
    function readLocal(key){return memory.get(key)}
`;
const preview=await readFile('build/mini/mini-wx.html','utf8');
const html=preview.replace('晨曦谷 · 小游戏本地触控预览','无尽荒境 · 自动穿戴与分解试玩')
    .replace('<canvas></canvas>',()=>shell)
    .replace(/    const slot=new URLSearchParams[\s\S]*?(?=    const wx=)/,()=>start)
    .replace('setStorageSync:(k,v)=>localStorage.setItem(prefix+k,v)','setStorageSync:(k,v)=>memory.set(k,v)')
    .replace(/    if\(location.protocol==='http:'[\s\S]*?(?=    for\(const \[name,event\])/, '');
if (html.includes('localStorage') || !html.includes("const snapshots=") || html.includes('wx.request=')) throw Error('试玩隔离失败');
await mkdir('build/eq01',{recursive:true});
await writeFile('build/eq01/自动装备试玩.html',html);
