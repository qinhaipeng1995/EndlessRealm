// 在集成副本执行。沿用已通过的 R7 待机姿势、表情、材质和八槽坐标。
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'../..');
const src=root+'/tools/jade/charge',base=root+'/build/dev16/JV01-E02-R7',out=base+'-FIT';
mkdirSync(out,{recursive:true});
const read=p=>readFileSync(p,'utf8');
const atlas=read(base+'/atlas.mjs');
const parser=read(src+'/../sword/stage.mjs');
const loader=parser.slice(parser.indexOf('const waiting='),parser.indexOf('function dispose('))
    .replace("script.src=key+'/jade_'","script.src=(key==='original'?'../JV01-D4/original/':'./')+'jade_'")
    .replace("ADVANCED?swordLight","false?swordLight");
const stage=read(base+'/stage.mjs').replace('/*MODEL*/',loader);
const pose=atlas.slice(atlas.indexOf('async function bake(){'),atlas.indexOf('    renderer.shadowMap.enabled=false;'))+
    atlas.slice(atlas.indexOf('    pose(old,77);'),atlas.indexOf('        camera.zoom=1;')).replace('n<72','n<1')+
    'return save({sk,blade,model,sword,vertices,byName});}}';
const code=await build({stdin:{contents:stage+'\n'+pose+'\nwindow.bake=bake;\n'+save.toString(),resolveDir:src},
    bundle:true,write:false,define:{R4:'true',R5:'true',FINISH:'true',FINE:'true'}});
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
try{
    const page=await browser.newPage();
    page.on('pageerror',console.error);
    page.on('console',m=>{if(['error','log'].includes(m.type()))console.log(m.text().slice(-240))});
    for(const tier of ['battle','high']){
        await page.goto(pathToFileURL(base+'/bake.html').href+'?tier='+tier);
        await page.addScriptTag({content:code.outputFiles[0].text});
        await page.waitForSelector('canvas[data-ready]',{timeout:120000});
        const data=await page.evaluate(()=>window.bake());
        const {info,parts,skin,flat,full,anchors}=data;
        writeFileSync(out+'/'+tier+'.json',JSON.stringify(info,null,2));
        writeFileSync(out+'/'+tier+'.png',Buffer.from(full.split(',')[1],'base64'));
        if(tier==='battle'){
            const buf=JSON.stringify(parts);
            writeFileSync('client/assets/jade-fit.json',buf);
            console.log('mesh bytes',buf.length);
        }else{
            const tex=Buffer.from(skin.split(',')[1],'base64');
            console.log('skin',tex.length);
            writeFileSync('client/assets/jade-skin.webp',tex);
            writeFileSync('client/assets/jade-portrait.json',JSON.stringify(skin));
            const pic=Buffer.from(flat.split(',')[1],'base64');
            console.log('idle',pic.length,anchors);
            writeFileSync('client/mini/assets/jade_idle.webp',pic);
            writeFileSync('client/assets/jade_idle.webp',pic);
            writeFileSync('client/jadeIdle.ts','// tools/bake-jade-fit.mjs · 444 坐标，原剑单独一格。\nexport const JADE_IDLE = '+JSON.stringify(anchors)+';\n');
        }
    }
}finally{await browser.close()}

