import assert from 'node:assert/strict'

// Keep the old timeline first. Subclips use byte ranges of its original
// tracks, so consumers can play an isolated motion without an extra rig.
export function appendClips(g,chunks,get){
    const master=g.animations[0]
    const clock=new Map()
    function input(count,duration){
        const key=count+'/'+duration
        if(clock.has(key))return clock.get(key)
        const times=Float32Array.from({length:count},(_,i)=>i*duration/(count-1))
        const bufferView=g.bufferViews.push({buffer:0})-1
        chunks.push(Buffer.from(times.buffer))
        const id=g.accessors.push({bufferView,componentType:5126,count,type:'SCALAR',min:[0],max:[times[count-1]]})-1
        clock.set(key,id)
        return id
    }
    for(const [name,start,end] of [['SwordPose',1,49],['StartRun',49,55],['Run',55,73]]){
        const animation=structuredClone(master)
        animation.name=name
        const cache=new Map()
        for(const s of animation.samplers){
            const count=g.accessors[s.input].count
            assert([145,2].includes(count))
            const duration=(end-start)/24
            if(count===2){
                const data=get(s.output)
                assert(data.slice(0,data.length/2).every((x,j)=>Math.abs(x-data[j+data.length/2])<1e-5))
                s.input=input(2,duration)
                continue
            }
            const n=(end-start)*2+1
            s.input=input(n,duration)
            if(!cache.has(s.output)){
                const a=structuredClone(g.accessors[s.output])
                assert(a.componentType===5126&&!a.sparse)
                const width=a.count/count
                const bytes={VEC3:12,VEC4:16,SCALAR:4}[a.type]
                assert(bytes&&Number.isInteger(width))
                a.byteOffset=(a.byteOffset||0)+(start-1)*2*width*bytes
                a.count=n*width
                delete a.min
                delete a.max
                cache.set(s.output,g.accessors.push(a)-1)
            }
            s.output=cache.get(s.output)
        }
        g.animations.push(animation)
    }
}
