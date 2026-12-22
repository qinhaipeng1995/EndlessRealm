// Compare projected 3D landmarks in pixels of wardrobe_jade_concept.png.
// R5 shares the R4 source mesh. Only the standing camera target differs.
import fs from 'node:fs'
import {Vector3,Box3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const root='build/dev16/JV01/'
const landmarks=[
    ['左眼','Limbus',459,383],['右眼','Limbus.001',520,379],
    ['微笑','Smile',493,409],['腰扣','Hub',520,517],
    ['握拳','Fist',392,561],['护手','Guard',608,451],
    ['剑首','Pommel',568,539],['剑尖','Blade',696,273,'top'],
    ['流苏末端','Tassel',528,602,'bottom']
]
async function measure(version,shift){
    const buf=fs.readFileSync(root+version+'/armed/jade_figure.glb')
    const {scene,parser}=await new GLTFLoader().parseAsync(Uint8Array.from(buf).buffer,'')
    scene.updateMatrixWorld(true)
    return landmarks.map(([,name,,,mode])=>{
        const index=parser.json.nodes.findIndex(o=>o.name===name)
        if(index<0)throw Error(name)
        const box=new Box3(),v=new Vector3()
        let tip
        scene.traverse(o=>{
            if(!o.isMesh||(parser.associations.get(o)?.nodes??parser.associations.get(o.parent)?.nodes)!==index)return
            const p=o.geometry.attributes.position
            for(let i=0;i<p.count;i++){
                v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).multiplyScalar(3.47)
                v.set(478+.71*v.x,753-.71*((v.y+shift)*Math.cos(.128)-v.z*Math.sin(.128)),0)
                box.expandByPoint(v)
                if(!tip||v.y<tip.y)tip=v.clone()
            }
        })
        if(box.isEmpty())throw Error(name)
        box.getCenter(v)
        if(mode==='top')v.copy(tip)
        if(mode==='bottom')v.y=box.max.y
        return v
    })
}
const previous=await measure('r4',0)
const rev=process.argv.includes('r7')?'r7':'r6'
const updated=await measure(rev,12)
const report=landmarks.map(([part,,x,y],i)=>{
    const reference=new Vector3(x,y,0)
    const error=p=>+p.distanceTo(reference).toFixed(2)
    return {part,x,y,projectedX:+updated[i].x.toFixed(2),projectedY:+updated[i].y.toFixed(2),
        r5:error(previous[i]),[rev]:error(updated[i])}
})
console.table(report)
fs.writeFileSync(root+rev+'/pose.json',JSON.stringify(report,null,4))
