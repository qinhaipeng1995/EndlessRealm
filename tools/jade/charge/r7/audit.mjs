import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
import {flight} from '../../../../build/dev16/JV01-E02-R7/orbit.mjs'
import {JADE} from '../../../../build/dev16/JV01-E02-R7/jadeAnchors.ts'
import {JADE as R6} from '../../../../build/dev16/JV01-E02-FINE/jadeAnchors.ts'
const dir='build/dev16/JV01-E02-R7/'
const data=name=>JSON.parse(read(dir+name+'.json'))
const marks=data('marks'),trace=data('trace'),balance=data('balance'),metrics=data('metrics')
const dist=([x,y],[a,b],[c,d])=>{
    const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)))
    return Math.hypot(x-a-t*u,y-b-t*v)
}
const decode=s=>Array.from(s,c=>(c.charCodeAt(0)-32)*5)
const eyeGap=(m,c)=>Math.min(...m.eyes.concat(m.brow).map(p=>dist(p,c,c.slice(2))))*106/444
const round=n=>+n.toFixed(5)
const range=a=>[round(Math.min(...a)),round(Math.max(...a))]
const angle=c=>Math.atan2(c[1]-c[3],c[2]-c[0])*180/Math.PI
const gap=marks.map((m,i)=>eyeGap(m,decode(JADE[i])))
const turn=marks.map(m=>angle(m.coords))
const report={bladeGap:range(gap),anchorError:range(marks.flatMap((m,i)=>decode(JADE[i]).map((v,j)=>Math.abs(v-m.coords[j])))),
    angleError:range(marks.map((m,i)=>Math.abs(turn[i]-angle(decode(JADE[i]))))),
    at39:{previous:round(angle(decode(R6[39]))),now:round(turn[39]),gap:round(gap[39])},
    run:range(turn.slice(24,36)),ready:range(turn.slice(36,48)),hit:range(turn.slice(48,60)),recover:range(turn.slice(60)),
    bladeVisibility:range(marks.map(m=>Math.hypot(m.coords[0]-m.coords[2],m.coords[1]-m.coords[3]))),
    floor:range(trace.samples.map(m=>m.h)),drift:range(trace.drift),sightline:range(trace.samples.map(s=>s.eye)),
    bindings:JADE.length,overlapPairs:Object.keys(data('overlap')).length,
    landing:[17,18,20].map(t=>{const m=metrics[2*t];return {t,heel:round(m.sole[2][1]+.95),toe:round(m.sole[3][1]+.95),bend:round(m.knee[1]),hip:round(m.pelvis)}})}
assert.equal(marks.length,72)
assert.equal(data('blade').length,72)
assert.equal(trace.samples.length,217)
assert.ok(trace.samples.every(s=>s.h>-.00001))
assert.equal(Object.values(data('overlap')).flat().length,0)
assert.ok(data('bounds').every(f=>f.l>=1&&f.r<159&&f.t>0&&f.b<119))
assert.ok(Math.min(...gap)>10)
for(let j=0;j<12;j++){
    for(const base of [36,48,60])assert.deepEqual(JADE[24+j].slice(10,14),JADE[base+j].slice(10,14))
}
const tau=2*Math.PI
let gaps=[Infinity,Infinity,Infinity,Infinity],counts=[0,0,0,0]
for(let i=0;i<540;i++){
    for(let q=0;q<24;q++){
        const h=tau*q/24
        let count=0
        for(let k=0;k<3;k++){
            const f=flight(tau*(i/540+k/3),h)
            if(!f.alpha)continue
            count++
            const point=v=>[f.x+v*f.size*Math.sin(f.angle),f.y-v*f.size*Math.cos(f.angle)]
            const distance=p=>dist(p,point(-8),point(26))
            gaps[0]=Math.min(gaps[0],distance([49*Math.cos(h),49*Math.sin(h)]))
            for(const m of marks){
                const size=m.n<4?98:106
                const scale=size/444
                const shift=m.n<24?0:balance.offsets[m.n%12]
                for(const facing of [-1,1]){
                    const sample=([x,y])=>distance([facing*((x+shift)*scale-.5*size),y*scale+28-(m.n<4?.935:.91)*size])
                    gaps[1]=Math.min(gaps[1],...m.eyes.map(sample),...m.brow.map(sample))
                    gaps[2]=Math.min(gaps[2],sample(m.coords.slice(16,18)),sample(m.coords.slice(0,2)))
                    gaps[3]=Math.min(gaps[3],sample(m.coords.slice(10,12)),sample(m.coords.slice(12,14)),...m.feet.map(sample))
                }
            }
        }
        counts[count]++
    }
}
report.orbit={gaps:gaps.map(round),counts}
for(const platform of ['wx','tt']){
    const {frames,log,after}=data('mobile/'+platform)
    const source=JSON.parse(read(dir+'../JV01-E02-FINE/mobile/'+platform+'.json'))
    for(const [key,v] of Object.entries(source.frames))assert.equal(frames[key],v)
    assert.equal(after,0)
    assert(log.every(l=>l.armed===(platform==='tt')))
    const moving=log.filter(l=>l.n>=24)
    const reversed=moving.filter(m=>m.face===-1)
    const cuts=moving.filter(m=>m.n>=48&&m.n<60&&Number.isFinite(m.angle))
    assert(cuts.length>0&&reversed.length>0)
    assert(moving.every(m=>Math.sign(m.transform[0])===m.face))
    assert(moving.every(m=>Math.floor(m.phase*3/86)%12===m.n%12))
    const error=[],shoes=[]
    for(let i=1;i<moving.length;i++){
        const a=moving[i-1],b=moving[i]
        if(a.face!==b.face||a.phase>b.phase||Math.floor(a.phase/172)!==Math.floor(b.phase/172))continue
        if(Math.abs(b.x-a.x)<1||b.clock-a.clock>40||Math.abs(Math.abs(b.transform[0])-.477477)>.0001||Math.abs(a.transform[0]-b.transform[0])>.0001)continue
        const first=b.n%12<6
        if(b.n%6>(first?3:2))continue
        const x=l=>{
            const f=l.n%12,ankle=marks[l.n].coords[first?10:12]
            const dx=balance.offsets[f]+(.5-(l.phase*3/86%1))*balance.move*444/106
            return l.x+l.face*((ankle+dx)*106/444-53)
        }
        const foot=l=>x(l)+(marks[l.n].feet[first?0:2][0]-marks[l.n].coords[first?10:12])*l.face*106/444
        error.push(Math.abs(x(b)-x(a)))
        shoes.push(Math.abs(foot(b)-foot(a)))
    }
    report[platform]={samples:log.length,reverse:reversed.length,arcSamples:cuts.length,
        aligned:cuts.filter(l=>Math.cos(l.angle)*l.face>0).length,stepPhases:new Set(moving.map(l=>l.n%12)).size,
        stancePairs:error.length,ankleDelta:range(error),lowestHeelDelta:range(shoes),afterWarning:after}
}
console.log(report)
write(dir+'audit.json',JSON.stringify(report,null,2))
