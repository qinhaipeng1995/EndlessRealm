import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const r3=process.argv.includes('--r3')
const root=r3?'build/dev16/JV01-D3/':process.argv.includes('--r2')?'build/dev16/JV01-D2/':'build/dev16/JV01-D/'
const cuts=[['SwordStudy',0,r3?216:96],['Launch',0,6],['SwordRun',6,24],['MovingStrike',24,42],
    ['Brake',42,48],['StandingStrike',48,66],['Recoil',66,78],['Guard',78,96]]
if(r3)cuts.push(['Sweep',96,112],['RisingCut',112,128],['Thrust',128,144],['Combo',96,144],
    ['Summon',144,168],['Awaken',168,192],['Recall',192,216],['SwordFlight',144,216])
const args=process.argv.slice(2).filter(x=>x!=='--r2'&&x!=='--r3')
const keys=args.length?args:['original','wind','star','jade']
for(const key of keys){
    assert(['original','wind','star','jade'].includes(key))
    const rows=JSON.parse(readFileSync(root+key+'/motion.json'))
    assert.equal(rows.length,r3?433:193)
    for(const tier of ['high','low','battle']){
        const file='jade_'+tier+'.glb'
        const b=readFileSync('build/dev16/JV01-C2/'+key+'/'+file)
        const end=20+b.readUInt32LE(12)
        const g=JSON.parse(b.subarray(20,end))
        const blocks=[b.subarray(end+8)]
        let size=blocks[0].length
        function view(a){
            const buf=Buffer.from(Float32Array.from(a).buffer)
            const bufferView=g.bufferViews.push({buffer:0,byteOffset:size,byteLength:buf.length})-1
            blocks.push(buf)
            size+=buf.length
            return bufferView
        }
        const clock=new Map()
        function times(count,duration){
            const key=count+'/'+duration
            if(clock.has(key))return clock.get(key)
            const bufferView=view(Array.from({length:count},(_,i)=>duration*i/(count-1)))
            const id=g.accessors.push({bufferView,componentType:5126,type:'SCALAR',count,min:[0],max:[duration]})-1
            clock.set(key,id)
            return id
        }
        const tracks=g.animations[0].channels.map(({target})=>{
            const {node,path}=target
            const values=rows.map(row=>row[g.nodes[node].name][path])
            assert(values.every(v=>v.every(Number.isFinite)))
            if(path==='rotation'){
                for(let i=1;i<values.length;i++){
                    if(values[i].reduce((s,x,k)=>s+x*values[i-1][k],0)<0)values[i]=values[i].map(x=>-x)
                }
            }
            g.nodes[node][path]=values[0]
            const fixed=values.every(v=>v.every((x,k)=>Math.abs(x-values[0][k])<.000005))
            const bufferView=view((fixed?[values[0],values[0]]:values).flat())
            return {target,bufferView,fixed,width:values[0].length}
        })
        const clips=cuts.map(([name,a,z])=>{
            const clip={name,samplers:[],channels:[]}
            for(const {target,bufferView,fixed,width} of tracks){
                const count=fixed?2:2*(z-a)+1
                const input=times(count,(z-a)/24)
                const morph=target.path==='weights'
                const output=g.accessors.push({bufferView,byteOffset:fixed?0:a*2*width*4,
                    componentType:5126,count:count*(morph?width:1),type:morph?'SCALAR':'VEC'+width})-1
                const sampler=clip.samplers.push({input,output,interpolation:'LINEAR'})-1
                clip.channels.push({sampler,target})
            }
            return clip
        })
        g.animations.unshift(...clips)
        g.buffers[0].byteLength=size
        const json=Buffer.from(JSON.stringify(g))
        const pad=Buffer.alloc((4-json.length%4)%4,32)
        const header=Buffer.from(b.subarray(0,20))
        header.writeUInt32LE(28+json.length+pad.length+size,8)
        header.writeUInt32LE(json.length+pad.length,12)
        const bin=Buffer.from(b.subarray(end,end+8))
        bin.writeUInt32LE(size,0)
        const result=Buffer.concat([header,json,pad,bin,...blocks])
        writeFileSync(root+key+'/'+file,result)
        console.log(key,tier,result.length)
    }
}
