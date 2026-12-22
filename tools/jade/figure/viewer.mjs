import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const $=id=>document.getElementById(id)
const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
const sc=new T.Scene()
const cam=new T.OrthographicCamera(-443.5,443.5,845.5,-41.5,1,2400)
cam.position.set(0,0,1500)
r.setSize(960,960,false)
r.toneMapping=T.ACESFilmicToneMapping
r.toneMappingExposure=.96
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
const env=new T.PMREMGenerator(r)
sc.environment=env.fromScene(new RoomEnvironment()).texture
sc.environmentIntensity=.29
const canvas=r.domElement
$('frame').appendChild(canvas)
sc.add(new T.HemisphereLight(0xfff5ed,0xe4b99e,1.02))
for(const [x,y,z,i] of [[-3,5,4,2.32],[2,4,-3,3.4],[3,1,2,1.15]]){
    const key=new T.DirectionalLight(0xfff0e1,i)
    key.position.set(x*68,116+y*68,z*68)
    key.target.position.y=116
    sc.add(key.target)
    if(x===-3){
        key.castShadow=true
        Object.assign(key.shadow.camera,{left:-180,right:180,top:180,bottom:-180,near:50,far:920})
        key.shadow.camera.updateProjectionMatrix()
        key.shadow.mapSize.set(1536,1536)
        key.shadow.normalBias=.43
        key.shadow.bias=-.00028
        key.shadow.intensity=.65
    }
    sc.add(key)
}
const bytes=Uint8Array.from(atob(window.asset),c=>c.charCodeAt(0))
window.asset=null
const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'')
const full=gltf.scene
const ribbons=['Upper','Lower'].map(name=>full.getObjectByName(name))
const compact=(await new GLTFLoader().parseAsync(Uint8Array.from(atob(window.lite),c=>c.charCodeAt(0)).buffer,'')).scene
window.lite=null
for(const model of [full,compact]){
model.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
model.scale.setScalar(3.47)
sc.add(model)
}
const clay=new T.MeshStandardMaterial({color:0xb9ada5,roughness:.7,side:T.DoubleSide})
const names=['正面','右前斜','朝右','右后斜','背面','左后斜','朝左','左前斜']
let angle=0,drag=null,mode=0
const reference=$('ref')
const frame=$('frame')
function show(){
    const model=$('lite').checked?compact:full
    if(!mode||model===compact)$('ribbons').checked=false
    for(const obj of ribbons)obj.visible=!$('ribbons').checked
    compact.visible=model===compact
    full.visible=model===full
    const i=Math.round(angle/45)%8
    const exact=Math.abs(angle/45-Math.round(angle/45))<.0001
    const armed=document.querySelector('main').dataset.pose==='armed'
    const source=armed?i===0:[0,2,4].includes(i)
    $('angle').textContent=(exact?names[i]:'自由转动')+'　'+Math.round(angle)+'°'
    document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j&&exact)))
    $('type').textContent=['Blender 渲染','实时模型','实时白模'][mode]
    document.querySelectorAll('#modes button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===mode)))
    canvas.hidden=mode===0
    $('photo').hidden=mode!==0
    if(!mode)$('photo').src='view_'+i+'.png'
    if(mode){
        if(model===compact)$('type').textContent+=' · 轻量'
        model.rotation.y=angle*Math.PI/180
        sc.overrideMaterial=mode===2?clay:null
        r.render(sc,cam)
        document.body.dataset.tris=r.info.render.triangles
    }
    $('mix').disabled=!exact||!source
    reference.style.opacity=$('mix').disabled?0:Number($('mix').value)/100
    if(armed){
        const span=887*.71
        reference.alt='青玉白袍持剑原稿'
        reference.style.width=941/span*100+'%'
        reference.style.left=50-478/span*100+'%'
        reference.style.top=50-(753-402*.71)/span*100+'%'
        reference.style.clipPath='inset(10.2% 23% 54% 22.5%)'
        $('status').textContent=$('mix').disabled?'回到正面可叠加持剑原稿':'持剑原稿叠加　'+$('mix').value+'%'
        return
    }
    if(source){
        const x=[427,0,934,0,1385][i]
        const left=[50,0,625,0,1170][i]
        const right=[624,0,1094,0,1730][i]
        reference.style.left=(443.5-x)/887*100+'%'
        reference.style.top=(443.5-427)/887*100+'%'
        reference.style.clipPath='inset(0 '+(1774-right)/17.74+'% 0 '+left/17.74+'%)'
    }
    $('status').textContent=$('mix').disabled?'正面、右侧和背面可叠加原三视图':'原三视图叠加　'+$('mix').value+'%'
}
for(let i=0;i<8;i++){
    const b=document.createElement('button')
    b.textContent=i*45+'°'
    b.onclick=()=>{angle=i*45;show()}
    document.querySelector('nav').append(b)
}
document.querySelectorAll('#modes button').forEach((b,i)=>b.onclick=()=>{
    mode=i
    if(!i)angle=Math.round(angle/45)*45%360
    show()
})
$('mix').oninput=show
$('lite').onchange=()=>{if(!mode)mode=1;show()}
$('ribbons').onchange=()=>{
    if(!mode)mode=1
    $('lite').checked=false
    show()
}
frame.onpointerdown=e=>{
    drag={x:e.clientX,a:angle}
    frame.setPointerCapture(e.pointerId)
}
frame.onpointermove=e=>{
    if(!drag||Math.abs(e.clientX-drag.x)<2)return
    if(!mode)mode=1
    angle=((drag.a+(e.clientX-drag.x)*270/frame.clientWidth)%360+360)%360
    show()
}
frame.onlostpointercapture=()=>drag=null
document.onkeydown=e=>{
    if(e.target===$('mix'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        angle=(Math.round(angle/45)*45+(e.key==='ArrowLeft'?-45:45)+360)%360
        show()
    }
}
show()
document.body.dataset.loaded='yes'
