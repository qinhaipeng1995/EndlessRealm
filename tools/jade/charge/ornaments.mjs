import {BufferGeometry,Float32BufferAttribute} from 'three';
import assert from 'node:assert/strict';
const axes=([x,y,z])=>[x,z,-y];
export function ornaments(doc,items,append,integer){
    const add=[];
    const joints=doc.skins[0].joints.map(j=>doc.nodes[j].name);
    const parent=doc.nodes.find(n=>n.children?.includes(doc.nodes.findIndex(a=>a.name==='Sword')));
    const weights=doc.animations[0].channels.find(c=>doc.nodes[c.target.node].name==='Robe'&&c.target.path==='weights');
    for(const {name,p,f,color,weights:links,delta} of items){
        const geometry=new BufferGeometry();
        const points=p.flatMap(axes);
        const triangles=f.flat();
        geometry.setAttribute('position',new Float32BufferAttribute(points,3));
        geometry.setIndex(triangles);
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        const idx=[],skin=[];
        for(const bind of links){
            const list=Object.entries(bind).sort((a,b)=>b[1]-a[1]).slice(0,4);
            const sum=list.reduce((n,[,w])=>n+w,0);
            assert(sum>.99);
            for(let i=0;i<4;i++){
                const id=list[i]?joints.indexOf(list[i][0]):0;
                assert(id>=0&&id<256);
                idx.push(id);
                skin.push(list[i]?list[i][1]/sum:0);
            }
        }
        const count=p.length;
        const attributes={
            POSITION:append(points,'VEC3',count,{min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray()}),
            NORMAL:append(geometry.getAttribute('normal').array,'VEC3',count),
            COLOR_0:append(color.flat(),'VEC3',count),
            JOINTS_0:integer(Uint8Array.from(idx),'VEC4',count,5121,34962),
            WEIGHTS_0:append(skin,'VEC4',count)
        };
        const indices=integer(Uint16Array.from(triangles),'SCALAR',triangles.length,5123,34963);
        const material=doc.materials.push({name,pbrMetallicRoughness:{metallicFactor:name==='SilkTassel'?.14:.34,roughnessFactor:.32}})-1;
        const prim={attributes,indices,material};
        const mesh={name,primitives:[prim]};
        if(delta.length){
            prim.targets=delta.map(ds=>{
                const flat=ds.flatMap(axes);
                const a=new Float32BufferAttribute(flat,3);
                geometry.setAttribute('position',a);
                geometry.computeBoundingBox();
                return {POSITION:append(flat,'VEC3',count,{min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray()})};
            });
            mesh.weights=[0,0];
            mesh.extras={targetNames:name==='GiltHem'?['Clearance','StrideDrape']:['Sweep','Settle']};
        }
        const node=doc.nodes.push({name,skin:0,mesh:doc.meshes.push(mesh)-1})-1;
        parent.children.push(node);
        if(delta.length)add.push({...weights,target:{node,path:'weights'}});
    }
    doc.animations[0].channels.push(...add);
}
// Store unit circle coordinates instead of a scalar angle so there is no seam.
export function strands(locks,tier){
    const [n,div]={high:[32,7],low:[18,5],battle:[12,3]}[tier];
    const uv=[];
    let i=0;
    for(const spans of [7,8,8,6]){
        for(let j=0;j<=spans*div;j++)for(let k=0;k<n;k++){
            const a=2*Math.PI*k/n,t=j/(spans*div);
            uv.push(Math.cos(a),Math.sin(a),t);
            const glow=.95+.11*Math.cos(a*6+.45*Math.sin(t*6))+.09*Math.sin(12*t+2*a);
            locks.colors[i]=locks.colors[i].map((v,z)=>v*glow*[1.44,1.40,1.36][z]);
            i++;
        }
    }
    assert.equal(i,locks.points.length);
    return uv;
}
