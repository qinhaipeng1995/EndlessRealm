import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const dir='build/jade_volume/'
const raw=fs.readFileSync(dir+'jade.glb')
const len=raw.readUInt32LE(12)
const source=JSON.parse(raw.subarray(20,20+len).toString())
const data=raw.subarray(28+len)
function read(id){
    const a=source.accessors[id],v=source.bufferViews[a.bufferView]
    if(a.sparse){
        assert.equal(a.type,'VEC3')
        const {indices,values,count}=a.sparse
        const at=block=>data.byteOffset+source.bufferViews[block.bufferView].byteOffset+(block.byteOffset||0)
        const Id={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[indices.componentType]
        const ids=new Id(data.buffer,at(indices),count)
        const src=new Float32Array(data.buffer,at(values),count*3)
        const out=new Float32Array(a.count*3)
        for(let i=0;i<count;i++)out.set(src.subarray(i*3,i*3+3),ids[i]*3)
        return out
    }
    assert.ok(!v.byteStride&&!a.sparse)
    const Type={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType]
    return new Type(data.buffer,data.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC2:2,VEC3:3,VEC4:4,SCALAR:1,MAT4:16})[a.type])
}
const skin=source.skins[0]
const blocks=[]
let size=0
function put(values){
    const at=size
    const buf=Buffer.from(values.buffer,values.byteOffset,values.byteLength)
    blocks.push(buf)
    size+=buf.byteLength
    if(size%4){blocks.push(Buffer.alloc(4-size%4));size+=4-size%4}
    return at
}
const parts=[]
for(const mesh of source.meshes){
    assert.equal(mesh.primitives.length,1)
    const p=mesh.primitives[0],a=p.attributes
    const pos=read(a.POSITION),n=pos.length/3
    const wt=read(a.WEIGHTS_0),ji=read(a.JOINTS_0)
    const pairs=new Uint8Array(n*3)
    for(let i=0;i<n;i++){
        const j=i*4
        assert.ok(Math.abs(wt[j]+wt[j+1]-1)<.0001)
        pairs.set([ji[j],ji[j+1],Math.round(wt[j]*255)],3*i)
    }
    const q=(x,s)=>Math.round(x*s)
    const uv=read(a.TEXCOORD_0),idx=read(p.indices)
    assert.ok(idx instanceof Uint16Array)
    assert.ok(pos.every(x=>Math.abs(x)<255))
    // Adjacent triangles usually reference nearby vertices. Zigzag preserves
    // long backwards jumps at breaks between the UV islands.
    let last=0
    const deltas=[]
    for(const index of idx){
        const diff=index-last
        last=index
        let z=(diff<<1)^(diff>>31)
        while(z>=128){deltas.push(128|(z&127));z>>>=7}
        deltas.push(z)
    }
    const rigid=pairs.every((v,i)=>v===pairs[i%3])
    const part={name:mesh.name,n,vertices:put(Int16Array.from(pos,x=>q(x,128))),
        normal:put(Int8Array.from(read(a.NORMAL),x=>q(x,127))),
        uv:put(Uint16Array.from(uv,x=>q(x,65535))),
        pairs:rigid?[...pairs.subarray(0,3)]:put(pairs),indices:put(new Uint8Array(deltas)),bytes:deltas.length,count:idx.length}
    if(p.targets){
        const morph=read(p.targets[0].POSITION)
        assert.ok(morph.every((v,i)=>i%3===2||Math.abs(v-(i%3===1?morph[i+1]*20/113:0))<.0001))
        part.blink=put(Int16Array.from({length:n},(_,i)=>q(morph[3*i+2],32767)))
    }
    parts.push(part)
}
const tracks=[]
for(const clip of source.animations){
    for(const channel of clip.channels){
        const {target}=channel
        const sampler=clip.samplers[channel.sampler]
        const time=read(sampler.input),values=read(sampler.output)
        const stride=values.length/time.length
        if(values.every((v,i)=>Math.abs(v-values[i%stride])<.00001))continue
        tracks.push({node:source.nodes[target.node].name,path:target.path,step:sampler.interpolation==='STEP',
            time:put(time),count:time.length,values:put(values),length:values.length})
    }
}
const bones=skin.joints.map(id=>{
    const node=source.nodes[id]
    return {name:node.name,r:node.rotation,p:node.translation,s:node.scale,
        children:(node.children||[]).map(i=>skin.joints.indexOf(i))}
})
const inverse=put(read(skin.inverseBindMatrices))
const meta=Buffer.from(JSON.stringify({parts,tracks,bones,inverse,size}),'ascii')
const header=Buffer.alloc(8+Math.ceil(meta.length/4)*4,32)
header.write('JDE2')
header.writeUInt32LE(header.length,4)
meta.copy(header,8)
const packed=Buffer.concat([header,...blocks])
const browser=await chromium.launch({channel:'msedge'})
try{
    const page=await browser.newPage()
    const image=source.bufferViews[source.images[0].bufferView]
    const png=data.subarray(image.byteOffset,image.byteOffset+image.byteLength)
    const url=await page.evaluate(async src=>{
        const img=new Image()
        img.src=src
        await img.decode()
        const canvas=document.createElement('canvas')
        canvas.width=img.width;canvas.height=img.height
        canvas.getContext('2d').drawImage(img,0,0)
        return canvas.toDataURL('image/webp',.93)
    },'data:image/png;base64,'+png.toString('base64'))
    assert.ok(url.startsWith('data:image/webp;'))
    const tex=Buffer.from(url.split(',')[1],'base64')
    fs.mkdirSync(dir+'mobile',{recursive:true})
    fs.writeFileSync(dir+'mobile/jade.bin',packed)
    fs.writeFileSync(dir+'mobile/jade.webp',tex)
    console.log({original:raw.length,mesh:packed.length,tex:tex.length,total:packed.length+tex.length,tracks:tracks.length})
}finally{await browser.close()}
