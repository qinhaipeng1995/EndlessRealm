// Lossless size study. The archive is for local asset work, not a game loader.
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='build/dev16/JV01-C2/'
const keys=['original','wind','star','jade']
const hash=b=>createHash('sha256').update(b).digest('hex')
const tier='battle'
const file=key=>dir+key+'/jade_'+tier+'.glb'
const pool=new Map()
const manifest={files:{},sizes:[]}
let before=0,individual=0
for(const key of keys){
    const input=readFileSync(file(key))
    before+=input.length
    individual+=gzipSync(input,{level:9}).length
    const end=20+input.readUInt32LE(12)
    const gltf=JSON.parse(input.subarray(20,end))
    // Preserve the exact header, padding and ordered views for a byte-identical unpack.
    const offsets=[0,...gltf.bufferViews.map(v=>end+8+v.byteOffset),input.length]
    const order=[]
    for(let j=1;j<offsets.length;j++){
        const part=input.subarray(offsets[j-1],offsets[j])
        const id=hash(part)
        if(!pool.has(id)){
            manifest.sizes.push(part.length)
            pool.set(id,{part,index:pool.size})
        }
        order.push(pool.get(id).index)
    }
    manifest.files[key]={order,sha256:hash(input)}
}
const raw=Buffer.concat([Buffer.from(JSON.stringify(manifest)+'\n'),...Array.from(pool.values(),s=>s.part)])
const path=dir+'battle_shared.bin.gz'
writeFileSync(path,gzipSync(raw,{level:9}))
const packed=readFileSync(path)
const restored=gunzipSync(packed)
let cursor=restored.indexOf(10)+1
const {sizes,files}=JSON.parse(restored.subarray(0,cursor))
const chunks=sizes.map(size=>{
    const part=restored.subarray(cursor,cursor+size)
    cursor+=size
    return part
})
assert.equal(cursor,restored.length)
for(const key of keys){
    const entry=files[key]
    const data=Buffer.concat(entry.order.map(i=>chunks[i]))
    assert.equal(hash(data),entry.sha256)
    assert(data.equals(readFileSync(file(key))))
}
const result={before,individual,shared:raw.length,compressed:packed.length,sha256:hash(packed),verified:keys}
writeFileSync(dir+'shared.json',JSON.stringify(result,null,4))
console.log(result)
