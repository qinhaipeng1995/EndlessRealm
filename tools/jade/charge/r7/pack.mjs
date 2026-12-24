import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {pathToFileURL} from 'node:url'
const src='tools/jade/charge/',out='build/dev16/JV01-E02-R7/'
const template=name=>read(src+name+'.mjs','utf8')
write(out+'revision.mjs',template('revision').replace("process.argv.includes('--r5')","true").replace('r5?5','r5?7'))
const code=template('pack')
    .replace("base+'fabric_'","'build/dev16/JV01-E02-R5/fabric_'")
    .replace("source+'curls.json'","base+'locks.json'")
    .replace("roughnessFactor:.51","roughnessFactor:.405")
    .replace("    const parent=json.nodes.find",`
    const prim=json.meshes[mesh].primitives[0]
    json.meshes[mesh].weights=[0,0]
    json.meshes[mesh].extras={targetNames:['Crest','Release']}
    prim.targets=locks.targets.map(delta=>{
        const warped=shape.clone()
        warped.setAttribute('position',new Float32BufferAttribute(delta.flat().map((v,k)=>v+coord[k]),3))
        warped.computeVertexNormals()
        const diff=warped.attributes.normal.array.map((v,i)=>v-shape.attributes.normal.array[i])
        const a=new Float32BufferAttribute(delta.flat(),3)
        const min=[],max=[]
        for(let k=0;k<3;k++){
            min.push(Math.min(...delta.map(v=>v[k])))
            max.push(Math.max(...delta.map(v=>v[k])))
        }
        return {POSITION:append(a.array,'VEC3',count,{min,max}),NORMAL:append(diff,'VEC3',count)}
    })
    for(const [i,clip] of json.animations.entries()){
        const slice=rows.slice(cuts[i][1]*2,cuts[i][2]*2+1)
        const output=append(slice.flatMap(row=>row.SilkLocks.weights),'SCALAR',slice.length*2)
        const sampler=clip.samplers.push({input:clip.samplers[0].input,output,interpolation:'LINEAR'})-1
        clip.channels.push({sampler,target:{node:json.nodes.length,path:'weights'}})
        const root=json.nodes.findIndex(n=>n.name==='Root')
        const center=clip.channels.find(c=>c.target.node===root&&c.target.path==='translation')
        const y=JSON.parse(readFileSync(base+'centers.json')).slice(cuts[i][1]*4,cuts[i][2]*4+1)
        const xyz=y.flatMap((v,j)=>{const p=slice[Math.floor(j/2)].Root.translation;return [p[0],v,p[2]]})
        clip.samplers[center.sampler]={
            input:append(y.map((_,j)=>j/96),'SCALAR',y.length,{min:[0],max:[(y.length-1)/96]}),
            output:append(xyz,'VEC3',y.length),interpolation:'LINEAR'
        }
    }
    const parent=json.nodes.find`)
    .replaceAll("from './ornaments.mjs'","from '../../../tools/jade/charge/ornaments.mjs'")
    .replaceAll("from './fabric.mjs'","from '../../../tools/jade/charge/fabric.mjs'")
write(out+'bundle.mjs',code)
write(out+'verify.mjs',template('verify'))
write(out+'film.mjs',template('film'))
write(out+'track.js','window.track='+read(out+'metrics.json','utf8'))
for(const file of ['bundle','verify'])await import(pathToFileURL(out+file+'.mjs').href)
