import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {ornaments,strands} from './ornaments.mjs';
const source='build/dev16/JV01-E02-R3/';
import {dir as base,r4,r5,rest} from './revision.mjs';
import {fabric} from './fabric.mjs';
const rows=JSON.parse(readFileSync(base+'motion.json'));
const cuts=[['JadeCharge',0,54],['Carry',36,54],['MovingCut',9,32],['Return',21,35]];
for(const tier of ['high','low','battle']){
    const raw=readFileSync(rest+'rest_'+tier+'.glb');
    const end=20+raw.readUInt32LE(12);
    const json=JSON.parse(raw.subarray(20,end));
    const pivot=json.nodes.find(n=>n.name==='Jade');
    pivot.scale=[-1,1,1];
    pivot.translation=[.202,0,0];
    const bytes=Buffer.from(raw.subarray(end+8)),blocks=[bytes];
    let offset=bytes.length;
    function append(array,type,count,range={}){
        const block=Buffer.from(Float32Array.from(array).buffer);
        const bufferView=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:block.length})-1;
        offset+=block.length;
        blocks.push(block);
        return json.accessors.push({bufferView,componentType:5126,count,type,...range})-1;
    }
    const sword=json.meshes[json.nodes.find(n=>n.name==='Sword').mesh];
    for(const p of sword.primitives){
        if(!['Catchlight','Crystal','Azure','Frost'].includes(json.materials[p.material].name))continue;
        const acc=json.accessors[p.attributes.POSITION],view=json.bufferViews[acc.bufferView];
        const len=Math.hypot(.436,.9),ax=.436/len,ay=.9/len;
        for(let j=0;j<acc.count;j++){
            const off=(acc.byteOffset||0)+view.byteOffset+j*(view.byteStride||12);
            const x=bytes.readFloatLE(off),y=bytes.readFloatLE(off+4);
            const extra=Math.max(0,(x-.577)*ax+(y+.077)*ay)*.28;
            bytes.writeFloatLE(x+extra*ax,off);
            bytes.writeFloatLE(y+extra*ay,off+4);
            for(let k=0;k<3;k++){
                const v=bytes.readFloatLE(off+k*4);
                acc.min[k]=j?Math.min(acc.min[k],v):v;
                acc.max[k]=j?Math.max(acc.max[k],v):v;
            }
        }
    }
    function integer(array,type,count,componentType,target){
        const block=Buffer.from(array.buffer);
        const bufferView=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:block.length,target})-1;
        const pad=Buffer.alloc((4-block.length%4)%4);
        blocks.push(block,pad);
        offset+=block.length+pad.length;
        return json.accessors.push({bufferView,componentType,count,type})-1;
    }
    if(r4)ornaments(json,JSON.parse(readFileSync(rest+'ornaments_'+tier+'.json','utf8')),append,integer);
    if(r5)fabric(json,blocks,append,readFileSync(base+'fabric_'+tier+'.bin'));
    const template=json.animations[0].channels;
    json.animations=cuts.map(([name,from,to])=>{
        const slice=rows.slice(from*2,2*to+1);
        const steps=slice.length;
        const input=append(slice.map((_,i)=>i/48),'SCALAR',steps,{min:[0],max:[(steps-1)/48]});
        const samplers=[];
        const channels=template.map(({target})=>{
            const {node,path}=target;
            const values=slice.map(row=>row[json.nodes[node].name][path]);
            assert.ok(values.flat().every(Number.isFinite));
            if(path==='rotation')for(let i=1;i<steps;i++){
                if(values[i].reduce((dot,v,k)=>dot+v*values[i-1][k],0)<0)values[i]=values[i].map(v=>-v);
            }
            const morph=path==='weights',width=values[0].length;
            const output=append(values.flat(),morph?'SCALAR':'VEC'+width,morph?steps*width:steps);
            const sampler=samplers.push({input,output,interpolation:'LINEAR'})-1;
            return {sampler,target};
        });
        return {name,samplers,channels};
    });
    const locks=JSON.parse(readFileSync(source+'curls.json','utf8'))[tier];
    const flow=r4?strands(locks,tier):null;
    const shape=new BufferGeometry();
    const coord=locks.points.flat();
    const index=locks.triangles.flat();
    shape.setAttribute('position',new Float32BufferAttribute(coord,3));
    shape.setIndex(index);
    shape.computeVertexNormals();
    shape.computeBoundingBox();
    const count=locks.points.length;
    const attributes={
        POSITION:append(coord,'VEC3',count,{min:shape.boundingBox.min.toArray(),max:shape.boundingBox.max.toArray()}),
        NORMAL:append(shape.getAttribute('normal').array,'VEC3',count),
        COLOR_0:append(locks.colors.flat(),'VEC3',count)
    };
    if(r4){
        attributes._FLOW=append(flow,'VEC3',count);
        const uv=[];
        for(let i=0;i<flow.length;i+=3)uv.push(Math.acos(Math.min(1,Math.max(-1,flow[i])))/Math.PI,flow[i+2]);
        attributes.TEXCOORD_0=append(uv,'VEC2',count);
    }
    const block=Buffer.from(Uint16Array.from(index).buffer);
    assert.equal(block.length%4,0);
    const ib=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:block.length,target:34963})-1;
    blocks.push(block);
    offset+=block.length;
    const indices=json.accessors.push({bufferView:ib,componentType:5123,count:index.length,type:'SCALAR'})-1;
    const material=json.materials.push({name:'Chestnut',pbrMetallicRoughness:{metallicFactor:.02,roughnessFactor:.51}})-1;
    if(r4){
        const map=readFileSync(rest+'chestnut_flow.png');
        const bufferView=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:map.length})-1;
        const extra=Buffer.alloc((4-map.length%4)%4);
        blocks.push(map,extra);
        offset+=map.length+extra.length;
        const source=json.images.push({bufferView,mimeType:'image/png',name:'ChestnutFlow'})-1;
        const sampler=(json.samplers??=[]).push({magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071})-1;
        const index=json.textures.push({source,sampler})-1;
        json.materials[material].pbrMetallicRoughness.baseColorTexture={index};
    }
    const mesh=json.meshes.push({name:'SilkLocks',primitives:[{attributes,indices,material}]})-1;
    const parent=json.nodes.find(n=>n.name==='Ponytail');
    (parent.children??=[]).push(json.nodes.push({name:'SilkLocks',mesh})-1);
    json.buffers[0].byteLength=offset;
    const text=Buffer.from(JSON.stringify(json));
    const pad=Buffer.alloc((4-text.length%4)%4,32);
    const header=Buffer.from(raw.subarray(0,20));
    const data=Buffer.from(raw.subarray(end,end+8));
    header.writeUInt32LE(28+text.length+pad.length+offset,8);
    header.writeUInt32LE(text.length+pad.length,12);
    data.writeUInt32LE(offset,0);
    const result=Buffer.concat([header,text,pad,data,...blocks]);
    const file=base+'jade_'+tier;
    writeFileSync(file+'.glb',result);
    writeFileSync(file+'.js','window.receiveModel("charge_'+tier+'","'+result.toString('base64')+'")');
    console.log(tier,result.length);
}
