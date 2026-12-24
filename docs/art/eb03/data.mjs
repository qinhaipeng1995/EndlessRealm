// 只导出离线审稿数据到标准输出，无游戏入口。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here = file => new URL(file,import.meta.url);
const paths = [[],['--wide'],['--wide','--anchor']].map(flags=>JSON.parse(execFileSync(
    process.execPath,[fileURLToPath(here('bridge.mjs')),'--frames',...flags],{encoding:'utf8'})));
const csv = name => {
    const [keys,...rows]=readFileSync(here(name+'.csv'),'utf8').trim().split(/\r?\n/).map(r=>r.split(','));
    return rows.map(row=>Object.fromEntries(row.map((v,i)=>[keys[i],isNaN(+v)?v:+v])));
};
const r1=csv('focused'), control=csv('pressure'), stress=csv('stress');
assert.equal(r1.length,156);
assert.equal(stress.length,117);
for (const [i,r] of r1.entries()){
    if(['old','hit'].includes(r.plan)) assert.deepEqual(r,control[i]);
    if(r.plan==='old'){
        const t=stress.find(v=>v.profile===r.profile&&v.w===r.w&&v.mode===r.mode&&v.plan===r.plan);
        for(const k of Object.keys(t))assert.equal(r[k],t[k]);
    }
}
const names=['剑士','御剑使','血怒战士','元素术士'];
const dose = (hp,def) => [0.006,0.012,0.02,0.03,0.04,0.04].map(rate=>
    Math.max(1,Math.round(hp*rate*Math.max(.65,200/(200+def)))));
const gear=names.map((name,i)=>{
    const {max,def}=r1.find(r=>r.profile===i);
    const ticks=dose(max,def);
    return {name,max,def,ticks,total:ticks.reduce((a,b)=>a+b,0)};
});
for (const [i,p] of paths.entries()) {
    assert.equal(p.frames.length,61);
    assert.equal(p.frames[60][1],p.acting);
    console.error(['公共','宽桥','引导'][i],p.near,p.acting,p.hits);
}
console.error(gear);
console.log('const study = '+JSON.stringify({paths,gear,rows:r1.map(({profile,w,mode,plan,hits,impact,healed,hp,deaths,shooters,rangedHits,lowest})=>
    ({profile,w,mode,plan,hits,impact,healed,hp,deaths,shooters,rangedHits,lowest}))})+';');
