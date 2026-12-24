import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const base='build/dev16/JV01-C2/'
const stats=JSON.parse(readFileSync(base+'assets.json'))
const results={}
for(const suit of Object.keys(stats))for(const tier of ['high','low','battle']){
    const file=suit+'/jade_'+tier+'.glb'
    const data=readFileSync(base+file)
    assert.equal(data.length,stats[suit][tier].bytes)
    const end=20+data.readUInt32LE(12)
    const json=JSON.parse(data.subarray(20,end))
    // Keep the embedded geometry intact. Headless sampling does not need a texture decoder.
    for(const m of json.meshes)for(const p of m.primitives)delete p.material
    const str=Buffer.from(JSON.stringify(json))
    data.fill(32,20,end)
    str.copy(data,20)
    const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
    const boot=scene.getObjectByName('Boots')
    const robe=scene.getObjectByName('Robe')
    const mixer=new T.AnimationMixer(scene)
    assert.deepEqual(animations.map(c=>[c.name,c.duration]),[['JadeMotion',3],['SwordPose',2],['StartRun',.25],['Run',.75]])
    assert.equal(boot.skeleton.bones.length,40)
    const p=new T.Vector3()
    function sample(i){
        const action=mixer.clipAction(animations[i]).setLoop(T.LoopOnce,1)
        action.clampWhenFinished=true
        action.play()
        const rows=[]
        for(let j=0;j<=animations[i].duration*48;j++){
            action.paused=false
            mixer.setTime(j/48)
            scene.updateMatrixWorld(true)
            let y=Infinity
            if(i>1){
                for(let k=0;k<boot.geometry.attributes.position.count;k++){
                    boot.getVertexPosition(k,p).applyMatrix4(boot.matrixWorld)
                    y=Math.min(y,p.y)
                }
            }
            rows.push({floor:y+.95,pose:boot.skeleton.bones.flatMap(b=>b.matrixWorld.toArray()).concat(robe.morphTargetInfluences)})
        }
        action.stop()
        return rows
    }
    const master=sample(0)
    const diff=(a,b)=>Math.max(...a.pose.map((n,j)=>Math.abs(n-b.pose[j])))
    let deviation=0
    for(const [i,start] of [[1,0],[2,96],[3,108]]){
        const rows=sample(i)
        for(const [j,row] of rows.entries())deviation=Math.max(deviation,diff(row,master[start+j]))
        if(i===3){
            const loop=diff(rows[0],rows.at(-1))
            const support=Math.max(...rows.filter((_,j)=>j%18<=10).map(r=>Math.abs(r.floor)))
            results[file]={deviation,loop,support,air:rows.filter((r,j)=>!(j%2)&&r.floor>.002).length}
            console.log(file,results[file])
            assert(loop<.0001&&deviation<.0001&&support<.00001&&results[file].air===6)
        }
    }
}
writeFileSync(base+'sampling.json',JSON.stringify(results,null,4))
