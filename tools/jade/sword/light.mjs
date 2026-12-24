import * as T from 'three'
import {impact} from './surface.mjs'

const V=T.Vector3
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const fade=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const TAU=2*Math.PI
const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,
    depthWrite:false,side:T.DoubleSide,toneMapped:false})

export function swordLight(scene,mixer,action){
    const fx=new T.Group()
    scene.add(fx)
    const sword=scene.getObjectByName('Sword')
    const blade=sword.children.find(m=>m.material.name==='Frost')
    const pos=blade.geometry.attributes.position
    const vertices=Array.from({length:pos.count},(_,i)=>i)
    const along=i=>.436*pos.getX(i)+.90*pos.getY(i)
    vertices.sort((a,b)=>along(a)-along(b))
    const tip=vertices.at(-1)
    const samples=[]
    // The strip joins consecutive deformed tips. Pre-sampling keeps it stable when scrubbing in reverse.
    for(let i=0;i<=432;i++){
        action.paused=false
        mixer.setTime(i/48)
        scene.updateMatrixWorld(true)
        const p=blade.getVertexPosition(tip,new V()).applyMatrix4(blade.matrixWorld)
        const base=blade.getVertexPosition(vertices[0],new V()).applyMatrix4(blade.matrixWorld)
        samples.push({p,base})
    }
    const layers=[]
    for(const [inner,outer,color,strength] of [[.23,.99,0x13b9bd,.24],[.78,1,0x6cfff1,.58],[.98,1.008,0xfff6b1,.94]]){
        const geo=new T.BufferGeometry()
        const points=new T.BufferAttribute(new Float32Array(9*6),3)
        geo.setAttribute('position',points)
        const indices=[]
        for(let i=0;i<16;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
        geo.setIndex(indices)
        const mesh=new T.Mesh(geo,flat(color))
        mesh.frustumCulled=false
        mesh.renderOrder=2+layers.length
        layers.push({mesh,inner,outer,points,strength})
        fx.add(mesh)
    }
    const seal=new T.Group()
    fx.add(seal)
    const line=flat(0x188c88,.65),gold=flat(0xe4a438,.92),jade=flat(0x19bfb7,.72)
    function mesh(parent,geo,mat,x,y,z){
        const o=new T.Mesh(geo,mat)
        parent.add(o)
        o.position.set(x,y,z)
        return o
    }
    for(const [r,w,mat] of [[.72,.011,line],[.67,.004,gold],[.57,.008,jade]]){
        mesh(seal,new T.TorusGeometry(r,w,6,96),mat,0,0,0).rotation.x=Math.PI/2
    }
    for(let i=0;i<24;i++){
        const a=i*TAU/24
        const o=mesh(seal,new T.OctahedronGeometry(1),i%3?line:gold,.64*Math.sin(a),0,.64*Math.cos(a))
        o.scale.set(i%3?.01:.035,.009,i%3?.023:.086)
        o.rotation.y=a
    }
    // A second, upright seal sits behind the character, leaving the face unobstructed.
    const wheel=seal.clone()
    fx.add(wheel)
    for(let i=0;i<8;i++){
        const a=TAU*i/8
        const motif=mesh(wheel,new T.TorusGeometry(.061,.005,5,4),gold,.77*Math.sin(a),0,.77*Math.cos(a))
        motif.rotation.set(Math.PI/2,0,a)
        mesh(wheel,new T.OctahedronGeometry(.025),jade,.77*Math.sin(a),0,.77*Math.cos(a))
    }
    const echoes=[],sparks=[]
    const glow=document.createElement('canvas')
    glow.width=glow.height=96
    const ctx=glow.getContext('2d')
    const wash=ctx.createRadialGradient(48,48,0,48,48,48)
    wash.addColorStop(0,'rgba(249,255,231,.98)')
    wash.addColorStop(.18,'rgba(101,255,248,.72)')
    wash.addColorStop(.5,'rgba(12,225,210,.23)')
    wash.addColorStop(1,'rgba(19,211,220,0)')
    ctx.fillStyle=wash
    ctx.fillRect(0,0,96,96)
    const sprite=new T.SpriteMaterial({map:new T.CanvasTexture(glow),transparent:true,depthWrite:false,toneMapped:false})
    const glint=new T.Sprite(sprite)
    fx.add(glint)
    for(const side of [-1,1])for(const j of [0,1]){
        const o=new T.Group()
        fx.add(o)
        const crystal=mesh(o,new T.OctahedronGeometry(1),jade,0,.21,0)
        crystal.scale.set(.052,.29,.037)
        const core=mesh(o,new T.OctahedronGeometry(1),flat(0xe6fff7),0,.22,.012)
        core.scale.set(.013,.26,.022)
        const jewel=new T.Sprite(sprite)
        jewel.scale.setScalar(.24)
        o.add(jewel)
        const cross=mesh(o,new T.OctahedronGeometry(1),gold,0,0,0)
        cross.scale.set(.092,.028,.026)
        mesh(o,new T.CylinderGeometry(.012,.018,.13,6),line,0,-.063,0)
        mesh(o,new T.OctahedronGeometry(.027),gold,0,-.13,0)
        echoes.push({o,side,j})
    }
    for(let i=0;i<28;i++){
        sparks.push(mesh(fx,new T.OctahedronGeometry(1),i%3?gold:jade,0,0,0))
    }
    const p=new V(),base=new V(),v=new V()
    const hit=FINISH?impact(scene,samples):null
    return (t,enabled,feedback,camera)=>{
        if(hit)hit(t,feedback,camera)
        fx.visible=enabled
        if(!enabled)return
        const sweep=Math.max(...[30,54,102,117,132,176].map(a=>fade(t,a,a+2,a+5,a+9)))
        for(const {mesh,inner,outer,points,strength} of layers){
            mesh.visible=sweep>0
            if(!mesh.visible)continue
            mesh.material.opacity=strength*sweep
            for(let i=0;i<=8;i++){
                const f=Math.max(0,2*t-i*.74),k=Math.floor(f),a=samples[k],b=samples[Math.min(432,k+1)]
                p.lerpVectors(a.p,b.p,f-k)
                base.lerpVectors(a.base,b.base,f-k)
                for(let j=0;j<2;j++){
                    v.lerpVectors(base,p,j?outer:inner+(outer-inner)*(i/8)**2)
                    points.setXYZ(2*i+j,v.x,v.y,v.z)
                }
            }
            points.needsUpdate=true
        }
        const power=fade(t,151,166,191,207)
        glint.visible=power>0
        glint.position.copy(samples[Math.round(2*t)].p)
        glint.scale.setScalar(power*(.20+.06*Math.cos(t*.68)))
        seal.visible=power>0
        seal.scale.setScalar(power)
        seal.position.set(.1,-.91,.15)
        seal.rotation.set(.105,t*.058,0)
        wheel.visible=power>0
        wheel.scale.setScalar(power*1.36)
        wheel.position.set(.1,.03,-.32)
        wheel.rotation.set(Math.PI/2,-t*.016,0)
        for(const {o,side,j} of echoes){
            const k=fade(t,154+4*j,166+4*j,189+3*j,201+3*j)
            const shot=fade(t,174+j*2,182+j*2,185+j*2,197+j*2)
            o.visible=k>0
            o.scale.setScalar(k*(j?.85:1))
            o.position.set(.1+side*(.65+j*.19-.20*shot),-.21+.34*j+.04*Math.sin(.27*t+j*1.5)-.16*shot,-.13+.18*j+.86*shot)
            o.rotation.set(.28+(1.43-.42*j)*shot,-side*.24,-side*(.18+.23*j),'YXZ')
        }
        sparks.forEach((o,i)=>{
            o.visible=power>0
            const h=(t*.024+i*.381966)%1
            const r=.59+.21*Math.sin(i*7.2)
            o.position.set(.1+Math.cos(i*2.4+t*.034)*r,-.9+1.64*h,.12+Math.sin(i*2.4+t*.034)*r)
            const width=power*.015*Math.sin(Math.PI*h)
            o.scale.set(width,width*2.3,width)
        })
    }
}
