import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const base='build/dev16/JV01-C2/'
const assets=JSON.parse(readFileSync(base+'assets.json'))
const result={}
for(const tier of ['high','low','battle']){
    const seen=new Set()
    const data={all:0,images:0,repeatedImages:0,repeatedData:0}
    for(const key of Object.keys(assets)){
        const file=readFileSync(base+key+'/jade_'+tier+'.glb')
        data.all+=file.length
        const end=20+file.readUInt32LE(12)
        const gltf=JSON.parse(file.subarray(20,end))
        const images=new Set(gltf.images.map(i=>i.bufferView))
        const hashes=[]
        for(const [i,v] of gltf.bufferViews.entries()){
            const offset=end+8+v.byteOffset
            const hash=createHash('sha256').update(file.subarray(offset,offset+v.byteLength)).digest('hex')
            hashes.push(hash)
            if(images.has(i))data.images+=v.byteLength
            if(seen.has(hash))data[images.has(i)?'repeatedImages':'repeatedData']+=v.byteLength
        }
        for(const hash of hashes)seen.add(hash)
    }
    result[tier]=data
}
console.log(result)
writeFileSync(base+'budget.json',JSON.stringify(result,null,4))
