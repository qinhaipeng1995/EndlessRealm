import {visibleParts} from './live.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out='build/dev16/JV01-E/';
const groups=['original','wind','star','jade'].map(id=>{
    const file=readFileSync('build/dev16/JV01-D4/'+id+'/jade_high.glb');
    const g=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
    const hidden=g.scenes[0].extras?.alternatives||[];
    return Object.fromEntries(g.nodes.filter((n,i)=>n.mesh!==undefined&&!hidden.includes(i)).map(n=>[n.name,{}]));
});
const keys=['Sword','Crown','Robe','Trousers','Boots','Necklace','FingerRing','Bracers'];
const supports={HairPin:1,Shoulder:2,SashTabs:2,StarTrail:2,FootPins:4};
const count=4**8;
for(let code=0;code<count;code++){
    const sets=keys.map((_,i)=>((code>>(i*2))&3)-1);
    const parts=visibleParts(groups,sets);
    for(const [i,key] of keys.entries()){
        const owner=sets[i]+1;
        assert.equal(parts[key],(owner===0&&(i===5||i===6))?undefined:owner,key);
    }
    for(const [key,i] of Object.entries(supports)){
        const owner=sets[i]+1;
        assert.equal(parts[key],(!owner||(key==='StarTrail'&&owner!==2))?undefined:owner,key);
    }
    for(const key of ['UpperRibbon','LowerRibbon'])assert.equal(parts[key],parts.Robe);
    for(const key of ['HairFace','HandL','HandR','WristL'])assert.equal(parts[key],0);
    assert.equal(Object.values(groups).flatMap(g=>Object.values(g)).filter(m=>m.visible).length,Object.keys(parts).length);
}
const sheets=groups.map((_,i)=>JSON.parse(readFileSync(out+'suit'+i+'.json')));
const margin=sheets.map(({bounds:[l,t,r,b],cell})=>Math.min(l,t,cell-1-r,cell-1-b));
assert.ok(margin.every(m=>m>0));
const bytes=JSON.parse(readFileSync('build/integration_16_0_3/build/mini/wx-sizes.json'));
const current=readFileSync('build/integration_16_0_3/client/assets/jade.webp').length;
const prices=[152,176,192,208].map(w=>{
    const files=sheets.map(s=>w===208?s.size:s.costs[w]);
    const all=files.reduce((a,b)=>a+b,0);
    return {w,files,all,decodedOneMiB:+(w*w*72*4/1048576).toFixed(2),heroesWithOne:bytes.heroes-current+Math.max(...files),heroesWithAll:bytes.heroes-current+all};
});
const report={count,margin,prices};
console.log(report);
writeFileSync(out+'audit.json',JSON.stringify(report,null,4)+'\n');
