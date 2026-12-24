import {readFileSync,writeFileSync} from 'node:fs';
import {Matrix4,Quaternion,Vector3} from 'three';
import assert from 'node:assert/strict';
import {dir,r4,r5} from './revision.mjs';
const read=name=>JSON.parse(readFileSync(dir+name+'.json','utf8'));
const rows=read('motion'),metrics=read('metrics');
let end=0;
for(const [k,vals] of Object.entries(rows[0]))for(const [prop,values] of Object.entries(vals)){
    const b=rows.at(-1)[k][prop];
    const e=prop==='rotation'?1-Math.abs(values.reduce((a,v,i)=>a+v*b[i],0)):Math.max(...values.map((v,i)=>Math.abs(v-b[i])));
    end=Math.max(end,e);
}
const projected=metrics.map(({t,tip,hand},i)=>{
    const a=48*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pitch=12*Math.PI/180;
    function screen([x,y,z]){
        x=.101-x;y+=.165;
        return [c*x-s*y,Math.cos(pitch)*z+Math.sin(pitch)*(s*x+c*y)];
    }
    const boots=['L','R'].map(side=>{
        const m=new Matrix4();
        for(const part of ['Root','Thigh.'+side,'Shin.'+side,'Boot.'+side]){
            const seg=rows[i][part];
            m.multiply(new Matrix4().compose(new Vector3(...seg.translation),new Quaternion(...seg.rotation),new Vector3(...seg.scale)));
        }
        const p=new Vector3().applyMatrix4(m);
        return screen([p.x,-p.z,p.y]);
    });
    const [x,y]=screen(tip),[u,v]=screen(hand);
    const length=Math.hypot(x-u,y-v);
    return {t,tipX:x,angle:Math.atan2(y-v,x-u)*180/Math.PI,visibleFraction:length/Math.hypot(...tip.map((v,k)=>v-hand[k])),bootGap:Math.abs(boots[0][0]-boots[1][0])};
});
const max=(items,k)=>Math.max(...items.map(m=>m[k]));
const min=(items,k)=>Math.min(...items.map(m=>m[k]));
const report={frames:rows.length,end,gripDrift:max(metrics,'gap'),bend:max(metrics,'wrist'),floor:min(metrics,'heel'),lift:max(metrics,'heel')+.95,
    hit:projected[34],minProjection:min(projected,'visibleFraction'),tipRight:max(projected,'tipX'),clips:{}};
if(r5){
    for(const frame of metrics){
        assert.equal(frame.sole.length,4);
        assert.ok(frame.sole.flat().every(Number.isFinite));
        assert.ok(Math.abs(Math.min(...frame.sole.map(v=>v[1]))-frame.heel)<.001);
    }
    const prior=JSON.parse(readFileSync('build/dev16/JV01-E02-R4/verified.json','utf8'));
    report.changeInProjectedGap=report.hit.bootGap/prior.hit.bootGap-1;
    report.landing=metrics.filter(m=>[14,17,18,20].includes(m.t)).map(({t,heel,sole})=>({t,heel,sole}));
    assert.ok(report.changeInProjectedGap>.1&&report.hit.visibleFraction>.97);
    assert.ok(report.tipRight<1.26/1.08+.11*Math.sin(48*Math.PI/180)/.86);
}
for(const tier of ['high','low','battle']){
    const bytes=readFileSync(dir+'jade_'+tier+'.glb');
    const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
    if(r4){
        const at=name=>gltf.nodes.findIndex(n=>n.name===name);
        const prim=name=>gltf.meshes[gltf.nodes[at(name)].mesh].primitives[0];
        const size=a=>gltf.accessors[a].count;
        assert.equal(size(prim('SilkLocks').attributes._FLOW),size(prim('SilkLocks').attributes.POSITION));
        assert.equal(size(prim('SilkLocks').attributes.TEXCOORD_0),size(prim('SilkLocks').attributes.POSITION));
        const map=gltf.materials[prim('SilkLocks').material].pbrMetallicRoughness.baseColorTexture;
        const image=gltf.images[gltf.textures[map.index].source];
        assert.equal(image.name,'ChestnutFlow');
        assert.ok(gltf.bufferViews[image.bufferView].byteLength>0);
        if(r5)for(const name of ['UpperRibbon','LowerRibbon','Robe','GiltHem']){
            const p=prim(name);
            assert.equal(p.targets.length,name.endsWith('Ribbon')?2:3);
            for(const target of p.targets)assert.equal(size(target.POSITION),size(p.attributes.POSITION));
            for(const clip of gltf.animations)assert.equal(clip.channels.filter(c=>c.target.node===at(name)&&c.target.path==='weights').length,1);
        }
        for(const name of ['LotusGuard','GiltHem','SilkTassel']){
            const p=prim(name);
            assert.equal(gltf.nodes[at(name)].skin,0);
            for(const k of ['JOINTS_0','WEIGHTS_0','NORMAL','COLOR_0'])assert.equal(size(p.attributes[k]),size(p.attributes.POSITION));
            if(name==='LotusGuard')continue;
            assert.equal(p.targets.length,r5&&name==='GiltHem'?3:2);
            for(const clip of gltf.animations)assert.ok(clip.channels.some(c=>c.target.node===at(name)&&c.target.path==='weights'));
        }
    }
    assert.equal(bytes.readUInt32LE(8),bytes.length);
    for(const view of gltf.bufferViews)assert.ok((view.byteOffset||0)+view.byteLength<=gltf.buffers[0].byteLength);
    for(const clip of gltf.animations){
        for(const {target,sampler} of clip.channels){
            const s=clip.samplers[sampler],count=gltf.accessors[s.input].count;
            const n=target.path==='weights'?gltf.meshes[gltf.nodes[target.node].mesh].primitives[0].targets.length:1;
            assert.equal(gltf.accessors[s.output].count,count*n);
        }
    }
    report.clips[tier]=gltf.animations.map(c=>c.name);
}
console.log(report);
assert.ok(end<.0001&&report.gripDrift<.0001&&report.bend<35&&report.floor>=-.9501);
writeFileSync(dir+'verified.json',JSON.stringify(report,null,2));
