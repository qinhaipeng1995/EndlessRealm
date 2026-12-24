// Bake approved character poses in isolation. Never write into the public build.
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const target=process.argv.includes('--fine')?'JV01-E02-FINE':'JV01-E02-PUB';
const work=resolve('build/dev16/'+target);
const src=resolve('tools/jade/charge');
const read=p=>readFileSync(p,'utf8');
mkdirSync(work,{recursive:true});
const source=read(src+'/../sword/stage.mjs');
const parser=source.slice(source.indexOf('const waiting='),source.indexOf('function dispose('))
    .replace("script.src=key+'/jade_'","script.src=(key==='original'?'../JV01-D4/original/':'../JV01-E02-R5/')+'jade_'")
    .replace('ADVANCED?swordLight','false?swordLight');
const stage=read(src+'/stage.mjs').replace('/*MODEL*/',parser);
const fine=target.endsWith('FINE');
const bundle=await build({stdin:{contents:stage+'\nwindow.atlas='+bake.toString(),resolveDir:src},
    bundle:true,write:false,define:{R4:'true',R5:'true',FINISH:'true',FINE:String(fine)}});
writeFileSync(work+'/bake.html',read(src+'/index.html').replace('src="target.png"','src="../JV01-E02-R5/target.png"').replace('src="track.js"','src="../JV01-E02-R5/track.js"').replace('<script src="study.js"></script>',''));
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(-800));else if(msg.type()==='log')console.log(msg.text())});
    await page.goto(pathToFileURL(work+'/bake.html').href,{timeout:120000});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    await page.waitForSelector('canvas[data-ready]',{timeout:120000});
    const {poses,variants,bounds,proof,patches}=await page.evaluate(()=>window.atlas());
    if(fine)writeFileSync(work+'/blade.json',JSON.stringify(patches));
    assert.deepEqual(errors,[]);
    for(const [k,d] of Object.entries({...variants,'poses.png':proof})){
        const buf=Buffer.from(d.split(',')[1],'base64');
        writeFileSync(work+'/'+k,buf);
        console.log(k,buf.length);
    }
    writeFileSync(work+'/bounds.json',JSON.stringify(bounds));
    writeFileSync(work+'/jadeAnchors.ts','// 由 tools/jade/charge/atlas.mjs 按动作导出，每个坐标以 5 为单位。\nexport const JADE = '+JSON.stringify(poses)+';\n');
    console.log('edges',JSON.stringify(bounds.filter(b=>b.l<1||b.r>158||b.t<1||b.b>118)));
    assert(poses.length===72&&poses.every(s=>s.length===20));
    for(let i=0;i<12;i++)for(const n of [36,48,60])assert.equal(poses[24+i].slice(10,14),poses[n+i].slice(10,14));
}finally{await browser.close()}
async function bake(){
    const old=await parse('original','high');
    const sk=model.obj.getObjectByName('HairFace').skeleton;
    const original=old.obj.getObjectByName('HairFace').skeleton;
    if(sk.bones.some((b,i)=>b.name!==original.bones[i].name))throw Error('rig');
    const sword=model.obj.getObjectByName('Sword');
    const blade=sword.children.find(m=>m.material.name==='Frost');
    const pos=blade.geometry.attributes.position;
    const along=i=>.436*pos.getX(i)+.9*pos.getY(i);
    const vertices=Array.from({length:pos.count},(_,i)=>i).sort((i,j)=>along(i)-along(j));
    const edges=sword.children.filter(o=>['Frost','Catchlight','Azure','Crystal'].includes(o.material.name));
    const idle=[78,82,87,92,67,69,72,53,104,105,107,109,111,119.5,121,123,125,127,135,136,138,140,142,144];
    const pose=(who,n)=>{who.action.stop().play();who.mixer.setTime(n/24)};
    const extract=b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()];
    const copy=(b,[v,q,w])=>{b.position.copy(v);b.quaternion.copy(q);b.scale.copy(w)};
    const byName=n=>model.obj.getObjectByName(n);
    const upper=sk.bones.filter(b=>!/^Root|Thigh|Shin|Boot|Sole|Skirt/.test(b.name));
    for(const o of [...scene.children])if(o!==model.obj&&!o.isLight)scene.remove(o);
    renderer.shadowMap.enabled=false;
    if(FINE){
        const seen=new Set();
        model.obj.traverse(o=>{
            if(!o.isMesh||!['HairFace','SilkLocks','Robe','LowerRibbon','UpperRibbon'].includes(o.name))return;
            const m=o.material;
            if(seen.has(m))return;
            seen.add(m);
            const base=m.onBeforeCompile;
            const key=o.name;
            m.customProgramCacheKey=()=>'jade-fine-'+key;
            m.onBeforeCompile=(sh,r)=>{
                base.call(m,sh,r);
                let detail='';
                if(key==='HairFace')detail=`
                    vec3 p6=localBind;
                    float dx6=abs(p6.x-.101);
                    float face6=smoothstep(.29,.395,p6.z)*(1.-smoothstep(.376,.45,p6.y));
                    float eye6=spotMask(vec2(dx6-.09,p6.y-.316),vec2(.035,.042))*face6;
                    float brow6=spotMask(vec2(dx6-.091,p6.y-.368),vec2(.052,.012))*face6;
                    float skin6=smoothstep(.20,.52,diffuseColor.r)*face6;
                    float smile6=spotMask(vec2(dx6,p6.y-.243-.45*dx6),vec2(.034,.006))*face6;
                    outgoingLight+=vec3(.17,.105,.08)*skin6;
                    outgoingLight*=1.-min(.9,.57*eye6+.44*brow6+.59*smile6);
                    float spark6=spotMask(vec2(dx6-.086,p6.y-.331),vec2(.009,.011))*face6;
                    outgoingLight+=vec3(1.6,1.32,.95)*spark6;
                    float hair6=smoothstep(.41,.505,p6.y);
                    float band6=pow(max(0.,dot(normal,normalize(vec3(-.38,.54,.82)))),12.);
                    outgoingLight+=hair6*vec3(.16,.078,.045)*band6;
                `;
                else if(key==='SilkLocks')detail=`
                    float a6=atan(comb.y,comb.x);
                    float arc6=comb.z+.041*sin(a6*2.+comb.z*5.);
                    float gleam6=pow(max(0.,1.-abs(fract(arc6*2.1+.14)-.5)),7.);
                    float sun6=smoothstep(-.2,.75,normal.y-.61*normal.x);
                    outgoingLight*=vec3(1.07,1.01,.96)*(.88+.24*sun6);
                    outgoingLight+=vec3(.22,.119,.074)*gleam6*sun6;
                `;
                else if(key==='Robe')detail=`
                    float pearl6=smoothstep(.37,.7,diffuseColor.g)*smoothstep(.19,.56,diffuseColor.b);
                    float fold6=clamp(.61+.31*normal.y-.24*normal.x,.17,1.);
                    outgoingLight=mix(outgoingLight,outgoingLight*vec3(.75,.81,.94)*(.67+.39*fold6)+vec3(.135,.148,.162)*fold6,pearl6);
                `;
                else detail=`
                    outgoingLight=outgoingLight*vec3(.74,.96,.94)+vec3(.012,.044,.04)*max(normal.y,0.);
                `;
                sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','{'+detail+'}\n#include <opaque_fragment>');
            };
        });
    }
    renderer.setClearColor(0,0);
    scene.background=null;
    scene.overrideMaterial=null;
    const ratio=3;
    const width=240,height=176,ox=94,oy=88;
    renderer.setSize(width*ratio,height*ratio,false);
    const sheet=document.createElement('canvas');
    const pixel=FINE?1.5:1;
    sheet.width=1920*pixel;sheet.height=1440*pixel;
    const g=sheet.getContext('2d',{willReadFrequently:true});
    g.scale(pixel,pixel);
    g.imageSmoothingQuality='high';
    const proof=document.createElement('canvas');
    proof.width=960;proof.height=720;
    const preview=proof.getContext('2d');
    preview.fillStyle='#9bb86a';preview.fillRect(0,0,960,720);
    const check=document.createElement('canvas');
    check.width=width;check.height=height;
    const cg=check.getContext('2d',{willReadFrequently:true});
    cg.imageSmoothingQuality='high';
    const bounds=[],poses=[];
    const sample=[0,4,7,8,12,15,18,19,22,24,26,29,32,35,41,47,48,50,53,56,59,60,65,71];
    pose(old,77);
    pose(model,35);
    renderer.render(scene,camera);
    for(let n=0;n<72;n++){
        if(n<24){
            pose(model,36);
            pose(old,idle[n]);
            sk.bones.forEach((bone,i)=>{
                if(/^(Ponytail|Upper|Lower)/.test(bone.name))return;
                const scale=bone.scale.clone();
                copy(bone,extract(original.bones[i]));
                if(/^(Head|Thigh|Boot)/.test(bone.name))bone.scale.copy(scale);
                if(bone.name==='Root')bone.position.y+=.055;
            });
            for(const key of ['Robe','GiltHem']){
                const k=byName(key).morphTargetInfluences;
                k[0]=k[1]=0;k[2]=.12;
            }
        }else{
            const phase=9.5+(n%12)*1.5;
            const action=n<36?36+(phase%18):n<48?13:n<60?17:22;
            pose(model,action);
            const snapshot=upper.map(extract);
            const morph=['HairFace','UpperRibbon','LowerRibbon'].map(key=>byName(key).morphTargetInfluences.slice());
            pose(model,phase);
            upper.forEach((b,i)=>copy(b,snapshot[i]));
            ['HairFace','UpperRibbon','LowerRibbon'].forEach((key,i)=>morph[i].forEach((v,k)=>byName(key).morphTargetInfluences[k]=v));
        }
        model.obj.updateMatrixWorld(true);
        const yaw=(n<24?35:48)*Math.PI/180;
        const tilt=(n<24?5:12)*Math.PI/180;
        const center=new T.Vector3(.101,0,.165);
        camera.position.copy(center).add(new T.Vector3(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(6));
        camera.lookAt(center);
        // Keep the sword clear of the eyes in projection. Turn the wrist, grip and blade together.
        const turn=n<7?1.02:n===7?-.24:n===15?.48:n===22?.36:n>=36&&n<48?.42:0;
        if(turn){
            const wrist=sk.bones.find(b=>b.name.replace('.','')==='HandL');
            const axis=new T.Vector3(0,0,1).applyQuaternion(camera.quaternion)
                .applyQuaternion(wrist.parent.getWorldQuaternion(new T.Quaternion()).invert());
            wrist.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,turn));
            model.obj.updateMatrixWorld(true);
        }
        camera.zoom=1;camera.left=-ox;camera.right=width-ox;camera.top=oy;camera.bottom=oy-height;
        const unit=47;
        for(const key of ['left','right','top','bottom'])camera[key]/=unit;
        camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
        const x=n%12*160,y=Math.floor(n/12)*120;
        const render=()=>{renderer.render(scene,camera);cg.clearRect(0,0,width,height);cg.drawImage(canvas,0,0,width,height)};
        render();
        const px=cg.getImageData(0,0,width,height).data;
        let l=width,r=0,t=height,b=0;
        for(let j=0;j<height;j++)for(let i=0;i<width;i++)if(px[(j*width+i)*4+3]>18){
            l=Math.min(i,l);r=Math.max(i,r);t=Math.min(j,t);b=Math.max(j,b);
        }
        if(l<1||t<1||r>=width-1||b>=height-1||l>=r)throw Error('invalid render '+[n,l,t,r,b]);
        const scale=1;
        const anchorX=60,anchorY=64;
        const left=anchorX-ox*scale,top=anchorY-oy*scale;
        bounds.push({n,l:Math.round(left+l*scale),r:Math.round(left+r*scale),t:Math.round(top+t*scale),b:Math.round(top+b*scale),scale});
        const paint=offset=>{
            g.save();g.beginPath();g.rect(x,y+offset,160,120);g.clip();
            g.drawImage(canvas,x+left,y+top+offset,width*scale,height*scale);g.restore();
        };
        paint(0);
        const project=v=>{
            v.project(camera);
            return [(left+(1+v.x)*width*scale/2)*3.7,(top+(1-v.y)*height*scale/2)*3.7];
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
        poses.push(String.fromCharCode(...coords.map(v=>32+Math.round(v/5))));
        edges.forEach(o=>o.visible=false);
        render();paint(720);edges.forEach(o=>o.visible=true);
        const j=sample.indexOf(n);
        if(j>=0){
            preview.drawImage(sheet,x*pixel,y*pixel,160*pixel,120*pixel,(j%4)*240,Math.floor(j/4)*120,160,120);
            preview.fillText(String(n),(j%4)*240+168,Math.floor(j/4)*120+40);
        }
        if(n%12===11)console.log('poses '+(n+1));
    }
    const variants={},patches=[];
    let final=sheet;
    if(FINE){
        final=document.createElement('canvas');
        final.width=2304;final.height=1368;
        const out=final.getContext('2d');
        for(let n=0;n<72;n++){
            const x=n%12*240,y=Math.floor(n/12)*180;
            const full=g.getImageData(x,y,240,180);
            const body=g.getImageData(x,y+1080,240,180);
            const a=full.data,b=body.data;
            let l=240,t=180,r=0,d=0;
            for(let j=0;j<180;j++)for(let i=0;i<240;i++){
                const k=4*(j*240+i);
                if(b[k+3]&&i>=192)throw Error('body outside '+n);
                if(Math.max(...[0,1,2,3].map(c=>Math.abs(a[k+c]-b[k+c])))<=1){
                    a[k+3]=0;continue;
                }
                l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);d=Math.max(d,j);
            }
            const w=r-l+1,h=d-t+1;
            if(w<=0||h<=0||w>94||h>94)throw Error('blade '+[n,l,t,w,h]);
            const sx=n%24*96+1,sy=1081+Math.floor(n/24)*96;
            out.putImageData(body,n%12*192,y,0,0,192,180);
            out.putImageData(full,sx-l,sy-t,l,t,w,h);
            patches.push([l,t,w,h]);
        }
    }
    for(const q of (FINE?[.58,.65,.7,.75,.82]:[.75,.82,.88,.92]))variants['jade_'+Math.round(q*100)+'.webp']=final.toDataURL('image/webp',q);
    return {variants,bounds,poses,patches,proof:proof.toDataURL()};
}
