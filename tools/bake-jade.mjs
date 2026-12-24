import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = existsSync('build/dev16/JV01-D4/index.html') ? '.' : '../..';
const src = resolve(root, 'tools/jade/sword');
const url = pathToFileURL(resolve(root, 'build/dev16/JV01-D4/index.html')).href;
const stage = readFileSync(src+'/stage.mjs','utf8').replace('ADVANCED?swordLight','false?swordLight');
const bundle = await build({
    stdin: {contents: stage + '\nwindow.bake=' + bake.toString(), resolveDir: src},
    bundle:true, write:false, define:{ADVANCED:'true', FINISH:'true'}
});
const browser = await chromium.launch({channel:'msedge', args:['--enable-unsafe-swiftshader']});
try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    page.on('pageerror',e=>console.error(e.message));
    page.on('console',e=>{if(e.type()==='log') console.log(e.text())});
    writeFileSync('bake.html',readFileSync(new URL(url),'utf8').replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="'+url+'">').replace('<script src="stage.js"></script>',''));
    await page.goto(pathToFileURL(resolve('bake.html')).href,{timeout:120000});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    await page.waitForSelector('canvas[data-suit=original]',{timeout:150000});
    const {data, poses} = await page.evaluate(()=>window.bake());
    const bytes = Buffer.from(data.split(',')[1],'base64');
    console.log(bytes.length);
    writeFileSync('client/assets/jade.webp',bytes);
    writeFileSync('client/jadeAnchors.ts','// 由 tools/bake-jade.mjs 按动作导出，每个坐标以 5 为单位。\nexport const JADE = '+JSON.stringify(poses)+';\n');
} finally { await browser.close(); }

function bake() {
    const c=document.createElement('canvas');
    c.width=1920;
    c.height=1440;
    const g=c.getContext('2d');
    g.imageSmoothingQuality='high';
    renderer.setSize(576,576,false);
    angle=28;
    feedback=light=false;
    const sk=model.obj.getObjectByName('HairFace').skeleton;
    const sword=model.obj.getObjectByName('Sword');
    console.log(sword.children.map(m=>m.material.name).join(','));
    const blade=sword.children.find(m=>m.material.name==='Frost');
    const pos=blade.geometry.attributes.position;
    const along=i=>.436*pos.getX(i)+.90*pos.getY(i);
    const vertices=Array.from({length:pos.count},(_,i)=>i).sort((a,b)=>along(a)-along(b));
    const poses=[];
    const standing=[78,82,87,92,67,69,72,53,104,105,107,109,111,119.5,121,123,125,127,135,136,138,140,142,144];
    for(let n=0;n<72;n++){
        const phase=6+1.5*(n%12);
        frame=n<24?standing[n]:[phase,29,33,36][Math.floor(n/12)-2];
        draw();
        // 保留出剑上身，腿、裙摆和根骨骼独立采样同一步相。
        if(n>=36){
            const upper=sk.bones.filter(b=>!/^Root|Thigh|Shin|Sole|Boot|Skirt/.test(b.name));
            const transforms=upper.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
            model.mixer.setTime(phase/24);
            upper.forEach((b,i)=>{
                b.position.copy(transforms[i][0]);
                b.quaternion.copy(transforms[i][1]);
                b.scale.copy(transforms[i][2]);
            });
        }
        halo.visible=false;
        camera.zoom=.67;
        camera.position.set(.101-5*Math.sin(angle*Math.PI/180),0,.165+5*Math.cos(angle*Math.PI/180));
        camera.lookAt(.101,0,.165);
        camera.updateProjectionMatrix();
        const x=n%12*160,y=Math.floor(n/12)*120;
        const paint=()=>{
            renderer.render(scene,camera);
            const full=120/.67;
            g.drawImage(canvas,288-60*576/full,288-60*576/full,160*576/full,120*576/full,x,y,160,120);
        };
        paint();
        const project=v=>{
            v.project(camera);
            return [222+222*v.x/.67,222-222*v.y/.67];
        };
        const bind=(name,...p)=>{
            const i=sk.bones.findIndex(b=>b.name===name);
            return project(new T.Vector3(...p).applyMatrix4(sk.boneInverses[i]).applyMatrix4(sk.bones[i].matrixWorld));
        };
        const joint=name=>project(sk.bones.find(b=>b.name.replace('.','')===name.replace('.','')).getWorldPosition(new T.Vector3()));
        const point=i=>project(blade.getVertexPosition(i,new T.Vector3()).applyMatrix4(blade.matrixWorld));
        const coords=[...point(vertices[0]),...point(vertices.at(-1)),...bind('Head',.101,.847,.21),
            ...bind('Chest',.101,-.046,.308),...bind('Chest',.101,-.18,.31),...joint('Boot.L'),...joint('Boot.R'),
            ...bind('Chest',.101,.064,.33),...joint('Hand.L'),...joint('Hand.R')];
        if(n%12===0||n===8)console.log(n,coords.map(Math.round).join(','));
        poses.push(String.fromCharCode(...coords.map(v=>32+Math.round(v/5))));
        const edges=sword.children.filter(m=>['Frost','Catchlight','Azure','Crystal'].includes(m.material.name));
        for (const child of edges) child.visible=false;
        g.save();
        g.translate(0,720);
        paint();
        g.restore();
        for (const child of edges) child.visible=true;
    }
    return {data:c.toDataURL('image/webp',.75),poses};
}
