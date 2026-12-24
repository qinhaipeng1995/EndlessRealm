// 独立试玩。使用正式候选的游戏脚本和基础图集，预置数据只在本页内存生效。
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { garden } from '../tests/eq02-scenes.mjs';

const modes = [
    ['field','战场对比','点「继续冒险」，再点下方拾取卡的「对比」。看清攻击从 59 变为 54 后，任选保留当前或一键换回。'],
    ['bag','旧装保护','点「继续冒险」，打开右上角背包，点「快捷分解」。点第一格的青玉盾，试试仅本次选中，晶石预览从 3 变为 4。再点一次可以取消。'],
    ['full','满包换回','点「继续冒险」，打开右上角背包，翻到第二页，点星砂戒指的青玉盾。背包已满也能直接互换。'],
    ['error','保存失败','点「继续冒险」，打开右上角背包，点第一格的青玉盾。首次换回模拟保存失败，检查原装备仍在，然后点「重试」。'],
];
const states = Object.fromEntries(modes.map(([key])=>[key,garden(key)]));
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
        nav{grid-template-columns:repeat(4,1fr);gap:4px}
        button{padding:4px 0;font-size:min(2.4dvh,14px)}
    }
</style>
<aside><strong>无尽荒境　·　EQ02 独立试玩</strong><h1>旧装保护与一键换回</h1>
<nav>${modes.map(([key,title])=>'<button data-case="'+key+'">'+title+'</button>').join('')}</nav>
<p id="tip"></p><small>切换场景或再次点选即可重置。预置 23 级角色，所有变化仅在本页有效。</small></aside>
<canvas></canvas>`;
const start = `    const snapshots=${JSON.stringify(states)};
    const selected=location.hash.slice(1);
    const mode=Object.hasOwn(snapshots,selected)?selected:'field';
    const memory=new Map([['endless-realm.mini.wx.v1',JSON.stringify({version:1,platform:'wx',battle:snapshots[mode]})]]);
    const tips=${JSON.stringify(Object.fromEntries(modes.map(([key,,tip])=>[key,tip])))};
    document.getElementById('tip').textContent=tips[mode];
    document.querySelectorAll('[data-case]').forEach(button=>{
        button.setAttribute('aria-current',String(button.dataset.case===mode));
        button.onclick=()=>{location.replace('#'+button.dataset.case);location.reload()};
    });
    let failOnce = mode === 'error';
    function saveLocal(k,v) {
        if (failOnce && JSON.parse(v).battle?.inventory.worn[6] === 19) {
            failOnce = false;
            throw Error('试玩模拟保存失败');
        }
        memory.set(k,v);
    }
    function readLocal(key){return memory.get(key)}
`;
const preview=await readFile('build/mini/mini-wx.html','utf8');
const html=preview.replace('晨曦谷 · 小游戏本地触控预览','无尽荒境 · 旧装保护与一键换回试玩')
    .replace('<canvas></canvas>',()=>shell)
    .replace(/    const slot=new URLSearchParams[\s\S]*?(?=    const wx=)/,()=>start)
    .replace('setStorageSync:(k,v)=>localStorage.setItem(prefix+k,v)','setStorageSync:saveLocal')
    .replace(/    if\(location.protocol==='http:'[\s\S]*?(?=    for\(const \[name,event\])/, '');
if (html.includes('localStorage') || !html.includes("const snapshots=") || html.includes('wx.request=')) throw Error('试玩隔离失败');
await mkdir('build/eq02',{recursive:true});
await writeFile('build/eq02/旧装保护与换回试玩.html',html);
