import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import bytes from '../../build/jade_volume/jade.glb'
const camera=new T.OrthographicCamera(-139,139,258,-20,1,1500)
camera.position.z=700
let model
const scene=new T.Scene()
export async function prepare(){
    try{
        const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'')
        const material=new T.MeshBasicMaterial({map:gltf.scene.getObjectByName('Face').material.map,side:T.DoubleSide})
        model=gltf.scene
        model.traverse(child=>{if(child.isMesh)child.material=material})
        scene.add(model)
    }catch(e){model=null;console.warn('使用原模型',e)}
}
export function drawJade(renderer,g,angle,time,contact){
    if(!model)return false
    model.rotation.y=angle-.32
    model.scale.y=1+.003*Math.sin(2*time)
    model.getObjectByName('Ponytail').rotation.z=.012*Math.sin(2*time)
    model.getObjectByName('Scarf').rotation.z=.016*Math.sin(2.1*time)
    model.getObjectByName('Streamer').rotation.z=.015*Math.sin(1.9*time)
    renderer.render(scene,camera)
    g.clearRect(0,0,444,444)
    contact(g,222,410,128,22,.26)
    for(const part of ['BootNear','BootFar']){
        const q=model.getObjectByName(part).getWorldPosition(new T.Vector3()).project(camera)
        contact(g,222*(1+q.x),part==='BootNear'?411:397,36,9,.56)
    }
    g.drawImage(renderer.domElement,0,0,444,444)
    return true
}
