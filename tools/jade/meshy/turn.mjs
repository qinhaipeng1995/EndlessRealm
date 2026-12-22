import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import bytes from '../../../build/dev16/JV01/m2/jade.glb'

const $=s=>document.querySelector(s)
const canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(660,900,false)
const s=new T.Scene()
const camera=new T.OrthographicCamera(-.763,.763,1.04,-1.04,.01,20)
s.add(new T.HemisphereLight(0xfff7eb,0xead6cb,2.0))
for(const [x,y,z,power] of [[-3,4,4,1.6],[3,1,2,.9],[1,3,-2,2.1]]){
    const light=new T.DirectionalLight(0xfff4e7,power)
    light.position.set(x,y,z)
    s.add(light)
}
let angle=0,drag
new GLTFLoader().parse(bytes.buffer,'',asset=>{
    const model=asset.scene
    s.add(model)
    const ribbons=['Upper','Lower'].map(name=>model.getObjectByName(name))
    const center=new T.Box3().setFromObject(model.getObjectByName('output_unwrapped')).getCenter(new T.Vector3())
    function draw(a){
        angle=(a%360+360)%360
        const rad=angle*Math.PI/180
        camera.position.set(-5*Math.sin(rad),0,5*Math.cos(rad)).add(center)
        camera.lookAt(center)
        for(const r of ribbons)r.visible=$('input').checked
        renderer.render(s,camera)
        const idx=Math.round(angle/45)%8
        const path='../m1/silk_000'+(idx+1)+'.png'
        if($('#old').getAttribute('src')!==path)$('#old').src=path
        document.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',i===idx))
        $('output').textContent=Math.round(angle)%360+'°'
    }
    for(let i=0;i<8;i++){
        const button=document.createElement('button')
        button.textContent=(45*i)+'°'
        button.onclick=()=>draw(i*45)
        $('nav').append(button)
    }
    $('input').onchange=()=>draw(angle)
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,angle]}
    canvas.onpointermove=e=>{if(drag)draw(drag[1]+240*(e.clientX-drag[0])/canvas.clientWidth)}
    canvas.onlostpointercapture=()=>drag=null
    draw(0)
},()=>{$('output').textContent='模型加载失败'})
