import {zipSync,unzipSync} from 'fflate';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {dir,art,r4,r5} from './revision.mjs';
const files={};
if(r4)files['compare_front.png']=readFileSync(art+'compare_front.png');
if(r5){
    files['steps.png']=readFileSync(art+'steps.png');
    files['models/baseline_overlap.json']=readFileSync(dir+'baseline_overlap.json');
}
const overlap=JSON.parse(readFileSync(dir+'overlap.json','utf8'));
assert.equal(Object.keys(overlap).length,r4?18:9);
for (const samples of Object.values(overlap))assert.equal(samples.length,0);
const verified=JSON.parse(readFileSync(dir+'verified.json','utf8'));
assert.ok(verified.frames===109&&verified.hit.visibleFraction>.89&&verified.minProjection>.78);
for(const name of ['charge','small']){
    const b=readFileSync(art+name+'.webp');
    let frames=0,duration=0;
    for(let p=12;p<b.length;){
        const n=b.readUInt32LE(p+4);
        if(b.toString('ascii',p,p+4)==='ANMF'){
            frames++;
            duration+=b.readUIntLE(p+20,3);
        }
        p+=8+n+(n%2);
    }
    assert.equal(frames,54);
    assert.equal(duration,2250);
}
for (const file of ['index.html','study.js','track.js','three-license.txt','target.png','jade_high.js','jade_low.js','jade_battle.js']) {
    files[file]=readFileSync(dir+file);
}
for (const file of ['charge.webp','small.webp','review.png','clay.png','compare.png','compare_side.png']) {
    files[file]=readFileSync(art+file);
}
for(const file of ['jade_high.glb','jade_low.glb','jade_battle.glb','verified.json','overlap.json']){
    files['models/'+file]=readFileSync(dir+file);
}
files['readme.txt']=Buffer.from(`御剑使 · 青霜疾行　JV01-E02 R3 立体动作审稿
请完整解压，用支持 WebGL 2 的浏览器打开 index.html。起始画面停在出剑瞬间。
点击播放或拖动进度条，左右拖动角色可换观察角度。白模便于观察侧面，飞剑可单独隐藏。
charge.webp 是循环动图，small.webp 是缩小预览。review.png 左侧是实际模型，右侧是 R2 概念图。
compare.png 和 compare_side.png 展示 R2、R3 与概念图对照。
models 内三档 GLB 均含 JadeCharge 完整循环及持剑、出招、回防片段。
场景光照、草地、三把飞剑及其光尾在预览页中绘制，不随 GLB 导出。
角色采用镜像朝向。展示动作在原地播放，暂未接入移动、战斗与换装。
`);
if(r4)files['readme.txt']=Buffer.from(files['readme.txt'].toString().replace('JV01-E02 R3','JV01-E02 R4').replace('展示 R2、R3','展示 R3、R4')+'金边、腰扣、流苏与主剑花饰已随模型导出。细发高光和面部补光使用预览页材质。\n');
if(r5)files['readme.txt']=Buffer.from(files['readme.txt'].toString().replace('JV01-E02 R4','JV01-E02 R5').replace('展示 R3、R4','展示 R4、R5')+'steps.png 可同机位对照蹬地、腾空和前脚落地。围巾和下摆变形已随三档模型导出，足底阴影由预览页按鞋底采样绘制。\n');
const archive=dir+'jv01_e02_review.zip';
writeFileSync(archive,zipSync(files,{level:5}));
const data=readFileSync(archive);
const back=unzipSync(data);
assert.deepEqual(Object.keys(back).sort(),Object.keys(files).sort());
for(const [name,bytes] of Object.entries(files))assert.ok(bytes.equals(back[name]),name);
console.log('Verified archive',Object.keys(files).length,'files',data.length,'bytes');
