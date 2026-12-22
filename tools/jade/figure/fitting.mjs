import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import bytes from '../../../build/dev16/JV01/r4/armed/jade_wear.glb'
import {Parts} from '../../../client/modelParts.ts'
import {blade} from '../../../client/modelWear.ts'
import {finishModel,bladeLight} from './lighting.mjs'

const scene=new T.Scene()
const camera=new T.OrthographicCamera(-139,139,254,-24,1,1500)
camera.position.z=700
let model
const variants=new Map()
const original=[]
function equip(set,quality){
    for(const o of original)o.visible=set===0
    for(const o of variants.values())o.visible=false
    if(set===0)return
    const key=set*10+quality
    if(!variants.has(key)){
        const p=new Parts()
        blade(p,set,quality)
        const o=new T.Mesh(p.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.21}))
        o.rotation.z=-Math.atan2(.436,.9)
        o.scale.setScalar(7.95/3.47)
        o.position.set((JADE_POSE?185:183)-6*7.95*.436,(JADE_POSE?439:424)-6*7.95*.9,156).multiplyScalar(1/3.47)
        o.castShadow=o.receiveShadow=true
        model.add(o)
        variants.set(key,o)
    }
    variants.get(key).visible=true
}
export async function prepare(input=bytes,armed=true){
    if(location.hash==='#fallback')return
    try{
        const asset=await new GLTFLoader().parseAsync(input.slice().buffer,'')
        if(model){
            const materials=new Set()
            scene.traverse(o=>{
                if(o.isMesh){
                    o.geometry.dispose()
                    materials.add(o.material)
                }
                if(o.isLight)o.shadow?.dispose()
            })
            for(const material of materials)material.dispose()
            scene.clear()
            model=null
        }
        original.length=0
        variants.clear()
        if(JADE_FINISH)finishModel(asset.scene)
        original.push(...asset.scene.children.filter(o=>o.name.startsWith('Sword_')))
        if(armed&&!original.length)throw Error('缺少武器分件')
        asset.scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
        if(armed&&JADE_FINISH){
            const halo=bladeLight()
            original.push(halo)
            asset.scene.add(halo)
        }
        scene.add(asset.scene,new T.HemisphereLight(0xfff5ed,0xe4b99e,1.02))
        for(const [x,y,z,i] of [[-3,5,4,2.32],[2,4,-3,3.4],[3,1,2,1.15],[-3,3,-2,1.4]]){
            const key=new T.DirectionalLight(x===-3?0xffe0bc:0xfff0e1,i)
            key.position.set(x*68,116+y*68,z*68)
            key.target.position.y=116
            scene.add(key.target,key)
            if(z===4){
                key.castShadow=true
                Object.assign(key.shadow.camera,{left:-160,right:160,top:160,bottom:-160,near:40,far:800})
                key.shadow.camera.updateProjectionMatrix()
                key.shadow.mapSize.set(1024,1024)
                key.shadow.normalBias=.4
                key.shadow.bias=-.00028
                key.shadow.intensity=.65
            }
        }
        model=asset.scene
    }catch(e){console.warn('青玉白袍模型载入失败，使用原人物',e)}
}
export function drawFigure(renderer,g,angle,contact,look,tilt=JADE_FINISH?.128:0,hideRibbon=false){
    if(!model)return false
    const {toneMapping,toneMappingExposure}=renderer
    try{
        if(!scene.environment){
            const env=new T.PMREMGenerator(renderer)
            const room=new RoomEnvironment()
            scene.environment=env.fromScene(room).texture
            scene.environmentIntensity=.31
            env.dispose()
            room.dispose()
        }
        renderer.toneMapping=T.ACESFilmicToneMapping
        renderer.toneMappingExposure=JADE_FINISH?1.12:1.03
        const shift=JADE_POSE&&original.length&&tilt?-12/3.47:0
        camera.position.set(0,shift+700*Math.sin(tilt),700*Math.cos(tilt))
        camera.lookAt(0,shift,0)
        model.rotation.y=angle-.32
        equip(look.sets[0],look.qualities?.[0]??0)
        if(JADE_POSE)for(const child of model.children)if(child.name.startsWith('Ribbon_'))child.visible=!hideRibbon
        renderer.render(scene,camera)
        g.clearRect(0,0,444,444)
        contact(g,222,405+shift*444/278,124,19,.26)
        for(const [x,z] of [[-31,22],[28,-22]]){
            const foot=new T.Vector3(x,0,z).applyMatrix4(model.matrixWorld).project(camera)
            contact(g,222*(1+foot.x),222*(1-foot.y),36,9,.52)
        }
        g.drawImage(renderer.domElement,0,0,444,444)
        return true
    }catch(e){
        console.warn('独立预览失败，切回原人物',e)
        model=null
        return false
    }finally{
        renderer.toneMapping=toneMapping
        renderer.toneMappingExposure=toneMappingExposure
    }
}
