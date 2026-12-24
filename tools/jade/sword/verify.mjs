import {readFileSync,statSync,writeFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import assert from 'node:assert/strict'
const r4=process.argv.includes('--r4')
const r3=r4||process.argv.includes('--r3')
const root=r3?'build/dev16/JV01-D3/':process.argv.includes('--r2')?'build/dev16/JV01-D2/':'build/dev16/JV01-D/'
const output=r4?'build/dev16/JV01-D4/':root
const report={}
const probe=process.argv.includes('--probe')
for(const key of (probe?['original']:['original','wind','star','jade'])){
    const check=JSON.parse(readFileSync(root+key+'/contacts.json'))
    const updated=ext=>statSync(root+key+'/'+ext).mtimeMs
    if(!probe)assert(updated('contacts.json')>=updated('sword.blend'),'Recheck contacts for '+key)
    assert.equal(check.records.length,r3?433:193)
    assert(check.minFloor>=-.00001)
    assert(check.records.slice(84).every(row=>Math.abs(row.floor)<.00001))
    if(!probe)for(const v of Object.values(check.bad))assert.deepEqual(v,[])
    const expressions=r4?JSON.parse(readFileSync(output+key+'/expression.json')):null
    if(r4){
        assert.equal(expressions.length,433)
        for(const e of expressions)assert.deepEqual(e.contacts,[0,0,0])
    }
    for(const tier of ['high','low','battle']){
        const file=key+'/jade_'+tier+'.glb'
        const data=readFileSync(output+file)
        const end=20+data.readUInt32LE(12)
        const g=JSON.parse(data.subarray(20,end))
        const bladeIndex=g.meshes[g.nodes.find(n=>n.name==='Sword').mesh].primitives.findIndex(p=>g.materials[p.material].name==='Frost')
        for(const m of g.meshes)for(const p of m.primitives)delete p.material
        data.fill(32,20,end)
        Buffer.from(JSON.stringify(g)).copy(data,20)
        const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
        assert.deepEqual(animations.slice(0,8).map(c=>[c.name,c.duration]),[
            ['SwordStudy',r3?9:4],['Launch',.25],['SwordRun',.75],['MovingStrike',.75],
            ['Brake',.25],['StandingStrike',.75],['Recoil',.5],['Guard',.75]
        ])
        const mixer=new T.AnimationMixer(scene)
        if(r3)assert.deepEqual(animations.slice(8,16).map(c=>c.name),
            ['Sweep','RisingCut','Thrust','Combo','Summon','Awaken','Recall','SwordFlight'])
        const boots=scene.getObjectByName('Boots')
        const bones=boots.skeleton.bones
        const blade=scene.getObjectByName('Sword').children[bladeIndex]
        const verts=blade.geometry.attributes.position
        const points=Array.from({length:verts.count},(_,i)=>new T.Vector3().fromBufferAttribute(verts,i))
        const extrema=(x,y)=>{
            const order=points.map((p,i)=>[i,x*p.x+y*p.y]).sort((a,b)=>a[1]-b[1])
            return [order[0][0],order.at(-1)[0]]
        }
        const [e0,e1]=extrema(.90,-.436)
        const [,tip]=extrema(.436,.90)
        function point(i){return blade.getVertexPosition(i,new T.Vector3()).applyMatrix4(blade.matrixWorld)}
        const direction=[]
        const joint=name=>bones[g.skins[0].joints.findIndex(i=>g.nodes[i].name===name)]
        const palm=joint('Palm.L'),elbow=joint('Elbow.L')
        assert(palm&&elbow)
        const handAxis=new T.Vector3(),armAxis=new T.Vector3()
        let maxWrist=0
        const robe=scene.getObjectByName('Robe')
        const face=scene.getObjectByName('HairFace')
        if(r4){
            assert.deepEqual(Object.keys(face.morphTargetDictionary),['Resolve','Smile','Flinch','Locks'])
            for(const morph of face.geometry.morphAttributes.position){
                assert(morph.array.every(Number.isFinite))
                assert(morph.array.some(x=>Math.abs(x)>.001))
            }
        }
        let morphError=0
        const p=new T.Vector3()
        function sample(name){
            const clip=animations.find(c=>c.name===name)
            const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
            action.clampWhenFinished=true
            action.play()
            const rows=[]
            for(let i=0;i<=Math.round(clip.duration*48);i++){
                action.paused=false
                mixer.setTime(i/48)
                scene.updateMatrixWorld(true)
                const pose=bones.flatMap(b=>b.matrixWorld.toArray()).concat(robe.morphTargetInfluences)
                if(r4&&face.morphTargetInfluences){
                    pose.push(...face.morphTargetInfluences)
                    if(name==='SwordStudy')morphError=Math.max(morphError,diff(face.morphTargetInfluences,expressions[i].weights))
                }
                const legs=bones.filter(b=>/^(Boot|Sole|Shin|Thigh)/.test(b.name)).flatMap(b=>b.matrixWorld.toArray())
                let y=Infinity
                if(name==='SwordStudy'){
                    const a=point(e0),b=point(e1),end=point(tip)
                    const axis=end.clone().sub(a.clone().lerp(b,.5)).normalize()
                    const edge=b.clone().sub(a).normalize()
                    direction.push({axis,edge,end,pitch:T.MathUtils.radToDeg(Math.asin(axis.y))})
                    handAxis.set(0,1,0).transformDirection(palm.matrixWorld)
                    armAxis.set(0,1,0).transformDirection(elbow.matrixWorld)
                    maxWrist=Math.max(maxWrist,T.MathUtils.radToDeg(handAxis.angleTo(armAxis)))
                    for(let j=0;j<boots.geometry.attributes.position.count;j++){
                        boots.getVertexPosition(j,p).applyMatrix4(boots.matrixWorld)
                        y=Math.min(y,p.y)
                    }
                }
                const soles=['Boot.L','Boot.R'].flatMap(b=>joint(b).matrixWorld.toArray())
                const anchors=['Sole.L','Sole.R'].map(b=>joint(b).matrixWorld.elements[14])
                const lean=new T.Vector3(0,1,0).transformDirection(joint('Chest').matrixWorld)
                rows.push({pose,legs,soles,anchors,lean:T.MathUtils.radToDeg(Math.atan2(lean.z,lean.y)),ground:y+.95})
            }
            action.stop()
            return rows
        }
        function diff(a,b){return Math.max(...a.map((v,i)=>Math.abs(v-b[i])))}
        const master=sample('SwordStudy')
        const old=sample('Run')
        const walk=sample('SwordRun')
        const moving=sample('MovingStrike')
        assert.equal(walk.length,old.length)
        assert.equal(moving.length,old.length)
        let legs=0,continuity=0,loop=diff(master[0].pose,master.at(-1).pose)
        for(let i=0;i<old.length;i++){
            legs=Math.max(legs,diff(old[i].legs,walk[i].legs),diff(old[i].legs,moving[i].legs))
        }
        const offsets=[0,6,24,42,48,66,78]
        if(r3)offsets.push(96,112,128,96,144,168,192,144)
        for(const [i,offset] of offsets.entries()){
            const a=sample(animations[i+1].name)
            a.forEach((row,j)=>continuity=Math.max(continuity,diff(row.pose,master[j+offset*2].pose)))
            if([1,2,4,5,6,10,14].includes(i))loop=Math.max(loop,diff(a[0].pose,a.at(-1).pose))
        }
        const floor=Math.max(...master.map((r,i)=>Math.abs(r.ground-check.records[i].floor)))
        const front=Math.min(...direction.slice(0,49).map(r=>r.axis.z))
        const cuts=[24,48].map(start=>{
            const arc=direction.slice(2*start+11,2*start+22)
            const strike=arc[7]
            const down=arc.slice(1).every((row,i)=>row.pitch<arc[i].pitch)
            const velocity=arc[8].end.clone().sub(arc[6].end).normalize()
            const side=Math.abs(velocity.dot(strike.axis.clone().cross(strike.edge).normalize()))
            return {lift:arc[0].pitch,finish:arc.at(-1).pitch,down,forward:strike.axis.z,side}
        })
        report[file]={legs,continuity,loop,floor,maxWrist,front,cuts}
        if(r4){
            assert(morphError<.00001,String(morphError))
            report[file].morphError=morphError
            report[file].addedBytes=data.length-statSync(root+file).size
        }
        if(key==='original'&&tier==='high')console.log(root,front,cuts)
        if(r3){
            const planted=Math.max(...master.slice(96).map(row=>diff(row.soles,master[96].soles)))
            const reach=t=>direction[t*2].end.z
            const supports=[6,15,24,33].map((start,i)=>{
                const travel=master.slice(2*start,2*start+9).map(row=>row.anchors[i%2])
                const speed=travel.reduce((s,v,j)=>s+v*(4-j),0)/30
                const deviation=Math.max(...travel.map((v,j)=>Math.abs(v-travel[0]+.06413*j/2)))
                return {speed,deviation}
            })
            assert(supports.every(r=>Math.abs(r.speed-.06413)<.0001&&r.deviation<.009))
            const motions={
                planted,
                supports,
                chestAt14:master[28].lean,
                sweep:direction[202].end.x-direction[214].end.x,
                rising:direction[244].end.y-direction[232].end.y,
                thrust:reach(135)-reach(131),
                flight:reach(182)-reach(165)
            }
            Object.assign(report[file],motions)
            if(key==='original'&&tier==='high')console.log(motions)
            assert(planted<.0001&&motions.sweep>.65&&motions.rising>.9&&motions.thrust>.20&&motions.flight>.8)
        }
        if(process.argv.includes('--r2')||r3){
            assert(front>.60)
            for(const c of cuts)assert(c.down&&c.lift>70&&c.finish< -8&&c.forward>.92&&c.side<.30)
        }
        console.log(file,legs,continuity,loop,floor,maxWrist)
        assert(maxWrist<37)
        assert(legs<.00001&&continuity<.00001&&loop<.00001&&floor<.001)
    }
}
if(!probe)writeFileSync(output+'verified.json',JSON.stringify(report,null,4))
