import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {allParts,resolve} from './slots.mjs'
const refine=process.argv.includes('--refine')
const polish=refine||process.argv.includes('--polish')
const dir=refine?'build/dev16/JV01-C2/':polish?'build/dev16/JV01/polish/':'build/dev16/JV01/outfits/'
const suits=['wind','star','jade']
const info=JSON.parse(readFileSync(dir+'assets.json'))
const summary={}
if(polish){
    for(const key of ['original',...suits]){
        if(refine){
            const rows=JSON.parse(readFileSync(dir+key+'/sample.json'))
            assert.equal(rows.length,49)
            for(const row of rows){
                for(const field of ['trousers','boot','hand','ribbons','hair'])assert.equal(row[field],0,key+' '+field+' '+row.frame)
                assert(row.ground>=-.0001,key+' below ground')
                if(row.frame<=51||row.frame>=55&&(row.frame-55)%9<=5)assert(Math.abs(row.ground)<.0001)
            }
            continue
        }
        const {summary:motion,records}=JSON.parse(readFileSync(dir+key+'/stride.json'))
        assert.equal(records.length,25)
        assert.equal(motion.air,6)
        assert(motion.loop&&motion.maxStanceError<.001&&motion.slip<.001)
        assert.deepEqual(motion.maxContacts,[0,0,0,0])
        assert.deepEqual(motion.detached,[])
        for(const [frame,sign] of [[55,1],[64,-1]]){
            const {hands,feet}=records.find(r=>r.frame===frame)
            assert((hands[0][1]-hands[1][1])*sign>.25)
            assert((feet[1]-feet[0])*sign>.05)
        }
        for(const tier of ['high','low','battle']){
            const file=readFileSync(dir+key+'/jade_'+tier+'.glb')
            const g=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
            const index=g.nodes.findIndex(n=>n.name==='Robe')
            const channel=g.animations[0].channels.find(c=>c.target.node===index&&c.target.path==='weights')
            const sampler=g.animations[0].samplers[channel.sampler]
            assert.equal(g.nodes[index].weights.length,2)
            assert.equal(g.accessors[sampler.output].count,2*g.accessors[sampler.input].count)
            assert(info[key].battle.active<info[key].low.active)
        }
    }
}
for(const key of suits){
    const {frames}=JSON.parse(readFileSync(dir+key+'/contacts.json'))
    assert.equal(frames.length,73)
    for(const frame of frames){
        assert.equal(frame.ringSword,0)
        assert.equal(frame.tailCross,0)
        for(const item of ['HairPin','Shoulder','SashTabs','Necklace','FingerRing','FootPins','innerChain'])
            assert(frame[item]>0,key+' '+item)
        if(key==='star')assert(frame.StarTrail>0)
    }
}
for(const tier of polish?['high','low','battle']:['high','low']){
    let bones
    const parts=suits.map((key,i)=>{
        const buf=readFileSync(dir+key+'/jade_'+tier+'.glb')
        const g=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)))
        assert.equal(buf.length,info[key][tier].bytes)
        const joints=g.skins[0].joints.map(id=>g.nodes[id].name)
        assert.equal(joints.length,40)
        if(bones)assert.deepEqual(joints,bones)
        else bones=joints
        const nodes=g.nodes.filter(n=>n.mesh!==undefined)
        assert.deepEqual(nodes.map(n=>n.name).sort(),allParts(i).sort())
        assert.deepEqual(nodes.filter(n=>!n.extras.alternative).map(n=>n.name).sort(),
            resolve(Array(8).fill(i)).flat().sort())
        for(const n of nodes){
            assert(n.skin!==undefined,n.name)
            if(n.extras.slot!==undefined)assert.equal(n.extras.outfit,i,n.name)
        }
        return new Map(nodes.map(n=>[n.name,n.extras.slot]))
    })
    let combinations=0
    const cases=new Set()
    for(let j=0;j<4**8;j++){
        const state=Array.from({length:8},(_,k)=>((j>>2*k)&3)-1)
        const sets=resolve(state)
        const found=new Set()
        const names=new Set()
        for(const [i,group] of sets.entries())for(const name of group){
            assert(parts[i].has(name)&&!names.has(name),name)
            names.add(name)
            const slot=parts[i].get(name)
            if(slot===undefined)continue
            assert.equal(i,state[slot])
            found.add(slot)
            cases.add(slot+'-'+i)
        }
        assert.equal(found.size,state.filter(x=>x>=0).length)
        assert.equal(names.has('StarTrail'),state[2]===1)
        assert.equal(names.has('HipL'),state[2]<0&&state[3]>=0)
        assert.equal(names.has('Trousers'),state[2]>=0&&state[3]>=0)
        for(const [k,item] of ['Sword','Crown','Robe','InnerLegL','Boots','Necklace','FingerRing','Bracers'].entries())
            assert.equal(names.has(item),k===3?state[k]<0:state[k]>=0)
        for(const [k,item] of [[1,'PlainTie'],[2,'UnderTunic'],[4,'Gaiters'],[7,'WristWrap']])
            assert.equal(names.has(item),state[k]<0)
        combinations++
    }
    assert.equal(cases.size,24)
    summary[tier]={combinations,items:cases.size}
}
console.log(summary)
writeFileSync(dir+'verified.json',JSON.stringify(summary,null,4))
