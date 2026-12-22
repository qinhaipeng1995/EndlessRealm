import {jadeMaterial,elevatedView} from './light.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import bytes from '../../build/jade_volume/jade.glb'
const camera=new T.OrthographicCamera(-139,139,254,-24,1,1500)
camera.position.z=700
import {blade,jewel} from '../../client/modelWear.ts'
import {Parts} from '../../client/modelParts.ts'
import {FABRICS} from '../../client/tailoring.ts'
let model,last,mixer
const groups=[
    ['Blade','Grip','Hilt'],['Knot'],['Coat','SleeveNear','SleeveFar','Tunic','Scarf','Streamer','Collar'],
    ['PantsNear','PantsFar'],['BootNear','BootFar'],['Buckle'],['GuardNear'],['GuardFar']
]
// The ponytail and trailing scarf extend beyond the frontal width on a turn.
// Cache angular bounds once, then move the orthographic crop around the feet.
const slices=96
const edges=new Float32Array(slices*2)
function measureRig(root){
    const center=new T.Vector3()
    root.updateMatrixWorld(true)
    root.traverse(mesh=>{
        if(!mesh.isSkinnedMesh)return
        const xyz=mesh.geometry.attributes.position
        const margin=['Ponytail','Wisp','Curl','LowerCurl','Streamer','Scarf'].includes(mesh.name)?5:1
        const cs=Array.from({length:slices},(_,i)=>Math.cos(i*2*Math.PI/slices))
        const sn=Array.from({length:slices},(_,i)=>Math.sin(i*2*Math.PI/slices))
        for(let j=0;j<xyz.count;j++){
            center.fromBufferAttribute(xyz,j).applyMatrix4(mesh.matrixWorld)
            for(let i=0;i<slices;i++){
                const x=center.x*cs[i]+center.z*sn[i]
                if(x-margin<edges[i*2])edges[i*2]=x-margin
                if(x+margin>edges[i*2+1])edges[i*2+1]=x+margin
            }
        }
    })
}
function fitAngle(angle){
    const cursor=((angle/(Math.PI*2))%1+1)%1*slices
    const i=Math.floor(cursor)%slices,j=(i+1)%slices,f=cursor%1
    const l=T.MathUtils.lerp(edges[2*i],edges[2*j],f)
    const r=T.MathUtils.lerp(edges[2*i+1],edges[2*j+1],f)
    const zoom=Math.min(1,216/(r-l))
    const center=(Math.min(0,l+108/zoom)+Math.max(0,r-108/zoom))*T.MathUtils.smoothstep(Math.abs(Math.sin(angle)),0,.10)
    camera.left=center-139/zoom
    camera.right=center+139/zoom
    camera.top=254/zoom
    camera.bottom=-24/zoom
    camera.updateProjectionMatrix()
    elevatedView(camera)
}
const variants=new Map()
const restInverse=new Map()
const accent=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.36})
const sole=new T.Vector3()
function dress(look){
    if(last===look)return
    last=look
    for(const child of variants.values())child.visible=false
    groups.forEach((names,i)=>{
        const set=look.sets[i]
        for(const name of names){
            const part=model.getObjectByName(name)
            part.visible=i!==0||set===0
            part.material.color.setHex(set===0?0xffffff:FABRICS[set].light)
        }
        if(!set||![0,1,5,6,7].includes(i))return
        const grade=look.qualities?.[i]??0
        const key=[i,set,grade].join('/')
        let mesh=variants.get(key)
        if(!mesh){
            const p=new Parts()
            if(!i)blade(p,set,grade)
            else jewel(p,set,0,0,0,grade>=4?4:3)
            mesh=new T.Mesh(p.finish(),accent)
            const at={0:[52,109,55],1:[-10,212,-3],5:[15,108,26],6:[-30,94,39],7:[41,108,55]}
            mesh.position.set(...at[i])
            mesh.position.y+=(mesh.position.z-105/2.412)*20/113
            if(!i){mesh.scale.setScalar(2.35);mesh.rotation.z=-.41}
            variants.set(key,mesh)
            const joint={0:'GripJoint',1:'Skull',5:'Pelvis',6:'ForeNear',7:'ForeFar'}[i]
            const parent=model.getObjectByName(joint)
            mesh.applyMatrix4(restInverse.get(joint))
            parent.add(mesh)
        }
        mesh.visible=true
    })
}
const scene=new T.Scene()
export async function prepare(){
    try{
        installJade(await new GLTFLoader().parseAsync(bytes.buffer,''))
    }catch(e){model=null;console.warn('使用原模型',e)}
}
export function installJade(gltf){
    try{
        model=gltf.scene
        measureRig(model)
        model.updateMatrixWorld(true)
        model.traverse(node=>{if(node.isBone)restInverse.set(node.name,node.matrixWorld.clone().invert())})
        mixer=new T.AnimationMixer(model)
        for(const clip of gltf.animations)mixer.clipAction(clip).play()
        model.traverse(child=>{if(child.isMesh)child.material=jadeMaterial(child)})
        scene.add(model,new T.HemisphereLight(0xfffafa,0xffdec4,2.2))
        const key=new T.DirectionalLight(0xfff6e8,2);key.position.set(-3,6,4);scene.add(key)
    }catch(e){model=null;console.warn('使用原模型',e)}
}
export function releaseJade(){
    if(!model)return
    const textures=new Set()
    model.traverse(o=>{
        if(!o.isMesh)return
        if(o.material.map)textures.add(o.material.map)
        o.material.dispose()
        o.geometry.dispose()
    })
    textures.forEach(t=>t.dispose())
    model.getObjectByName('Face').skeleton.dispose()
    scene.clear()
    model=last=mixer=null
    variants.clear()
    restInverse.clear()
    edges.fill(0)
}
export function drawJade(renderer,g,angle,time,contact,look,overlay=false){
    if(!model)return false
    dress(look)
    g.canvas.dataset.sets=look.sets.join(',')
    model.rotation.y=angle-.32
    fitAngle(model.rotation.y)
    mixer.setTime(time)
    renderer.render(scene,camera)
    if(!overlay)g.clearRect(0,0,444,444)
    contact(g,222,404,128,22,.26)
    for(const part of ['BootNear','BootFar']){
        const q=sole.set(part==='BootNear'?-71:66,0,part==='BootNear'?65:-36)
            .multiplyScalar(1/2.412).applyMatrix4(model.matrixWorld).project(camera)
        contact(g,222*(1+q.x),222*(1-q.y),36,9,.56)
    }
    g.drawImage(renderer.domElement,0,0,444,444)
    return true
}
