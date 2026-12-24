import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeJadeFit } from '../client/jadeFitting.ts';
import { jadeStill } from '../client/jadeStill.ts';
import { Hd } from '../client/mini/hd.ts';
import { fitShaders } from '../tools/fit-shaders.mjs';
import { compactShaders,packShaders } from '../tools/compact-shaders.mjs';
import { createRequire } from 'node:module';

const parts=JSON.parse(readFileSync('client/assets/jade-fit.json','utf8'));
const empty=()=>({sets:Array(8).fill(-1),glow:0});
test('试衣用 R7 原剑、足底和发束齐全，网页与平台使用同一张贴图',()=>{
    assert.deepEqual(readFileSync('client/assets/jade_idle.webp'),readFileSync('client/mini/assets/jade_idle.webp'));
    assert.equal(parts.length,24);
    assert.equal(JSON.parse(readFileSync('client/assets/jade-portrait.json','utf8')),'data:image/webp;base64,'+readFileSync('client/assets/jade-skin.webp').toString('base64'));
    const rig=makeJadeFit({parts,skin:{}});
    for(const [name] of parts){
        const geo=rig.root.getObjectByName(name).geometry;
        assert(geo.index.array.every(n=>n<geo.attributes.position.count),name);
        for(const attr of Object.values(geo.attributes))assert(attr.array.every(Number.isFinite),name);
        geo.computeBoundingBox();
        if(name==='Boots')assert(Math.abs(geo.boundingBox.min.y+.95)<.001);
    }
    for(let i=0;i<36;i++){
        rig.pose(empty(),Math.PI*i/18,i/10);
        rig.root.updateMatrixWorld();
        assert(Math.abs(rig.center.localToWorld(rig.root.position.clone().set(.101,-.95,.165)).y)<.001);
    }
    rig.dispose();
    assert.equal(rig.root.parent,null);
});
test('八槽试穿与还原分离，三套剑隐藏原剑，颜色及饰品无残留',()=>{
    const rig=makeJadeFit({parts,skin:{}});
    const state=()=>rig.center.children.map(n=>[n.visible,n.visible&&n.material.color.getHex(),n.visible&&n.material.emissive.getHex()]);
    rig.pose(empty(),0,0);
    const initial=state();
    for(const set of [0,1,2])for(let slot=0;slot<8;slot++){
        const look=empty();
        look.sets[slot]=set;
        look.qualities=Array(8).fill(4);
        const before=structuredClone(look);
        rig.pose(look,1.56,2.4);
        assert.deepEqual(look,before);
        assert.notDeepEqual(state(),initial,slot+'');
        for(const part of rig.center.children.filter(n=>n.name.startsWith('Sword_')||n.name==='LotusGuard'))assert.equal(part.visible,slot!==0);
        rig.pose(empty(),-1,3);
        assert.deepEqual(state(),initial);
    }
    rig.dispose();
});
test('低画质图集只在未持装备剑时绘制原剑',()=>{
    const calls=[];
    const g={drawImage:(_,...args)=>calls.push(args[0])};
    jadeStill(g,{height:208},false);
    jadeStill(g,{height:208},true);
    assert.deepEqual(calls,[0,208,0]);
});
test('小游戏衣橱包只在需要时加载，低画质、断网和内存警告可靠回退',async()=>{
    let requested=0,warn,network,kind='none';
    const host={getSystemInfoSync:()=>({pixelRatio:2}),getStorageSync:()=>'',onMemoryWarning:f=>warn=f,
      onNetworkStatusChange:f=>network=f,getNetworkType:o=>o.success({networkType:kind}),
      loadSubpackage:o=>{assert.equal(o.name,'wardrobe');requested++;o.success()},
      getFileSystemManager:()=>({readFile:o=>{assert.equal(o.filePath,'packs/wardrobe/assets/jade-fit.json');o.success({data:JSON.stringify(parts)})}}),
      createImage:()=>({set src(path){assert.equal(path,'packs/wardrobe/assets/jade-skin.webp');this.onload()}})};
    for(const platform of ['wx','tt']){
        kind='none';requested=0;
        const hd=new Hd(host,{base:'',files:{}},platform,()=>{},()=>{});
        await assert.rejects(hd.jadeFitting());
        assert.equal(requested,0);
        kind='wifi';network();
        assert.equal((await hd.jadeFitting()).parts.length,24);
        await hd.jadeFitting();
        assert.equal(requested,1);
        warn();
        assert.equal(hd.quality,1);
        await assert.rejects(hd.jadeFitting());
        assert.equal(requested,1);
    }
});
test('着色器按片段逐字还原，编码结果小于原词典',()=>{
    const path=createRequire(import.meta.url).resolve('three').replace('three.cjs','three.module.js');
    const source=compactShaders(readFileSync(path,'utf8'));
    assert(Buffer.byteLength(fitShaders(source))<Buffer.byteLength(packShaders(source,true)));
});
