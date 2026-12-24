import {MeshoptSimplifier as simplifier} from 'meshoptimizer'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const refine=process.argv.includes('--refine')
const polish=refine||process.argv.includes('--polish')
const base=refine?'build/dev16/JV01-C2/':polish?'build/dev16/JV01/polish/':'build/dev16/JV01/outfits/'
await simplifier.ready
simplifier.useExperimentalFeatures=true
const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
const stats={}
for(const key of polish?['wind','star','jade','original']:['wind','star','jade']){
const dir=base+key+'/'
stats[key]={}
for(const [tier,pixels] of [['high',2048],['low',512],...(polish?[['battle',512]]:[])]){
    const file=readFileSync(dir+'raw'+pixels+'.glb')
    const end=20+file.readUInt32LE(12)
    const g=JSON.parse(file.subarray(20,end))
    const chunks=g.bufferViews.map(v=>file.subarray(end+8+v.byteOffset,end+8+v.byteOffset+v.byteLength))
    function view(id,type){
        const v=chunks[id]
        return new types[type](v.buffer,v.byteOffset,v.length/types[type].BYTES_PER_ELEMENT)
    }
    function get(id){
        const a=g.accessors[id]
        if(!a.sparse)return view(a.bufferView,a.componentType)
        const values=new types[a.componentType](a.count*sizes[a.type])
        const {indices:i,values:v}=a.sparse
        const ids=view(i.bufferView,i.componentType),src=view(v.bufferView,a.componentType)
        ids.forEach((key,j)=>values.set(src.subarray(j*3,j*3+3),key*3))
        return values
    }
    function put(id,values){
        const a=g.accessors[id],n=sizes[a.type]
        if(a.sparse){
            a.bufferView=a.sparse.values.bufferView
            chunks[a.sparse.indices.bufferView]=Buffer.alloc(4)
            delete a.sparse
        }
        a.count=values.length/n
        chunks[a.bufferView]=Buffer.from(values.buffer,values.byteOffset,values.byteLength)
        if(a.min){
            a.min=Array(n).fill(Infinity)
            a.max=Array(n).fill(-Infinity)
            values.forEach((v,i)=>{
                a.min[i%n]=Math.min(a.min[i%n],v)
                a.max[i%n]=Math.max(a.max[i%n],v)
            })
        }
    }
    let active=0,total=0
    const high=tier==='high'
    const battle=tier==='battle'
    const root=g.nodes.find(n=>n.name==='Jade')
    // The default scene contains only the dressed variant. Keep alternative
    // nodes addressable by index for loading against the same skeleton.
    const alternatives=root.children.filter(i=>g.nodes[i].extras?.alternative)
    root.children=root.children.filter(i=>!alternatives.includes(i))
    g.scenes[0].extras={alternatives}
    assert.equal(alternatives.length,18)
    assert.equal(g.skins[0].joints.length,40)
    // Blender deduplicates index buffers for meshes with the same topology
    // (e.g. the two scarves). Give each simplified primitive a private copy.
    const assigned=new Set()
    for(const m of g.meshes)for(const p of m.primitives){
        const id=p.indices
        if(assigned.has(id)){
            const a=structuredClone(g.accessors[id])
            chunks.push(chunks[a.bufferView])
            a.bufferView=g.bufferViews.push({...g.bufferViews[a.bufferView]})-1
            p.indices=g.accessors.push(a)-1
        }
        assigned.add(id)
    }
    const processed=new Set()
    for(const node of g.nodes.filter(n=>n.mesh!==undefined)){
        if(['Upper','Lower'].includes(node.name))node.name+='Ribbon'
        for(const p of g.meshes[node.mesh].primitives){
            const ids=Object.values(p.attributes).concat((p.targets||[]).flatMap(Object.values))
            const idx=Uint32Array.from(get(p.indices))
            const pos=get(p.attributes.POSITION),norm=get(p.attributes.NORMAL)
            const scale=/Sword|Hand|Crown|Wrist|Ring|Pin|Necklace|Shoulder|SashTabs|Trail/.test(node.name)?1:/Ribbon/.test(node.name)?.35:.2
            let tri=idx
            if(idx.length>(battle?90:960)&&(!high||scale<1)){
                // Preserve the jaw, eyelids and hair silhouette. A narrow ribbon
                // or gold pin can use a much smaller share of the field budget.
                const fieldRatio=node.name==='HairFace'?.112:node.name==='Robe'?.078:
                    /Ribbon|Trail|Pin/.test(node.name)?.074:scale===1?.12:.055
                const ratio=battle?fieldRatio:high?.52:scale*.56
                // A decimated toe can lift off even with a perfectly planted
                // ankle. Protect the lower hull throughout heel-to-toe roll.
                let locks=null
                if(refine&&['Boots','Gaiters'].includes(node.name)){
                    locks=new Uint8Array(pos.length/3)
                    for(const sign of [-1,1])for(let deg=-8;deg<=24;deg++){
                        let best=Infinity,id=-1
                        const slope=Math.tan(deg*Math.PI/180)
                        for(let j=0;j<pos.length;j+=3){
                            if(sign*(pos[j]-.101)<=0)continue
                            const value=pos[j+1]-slope*pos[j+2]
                            if(value<best){id=j/3;best=value}
                        }
                        assert(id>=0)
                        locks[id]=1
                    }
                }
                const [simplified]=simplifier.simplifyWithAttributes(idx,pos,3,norm,3,[.008,.008,.008],locks,
                    3*Math.floor(idx.length/3*ratio),high?.003:battle?.042:.015,['LockBorder'])
                tri=simplified
            }
            total+=tri.length/3
            if(!node.extras.alternative)active+=tri.length/3
            if(tri.length===idx.length)continue
            const used=Array.from(new Set(tri)),remap=new Map(used.map((k,j)=>[k,j]))
            for(const id of ids){
                assert(!processed.has(id),'shared accessor '+id)
                processed.add(id)
                const a=g.accessors[id],n=sizes[a.type],src=get(id)
                const dst=new types[a.componentType](used.length*n)
                used.forEach((k,j)=>dst.set(src.subarray(k*n,k*n+n),j*n))
                put(id,dst)
            }
            put(p.indices,new types[g.accessors[p.indices].componentType](tri.map(v=>remap.get(v))))
        }
    }
    const anim=g.animations[0]
    anim.name='JadeMotion'
    for(const id of new Set(anim.samplers.map(t=>t.input))){
        const seconds=get(id)
        assert(Math.abs(seconds[0]-1/24)<1e-5)
        const fps=refine?48:24
        put(id,seconds.map(t=>Math.round((t-1/24)*fps)/fps))
    }
    for(const m of g.meshes)for(const p of m.primitives){
        const count=g.accessors[p.attributes.POSITION].count
        assert(get(p.indices).every(v=>v<count),m.name+' index out of bounds')
    }
    for(const track of anim.channels){
        const {node,path}=track.target
        const id=anim.samplers[track.sampler].output
        const width=path==='weights'?g.meshes[g.nodes[node].mesh].primitives[0].targets.length:sizes[g.accessors[id].type]
        g.nodes[node][path]=Array.from(get(id).slice(0,width))
    }
    if(refine)(await import('../refine/clips.mjs')).appendClips(g,chunks,get)
    let size=0
    const binary=[]
    chunks.forEach((chunk,i)=>{
        const pad=Buffer.alloc((4-chunk.length%4)%4)
        Object.assign(g.bufferViews[i],{byteOffset:size,byteLength:chunk.length})
        binary.push(chunk,pad)
        size+=chunk.length+pad.length
    })
    g.buffers[0].byteLength=size
    const json=Buffer.from(JSON.stringify(g))
    const pad=Buffer.alloc((4-json.length%4)%4,32)
    const header=Buffer.from(file.subarray(0,20))
    header.writeUInt32LE(28+json.length+pad.length+size,8)
    header.writeUInt32LE(json.length+pad.length,12)
    const bin=Buffer.from(file.subarray(end,end+8))
    bin.writeUInt32LE(size,0)
    const result=Buffer.concat([header,json,pad,bin,...binary])
    writeFileSync(dir+'jade_'+tier+'.glb',result)
    stats[key][tier]={bytes:result.length,pixels,total,active,bones:g.skins[0].joints.length,alternatives:alternatives.length}
}
}
console.log(stats)
writeFileSync(base+'assets.json',JSON.stringify(stats,null,4))