function save({sk,blade,model,sword,vertices,byName}){
    scene.background=null;
    renderer.shadowMap.enabled=false;
    // 更新蒙皮缓存后再采集静止姿势，避免上一帧的跑姿留在第一遍渲染中。
    renderer.render(scene,camera);
    const info={joints:{},parts:{}},parts=[];
    const point=(n,...xyz)=>{
        const i=sk.bones.findIndex(b=>b.name.replace('.','')===n);
        const bone=sk.bones[i];
        return xyz.length?new T.Vector3(...xyz).applyMatrix4(sk.boneInverses[i]).applyMatrix4(bone.matrixWorld):bone.getWorldPosition(new T.Vector3());
    };
    const pts=[...([vertices[0],vertices.at(-1)].map(k=>blade.getVertexPosition(k,new T.Vector3()).applyMatrix4(blade.matrixWorld))),
        point('Head',.101,.847,.21),point('Chest',.101,-.046,.308),point('Chest',.101,-.18,.31),
        point('BootL'),point('BootR'),point('Chest',.101,.064,.33),point('HandL'),point('HandR')];
    const rounded=p=>p.toArray().map(v=>+v.toFixed(4));
    pts.forEach((p,i)=>info.joints[['grip','tip','crown','coat','pants','footL','footR','neck','handL','handR'][i]]=rounded(p));
    info.joints.eye=rounded(point('Head',.194,.319,.404));
    info.joints.eyeR=rounded(point('Head',.008,.319,.404));
    info.joints.lip=rounded(point('Head',.101,.242,.412));
    const image=byName('HairFace').material.map.image;
    const tex=document.createElement('canvas');
    tex.width=tex.height=896;
    const tx=tex.getContext('2d');tx.imageSmoothingQuality='high';
    tx.drawImage(image,0,0,tex.width,tex.height);
    info.texture=[tex.width,tex.height];
    const bound=new T.Box3(),flatBox=new T.Box3();
    const encode=a=>{
        let s='';for(let i=0;i<a.length;i+=10000)s+=String.fromCharCode(...a.slice(i,i+10000));
        return btoa(s);
    };
    const yaw=.39,elev=.107;
    camera.position.set(-Math.sin(yaw)*6,Math.sin(elev)*6,Math.cos(yaw)*6);
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld(true);
    model.obj.traverseVisible(o=>{
        if(!o.isMesh)return;
        const m=o.material,tag=o.parent===sword?'Sword_'+m.name:o.name;
        const geo=o.geometry,uv=geo.attributes.uv, map=m.name==='BakedMaterial';
        const box=new T.Box3(),idx=geo.index.array;
        const bytes=[],indices=[],colors=[];
        let last=0;
        for(const n of idx){
            let d=((n-last)<<1)^((n-last)>>31);last=n;
            while(d>127){indices.push((d&127)|128);d>>>=7}
            indices.push(d)
        }
        const put=x=>{if(x<0||x>65535)throw Error(tag+': '+x);bytes.push(x&255,x>>8)};
        for(let i=0;i<geo.attributes.position.count;i++){
            const p=o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld);
            box.expandByPoint(p);bound.expandByPoint(p);
            flatBox.expandByPoint(p.clone().applyMatrix4(camera.matrixWorldInverse));
            for(const n of p.toArray())put(Math.round(16384*n)+32768);
            if(map){put(Math.round(Math.min(1,Math.max(0,uv.getX(i)))*65535));put(Math.round(Math.min(1,Math.max(0,uv.getY(i)))*65535))}
            const col=geo.attributes.color;
            if(col)for(const n of [col.getX(i),col.getY(i),col.getZ(i)])colors.push(Math.round(Math.min(1,n)*255));
            if(tag==='HairFace'){
                const pt=geo.attributes.position;
                const x=pt.getX(i)-.101,y=pt.getY(i)-.32,z=pt.getZ(i);
                colors.push(...[x,y,z-.4].map(u=>Math.max(0,Math.min(255,128+Math.round(u*400)))));
            }
        }
        info.parts[tag]=[rounded(box.min),rounded(box.max),m.color.getHexString(),geo.attributes.position.count];
        parts.push([tag,map?-1:m.color.getHex(),encode(bytes),encode(indices),idx.length,encode(colors)]);
    });
    info.bounds=[rounded(bound.min),rounded(bound.max)];
    const size=flatBox.getSize(new T.Vector3()),center=flatBox.getCenter(new T.Vector3());
    const span=Math.max(size.x*1.05,size.y*1.16);
    info.span=span;
    const mid=new T.Vector3(.101,0,.17).applyMatrix4(camera.matrixWorldInverse);
    camera.left=mid.x-span*.5;camera.right=mid.x+span*.5;
    camera.bottom=flatBox.min.y-.085*span;camera.top=camera.bottom+span;camera.zoom=1;
    camera.updateProjectionMatrix();
    const anchors=pts.flatMap(v=>{const p=v.clone().project(camera);return [Math.round(222*(1+p.x)),Math.round(222*(1-p.y))]});
    renderer.setSize(768,768,false);
    renderer.setClearColor(0,0);
    renderer.shadowMap.enabled=false;
    renderer.render(scene,camera);
    const full=canvas.toDataURL();
    const tile=document.createElement('canvas'),w=208;
    tile.width=w*2;tile.height=w;
    const pen=tile.getContext('2d');pen.imageSmoothingQuality='high';
    sword.visible=false;
    renderer.render(scene,camera);
    pen.drawImage(canvas,0,0,w,w);
    sword.visible=true;
    model.obj.traverse(o=>{if(o.isMesh&&o.parent!==sword)o.visible=false});
    renderer.render(scene,camera);
    pen.drawImage(canvas,w,0,w,w);
    return {parts,info,anchors,full,flat:tile.toDataURL('image/webp',.86),skin:tex.toDataURL('image/webp',.84)};
}
