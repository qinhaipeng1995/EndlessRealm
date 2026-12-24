import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {looks} from './looks.mjs';

const out='build/dev16/JV01-E/';
mkdirSync(out,{recursive:true});
const src=resolve('tools/jade/sword');
const url=pathToFileURL(resolve('build/dev16/JV01-D4/index.html')).href;
const stage=readFileSync(src+'/stage.mjs','utf8').replace('ADVANCED?swordLight','false?swordLight')
    .replace('const finished=new Set()', `
        const parts={};
        asset.scene.traverse(o=>{
            const node=asset.parser.json.nodes[asset.parser.associations.get(o)?.nodes];
            if(node?.mesh!==undefined)parts[node.name]=o;
        });
        const finished=new Set()`)
    .replace('return {key,tier,obj:', 'return {parts,key,tier,obj:');
const bundle=await build({
    stdin:{contents:stage+"\nimport {resolve as layers,allParts} from '../outfits/slots.mjs';\nwindow.study="+render.toString(), resolveDir:src},
    bundle:true, write:false,define:{ADVANCED:'true',FINISH:'true'}
});
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    page.on('pageerror',e=>console.log(e.message));
    page.on('console',e=>{if(e.type()==='error') console.log(e.text().slice(-320))});
    writeFileSync(out+'bake.html',readFileSync(new URL(url),'utf8').replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="'+url+'">').replace('<script src="stage.js"></script>',''));
    await page.goto(pathToFileURL(resolve(out+'bake.html')).href,{timeout:120000});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    await page.waitForSelector('canvas[data-suit=original]',{timeout:180000});
    for(const [i,look] of looks.entries()){
        const report=await page.evaluate(async sets=>window.study(sets),look.sets);
        const bytes=Buffer.from(report.data.split(',')[1],'base64');
        delete report.data;
        for(const w of [176,192]){
            writeFileSync(out+'suit'+i+'_'+w+'.webp',Buffer.from(report.variants[w].split(',')[1],'base64'));
        }
        delete report.variants;
        report.size=bytes.length;
        writeFileSync(out+'suit'+i+'.webp',bytes);
        writeFileSync(out+'suit'+i+'.json',JSON.stringify(report,null,2));
        console.log(i,bytes.length,report.bounds,report.visible);
    }
} finally {await browser.close()}

async function render(sets){
    renderer.setSize(480,480,false);
    const bare=sets.every(n=>n<0);
    model.obj.visible=bare;
    if(!bare&&!window.sets3d){
        window.sets3d=[];
        const rig=model.obj.getObjectByName('HairFace').skeleton;
        for(const key of ['wind','star','jade']){
            const set=await parse(key,'high');
            set.obj.traverse(o=>{
                if(!o.isSkinnedMesh)return;
                if(o.skeleton.bones.some((joint,j)=>joint.name!==rig.bones[j].name))throw Error('骨架不匹配');
                o.bind(rig,o.bindMatrix);
            });
            scene.add(set.obj);
            window.sets3d.push(set);
        }
    }
    const visible=bare?[]:layers(sets);
    const items=window.sets3d||[];
    items.forEach(({parts},i)=>{
        for(const part of allParts(i)){
            const mesh=parts[part];
            if(!mesh&&!visible[i].includes(part))continue;
            if(!mesh)throw Error('缺少部件 '+i+' '+part);
            mesh.visible=visible[i].includes(part);
        }
    });
    const sk=model.obj.getObjectByName('HairFace').skeleton;
    const upper=sk.bones.filter(b=>!/^Root|Thigh|Shin|Sole|Boot|Skirt/.test(b.name));
    const a=28*Math.PI/180;
    camera.zoom=.9;
    camera.position.set(.101-5*Math.sin(a),0,.165+5*Math.cos(a));
    camera.lookAt(.101,0,.165);
    camera.updateProjectionMatrix();
    halo.visible=false;
    const cell=208;
    const atlas=document.createElement('canvas');
    atlas.width=cell*9;
    atlas.height=cell*8;
    const g=atlas.getContext('2d',{willReadFrequently:true});
    g.imageSmoothingQuality='high';
    const standing=[78,82,87,92,67,69,72,53,104,105,107,109,111,119.5,121,123,125,127,135,136,138,140,142,144];
    const bounds=[cell,cell,0,0];
    for(let n=0;n<72;n++){
        const phase=6+1.5*(n%12);
        const pose=n<24?standing[n]:[phase,29,33,36][Math.floor(n/12)-2];
        for(const item of [model,...items]){
            item.action.paused=false;
            item.mixer.setTime(pose/24);
        }
        if(n>=36){
            const transforms=upper.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
            model.mixer.setTime(phase/24);
            upper.forEach((b,i)=>{
                b.position.copy(transforms[i][0]);
                b.quaternion.copy(transforms[i][1]);
                b.scale.copy(transforms[i][2]);
            });
        }
        renderer.render(scene,camera);
        const x=n%9*cell,y=Math.floor(n/9)*cell;
        g.drawImage(canvas,24,24,432,432,x,y,cell,cell);
        const rgba=g.getImageData(x,y,cell,cell).data;
        for(let k=3;k<rgba.length;k+=4)if(rgba[k]>25){
            const j=k>>2,u=j%cell,v=Math.floor(j/cell);
            bounds[0]=Math.min(bounds[0],u);
            bounds[1]=Math.min(bounds[1],v);
            bounds[2]=Math.max(bounds[2],u);
            bounds[3]=Math.max(bounds[3],v);
        }
    }
    const data=atlas.toDataURL('image/webp',.88);
    const costs={};
    const variants={};
    for(const w of [152,176,192]){
        const c=document.createElement('canvas');
        c.width=9*w;c.height=8*w;
        const pen=c.getContext('2d');
        pen.imageSmoothingQuality='high';
        pen.drawImage(atlas,0,0,c.width,c.height);
        const sheet=c.toDataURL('image/webp',.81);
        costs[w]=atob(sheet.split(',')[1]).length;
        if(w>152)variants[w]=sheet;
    }
    return {data,cell,bounds,visible,costs,variants};
}
