import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute} from 'three';

// Match the four Blender deformations to the exact vertex layout of each export.
export function fabric(doc,blocks,append,data){
    const input=new Float32Array(data.buffer,data.byteOffset,data.length/4);
    let at=0;
    function read(id){
        const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
        let offset=(v.byteOffset||0)+(a.byteOffset||0);
        for(const b of blocks){
            if(offset>=b.length){offset-=b.length;continue;}
            if(a.type==='SCALAR'){
                const View=a.componentType===5123?Uint16Array:Uint32Array;
                return new View(b.buffer,b.byteOffset+offset,a.count);
            }
            assert.equal(v.byteStride||12,12);
            return new Float32Array(b.buffer,b.byteOffset+offset,3*a.count);
        }
        throw Error('Missing buffer '+id);
    }
    function bounds(a){
        const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
        for(let i=0;i<a.length;i++){
            const k=i%3;
            min[k]=Math.min(a[i],min[k]);max[k]=Math.max(a[i],max[k]);
        }
        return {min,max};
    }
    for(const name of ['UpperRibbon','LowerRibbon','Robe','GiltHem']){
        const node=doc.nodes.findIndex(n=>n.name===name);
        const o=doc.nodes[node],mesh=doc.meshes[o.mesh];
        assert.equal(mesh.primitives.length,1);
        const p=mesh.primitives[0],ribbon=name.endsWith('Ribbon');
        const vertices=read(p.attributes.POSITION),count=vertices.length/3;
        const next=()=>input.slice(at,(at+=vertices.length));
        const base=next();
        const normals=read(p.attributes.NORMAL);
        const geo=new BufferGeometry();
        geo.setIndex(Array.from(read(p.indices)));
        const normalOf=v=>{
            geo.setAttribute('position',new Float32BufferAttribute(v,3));
            geo.computeVertexNormals();
            return geo.attributes.normal.array.slice();
        };
        const before=normalOf(vertices);
        for(let i=0;i<base.length;i++)vertices[i]+=base[i];
        Object.assign(doc.accessors[p.attributes.POSITION],bounds(vertices));
        const after=normalOf(vertices);
        for(let i=0;i<after.length;i+=3){
            for(let j=i;j<i+3;j++)normals[j]+=(after[j]-before[j])*(ribbon?.48:1);
            const length=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;
            for(let j=i;j<i+3;j++)normals[j]/=length;
        }
        mesh.extras??={};
        mesh.extras.targetNames??=[];
        p.targets??=[];
        for(const label of (ribbon?['Breeze','Echo']:['Breeze'])){
            const v=next();
            const target={POSITION:append(v,'VEC3',count,bounds(v))};
            if(ribbon){
                const shifted=normalOf(vertices.map((n,i)=>n+v[i]));
                target.NORMAL=append(shifted.map((n,i)=>n-after[i]),'VEC3',count);
            }
            p.targets.push(target);
            mesh.extras.targetNames.push(label);
        }
        mesh.weights=new Array(p.targets.length).fill(0);
        o.weights=mesh.weights.slice();
        if(ribbon)doc.animations[0].channels.push({target:{node,path:'weights'}});
        geo.dispose();
    }
    assert.equal(at,input.length);
}
