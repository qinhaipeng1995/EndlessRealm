// 仅用于 WR01 的内存演示。正式构建与用户原存档均不写入任何场景数据。
import { readFileSync as readFile, writeFileSync as write, mkdirSync } from 'node:fs';
import { scene } from '../tests/fbScenes.mjs';
import { createWaves, stepWaves } from '../shared/waves.ts';
import { FRONT_SIZE, frontKey, soloFront } from '../shared/fronts.ts';
import { RULES } from '../configs/battle.ts';
const out='build/wr01/';
mkdirSync(out,{recursive:true});
function setup(name) {
    const b=scene('death');
    const wave=({boss:15,near:12,limit:11,away:18})[name]??14;
    if(name==='away'){
        b.wave=b.waves.wave=14;
        b.player.x+=FRONT_SIZE;
        soloFront(b);
        Object.assign(b.lost.chests.at(-1),b.player);
    }
    b.wave=wave;
    const {zone,pressure}=b.waves;
    b.waves={...createWaves(),zone,pressure};
    b.enemies=[];
    b.front=frontKey(b.player);
    stepWaves(b,0);
    if(name==='boss'){
        const boss=b.enemies.find(e=>e.boss);
        boss.hp=Math.floor(boss.max*.2);
        boss.enraged=true;
        b.defeat={enemy:'星芒女王',move:'star',amount:17};
    }else{
        b.defeat={enemy:'琥珀近卫',move:'sweep',amount:20};
        b.waves.left=2000;
        if(name!=='first')b.waves.retries=1;
        if(name==='rest'){b.waves.phase='rest';b.waves.left=1300;}
    }
    return b;
}
const modes={
    first:['首次倒地','重打第 14 波，回营停留后拖摇杆出营，观察护盾和波次。'],
    retry:['连败回退','点「退回第 12 波练级」，试试取消或确认。'],
    near:['首领后一波','从第 12 波最多退到第 11 波。'],
    limit:['回退下限','第 11 波重试，不会重刷已击败的首领。'],
    boss:['残血首领','星芒女王还剩 20% 生命，回到战场续战。'],
    away:['跨区回营','外圈第 18 波可退到第 16 波，晨曦谷保留第 14 波。'],
    rest:['波间倒地','普通波已通过，返回野外后继续休整。']
};
const states=Object.fromEntries(Object.keys(modes).map(k=>[k,setup(k)]));
function memory(key,platform) {
    const snapshots=Object.fromEntries(Object.entries(states).map(([k,b])=>[k,JSON.stringify(platform?{platform,version:1,battle:b}:b)]));
    return `const cases=${JSON.stringify(snapshots)},trialStorage=new Map([[${JSON.stringify(key)},cases[location.hash.slice(1)]||cases.first]]);
    trialStorage.getItem=k=>trialStorage.get(k)??null;
    trialStorage.setItem=(k,v)=>trialStorage.set(k,String(v));
    trialStorage.removeItem=k=>trialStorage.delete(k);
    `;
}
const read = p=>readFile(p,'utf8');
function save(file,s) {
    if(s.includes('localStorage')||!s.includes('trialStorage=new Map'))throw Error('隔离失败 '+file);
    write(file,s);
}
for (const pf of ['wx','tt']){
    const html=read('build/mini/mini-'+pf+'.html')
        .replaceAll('localStorage','trialStorage')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1'){",'if(false){')
        .replace('<script>',()=>'<script>'+memory('browser-only.endless-realm.mini.'+pf+'.v1',pf));
    save(out+pf+'.html',html);
}
const code=read('client/play.js').replaceAll('localStorage','trialStorage');
save('wr01-web.html',read('index.html').replace('<script src="client/play.js"></script>',()=>'<script>'+memory('endless-realm.preview.'+RULES.version)+code.replaceAll('</script','<\\/script')+'</script>'));
const list=Object.entries(modes).map(([k,[title,note]],i)=>`<article><h2>0${i+1}　${title}</h2><p>${note}</p>
    <a href="wx.html#${k}">微信</a><a href="tt.html#${k}">抖音</a><a href="../../wr01-web.html#${k}">网页</a></article>`).join('');
write(out+'index.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>晨曦营地 · 回营再战</title>
<style>*{box-sizing:border-box}body{background:#edf4e9;color:#143f43;font:16px/1.65 "Microsoft YaHei",sans-serif;max-width:990px;padding:25px 16px;margin:auto}small{font-weight:bold;color:#176d66}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr));gap:16px}article{background:#fffaf0;border-radius:20px;padding:20px;border:1px solid #d8ddc7;box-shadow:0 3px #dce4d3}h2{font-size:18px;margin:0}h1{margin:6px 0}article p{min-height:56px}a{display:inline-block;padding:9px 16px;margin-right:6px;color:#fff;background:#08756b;text-decoration:none;font-weight:bold;border-radius:14px}a:last-child{background:#f7d580;color:#603a12}</style>
<small>无尽荒境　 /　 WR01　独立试玩</small><h1>晨曦营地 · 回营再战</h1><p>微信、抖音点「继续冒险」，网页直接进入场景。使用临时角色，刷新恢复初始场景。建议先看第一项，再试连败回退。</p><main>${list}</main></html>`);
console.log('WR01 · 7 个场景 × 微信、抖音、网页');
