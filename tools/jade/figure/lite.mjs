import fs from 'node:fs'
import assert from 'node:assert/strict'
import {MeshoptSimplifier as simp} from 'meshoptimizer'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const armed=process.argv.includes('armed')
const dir='build/dev16/JV01/'+(process.argv.includes('r7')?'r7/':process.argv.includes('r6')?'r6/':process.argv.includes('r4')?'r4/':process.argv.includes('r3')?'r3/':process.argv.includes('r2')?'r2/':'')+(armed?'armed/':'')
const source=fs.readFileSync(dir+'jade_figure.glb')
const {scene,parser}=await new GLTFLoader().parseAsync(Uint8Array.from(source).buffer,'')
const {json}=parser
const wearable=process.argv.includes('wear')
const comb=process.argv.includes('comb')
const locks=[]
const grip=json.nodes.findIndex(n=>n.name==='Grip')
if(wearable)assert(armed&&grip>0&&json.nodes.slice(grip).every(n=>/^(Grip|Binding|Pommel|Ferrule|Quillon|Engraving|Guard|Bezel|Setting|Jewel|Blade|Facet|Edge|Spine)(\.\d+)?$/.test(n.name)))
await simp.ready
simp.useExperimentalFeatures=true
scene.updateMatrixWorld(true)
const groups=new Map()
let original=0,total=0
scene.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
    const {position:p,normal:n,color:c}=g.attributes
    const idx=Uint32Array.from(g.index.array)
    const preserve=/Face|Lash|Lid|Iris|Limbus|Pupil|Sclera|Amber|Brow|Smile|Reflection/.test(o.name)
    const seam=/^(Waist|Edge|Welt|Outsole|Lining|Bracer|Jacket|Boot\d*|Boot_\d+|Sleeve|Turnover|Scarf|Braid)/.test(o.name)
    const ratio=preserve?.48:seam?.48:/Lock|Wrap|Upper|Lower/.test(o.name)?(process.argv.includes('r7')?.163:process.argv.includes('r6')?.143:process.argv.includes('r4')?.148:process.argv.includes('r3')?.173:process.argv.includes('r2')?.193:.22):.15
    const [reduced]=simp.simplifyWithAttributes(idx,p.array,3,n.array,3,[.012,.012,.012],null,
        Math.min(idx.length,Math.max(36,Math.floor(idx.length*ratio/3)*3)),preserve?.003:seam?.004:.035)
    assert(reduced.length)
    original+=idx.length/3
    total+=reduced.length/3
    const material=json.materials.findIndex(m=>m.name===o.material.name)
    assert(material>=0)
    const key=parser.associations.get(o)?.nodes??parser.associations.get(o.parent)?.nodes
    if(wearable)assert(Number.isInteger(key))
    const weapon=wearable&&key>=grip
    const tails=(process.argv.includes('r7')||process.argv.includes('r6'))&&!armed&&/^(Upper|Lower)$/.test(o.name)
    const bucket=material+(tails?2:weapon?1:0)*json.materials.length
    if(!groups.has(bucket))groups.set(bucket,{material,weapon,tails,vertices:[],indices:[]})
    const {vertices,indices}=groups.get(bucket)
    const ids=new Map()
    for(const i of reduced){
        if(!ids.has(i)){
            ids.set(i,vertices.length)
            if(comb&&o.material.name==='HairVertex'){
                const uv=g.attributes.uv
                assert(uv)
                locks.push(uv.getX(i),uv.getY(i))
            }
            vertices.push([p.getX(i),p.getY(i)-118,p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),
                ...(c?[c.getX(i),c.getY(i),c.getZ(i)]:[])])
        }
        indices.push(ids.get(i))
    }
})
const chunks=[],bufferViews=[],accessors=[],meshes=[],nodes=[]
let size=0
function block(buf,target,byteStride){
    const index=bufferViews.push({buffer:0,byteOffset:size,byteLength:buf.length,target,byteStride})-1
    const pad=Buffer.alloc((4-buf.length%4)%4)
    size+=buf.length+pad.length
    chunks.push(buf,pad)
    return index
}
for(const {material,weapon,tails,vertices,indices} of groups.values()){
    const color=vertices[0].length===9
    const stride=color?20:12
    const b=Buffer.alloc(vertices.length*stride)
    const min=[32767,32767,32767],max=min.map(x=>-x)
    assert(vertices.length<65536)
    vertices.forEach((v,i)=>{
        const base=i*stride
        for(let j=0;j<3;j++){
            const q=Math.round(v[j]*250)
            min[j]=Math.min(min[j],q)
            max[j]=Math.max(max[j],q)
            b.writeInt16LE(q,base+j*2)
            b.writeInt8(Math.round(127*v[j+3]),base+8+j)
            if(color)b.writeUInt16LE(Math.round(65535*v[j+6]),base+12+2*j)
        }
        if(color)b.writeUInt16LE(65535,base+18)
    })
    const bufferView=block(b,34962,stride)
    const attr=(componentType,byteOffset,opts={})=>accessors.push({bufferView,type:'VEC3',componentType,byteOffset,count:vertices.length,...opts})-1
    const attributes={POSITION:attr(5122,0,{min,max}),NORMAL:attr(5120,8,{normalized:true})}
    if(color)attributes.COLOR_0=attr(5123,12,{type:'VEC4',normalized:true})
    if(comb&&json.materials[material].name==='HairVertex'){
        assert.equal(locks.length,vertices.length*2)
        const packed=Uint16Array.from(locks,u=>Math.round(Math.min(1,Math.max(0,u))*65535))
        attributes.TEXCOORD_0=accessors.push({bufferView:block(Buffer.from(packed.buffer),34962),
            count:vertices.length,type:'VEC2',componentType:5123,normalized:true})-1
    }
    const index=accessors.push({bufferView:block(Buffer.from(new Uint16Array(indices).buffer),34963),count:indices.length,type:'SCALAR',componentType:5123})-1
    const name=(tails?'Ribbon_':weapon?'Sword_':'')+json.materials[material].name
    nodes.push({mesh:meshes.length,name,translation:[0,118,0],scale:[.004,.004,.004]})
    meshes.push({name,primitives:[{material,attributes,indices:index}]})
}
const data={asset:{version:'2.0'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,
    materials:json.materials,extensionsUsed:[...json.extensionsUsed,'KHR_mesh_quantization'],
    extensionsRequired:['KHR_mesh_quantization'],accessors,bufferViews,buffers:[{byteLength:size}]}
const meta=Buffer.from(JSON.stringify(data))
const head=Buffer.alloc(28+Math.ceil(meta.length/4)*4,32)
head.write('glTF')
head.writeUInt32LE(2,4)
head.writeUInt32LE(head.length+size,8)
head.writeUInt32LE(head.length-28,12)
head.write('JSON',16)
meta.copy(head,20)
head.writeUInt32LE(size,head.length-8)
head.write('BIN\0',head.length-4)
const output=Buffer.concat([head,...chunks])
await new GLTFLoader().parseAsync(Uint8Array.from(output).buffer,'')
const dest=comb?dir.replace('/r4/','/r5/source/').replace('/r7/','/r7/source/').replace('/r6/','/r6/source/'):dir
fs.mkdirSync(dest,{recursive:true})
fs.writeFileSync(dest+(wearable?'jade_wear.glb':'jade_lite.glb'),output)
console.log({original,total,groups:groups.size,bytes:output.length})
