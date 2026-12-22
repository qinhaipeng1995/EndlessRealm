import * as T from 'three'
// No DOM or network dependency. The host supplies a decoded image and bytes.
export function unpackJade(buffer,image){
    const view=new DataView(buffer)
    if(view.getUint32(0)!==0x4a444532)throw Error('御剑使资源版本不匹配')
    const start=view.getUint32(4,true)
    const header=new Uint8Array(buffer,8,start-8)
    let json=''
    for(let i=0;i<header.length;i+=4096)json+=String.fromCharCode(...header.subarray(i,i+4096))
    const spec=JSON.parse(json)
    if(start+spec.size!==buffer.byteLength)throw Error('模型数据缺失')
    const root=new T.Group()
    const tex=new T.Texture(image)
    tex.flipY=false
    tex.colorSpace=T.SRGBColorSpace
    tex.needsUpdate=true
    const material=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})
    const bones=spec.bones.map(info=>{
        const o=new T.Bone()
        o.name=info.name
        if(info.r)o.quaternion.fromArray(info.r)
        if(info.p)o.position.fromArray(info.p)
        if(info.s)o.scale.fromArray(info.s)
        return o
    })
    spec.bones.forEach((info,i)=>info.children.forEach(k=>bones[i].add(bones[k])))
    for(const bone of bones)if(!bone.parent)root.add(bone)
    root.updateMatrixWorld(true)
    const floats=(at,n)=>new Float32Array(buffer,start+at,n)
    const inv=floats(spec.inverse,16*bones.length)
    const skeleton=new T.Skeleton(bones,bones.map((_,i)=>new T.Matrix4().fromArray(inv,16*i)))
    const attr=(array,n,normalized=false)=>new T.BufferAttribute(array,n,normalized)
    for(const p of spec.parts){
        const n=p.n
        const g=new T.BufferGeometry()
        const pos=Float32Array.from(new Int16Array(buffer,start+p.vertices,n*3),x=>x/128)
        g.setAttribute('position',attr(pos,3))
        g.setAttribute('normal',attr(new Int8Array(buffer,start+p.normal,n*3),3,true))
        g.setAttribute('uv',attr(new Uint16Array(buffer,start+p.uv,n*2),2,true))
        const fixed=Array.isArray(p.pairs)
        const pairs=fixed?p.pairs:new Uint8Array(buffer,start+p.pairs,n*3)
        const joints=new Uint8Array(n*4),weights=new Uint8Array(n*4)
        for(let j=0;j<n;j++){
            const i=fixed?0:3*j
            joints[4*j]=pairs[i]
            joints[4*j+1]=pairs[i+1]
            weights[4*j]=pairs[i+2]
            weights[4*j+1]=255-pairs[i+2]
        }
        g.setAttribute('skinIndex',attr(joints,4))
        g.setAttribute('skinWeight',attr(weights,4,true))
        const deltas=new Uint8Array(buffer,start+p.indices,p.bytes)
        const index=new Uint16Array(p.count)
        let cursor=0,previous=0
        for(let i=0;i<p.count;i++){
            let z=0,shift=0,octet
            do{
                if(cursor>=p.bytes||shift>14)throw Error('模型索引损坏')
                octet=deltas[cursor++]
                z|=(octet&127)<<shift
                shift+=7
            }while(octet&128)
            previous+=(z>>>1)^-(z&1)
            if(previous<0||previous>=n)throw Error('模型索引越界')
            index[i]=previous
        }
        g.setIndex(attr(index,1))
        if(p.blink!==undefined){
            const src=new Int16Array(buffer,start+p.blink,n)
            const morph=new Float32Array(3*n)
            for(let j=0;j<n;j++){
                morph[j*3+2]=src[j]/32767
                morph[j*3+1]=morph[j*3+2]*20/113
            }
            g.morphTargetsRelative=true
            g.morphAttributes.position=[attr(morph,3)]
        }
        const mesh=new T.SkinnedMesh(g,material)
        mesh.name=p.name
        mesh.bind(skeleton,new T.Matrix4())
        mesh.frustumCulled=false
        root.add(mesh)
    }
    const tracks=spec.tracks.map(t=>{
        const [key,Track]={
            rotation:['quaternion',T.QuaternionKeyframeTrack],
            translation:['position',T.VectorKeyframeTrack],
            weights:['morphTargetInfluences',T.NumberKeyframeTrack],
            scale:['scale',T.VectorKeyframeTrack],
        }[t.path]
        return new Track(t.node+'.'+key,floats(t.time,t.count),floats(t.values,t.length),
            t.step?T.InterpolateDiscrete:T.InterpolateLinear)
    })
    return {scene:root,animations:[new T.AnimationClip('JadeRig',-1,tracks)]}
}
