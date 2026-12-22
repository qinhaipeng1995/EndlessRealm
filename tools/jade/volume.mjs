import {jadeMaterial,elevatedView} from './light.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const r=new T.WebGLRenderer({alpha:true,antialias:true}),s=new T.Scene(),c=new T.OrthographicCamera(-144,144,268,-20,1,1500)
document.querySelector('main').append(r.domElement)
r.setSize(960,960,false)
c.position.set(0,0,700)
c.lookAt(0,0,0)
elevatedView(c)
s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture
s.environmentIntensity=.42
for(const [x,y,z,p] of [[-300,480,370,1.65],[100,250,-230,3.6],[240,100,250,.42]]){
const l=new T.DirectionalLight(0xffeddf,p);l.position.set(x,y,z);s.add(l)}
const data=Uint8Array.from(atob(window.jade),a=>a.charCodeAt(0))
const {scene:h,animations}=await new GLTFLoader().parseAsync(data.buffer,'')
s.add(h)
const mixer=new T.AnimationMixer(h)
for(const clip of animations)mixer.clipAction(clip).play()
const eyelid=h.getObjectByName('Lids')
document.body.dataset.rig=[h.getObjectByName('Face').skeleton.bones.length,animations[0].duration].join('/')
const clay=new T.MeshStandardMaterial({color:0xa9a5a2,roughness:.84,side:T.DoubleSide})
h.traverse(o=>{if(o.isMesh)o.material=jadeMaterial(o)})
let yaw=0,drag,auto=false,t=0,live=false
const canvas=r.domElement
document.querySelector("input").oninput=e=>document.querySelector("img").style.opacity=e.target.value/100
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX;auto=false}
canvas.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.012;drag=e.clientX}}
canvas.onlostpointercapture=()=>drag=null
document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
if(i<4){auto=false;yaw=[0,-.28,1.57,Math.PI][i]}
if(i===4)auto=!auto
if(i===5)s.overrideMaterial=s.overrideMaterial?null:clay
if(i===6){live=!live;if(!live)t=0}
if(i===8){live=false;t=t===2.23?0:2.23}
if(i===9||i===10){auto=false;yaw=i===9?-Math.PI/2:Math.PI/4}
if(i===11){
    const level=b.textContent==='平视检查'
    c.updateProjectionMatrix()
    if(!level)elevatedView(c)
    b.textContent=level?'恢复俯角':'平视检查'
}
if(i===7)for(const key of ['Blade','Grip','Hilt']){const o=h.getObjectByName(key);o.visible=!o.visible}
})
let prev=0
r.setAnimationLoop(ms=>{
let dt=Math.min(.05,(ms-prev)*.001);prev=ms
if(live)t+=dt
if(auto)yaw+=dt*.7
h.rotation.y=yaw

mixer.setTime(t)
document.body.dataset.blink=eyelid.morphTargetInfluences[0].toFixed(3)
document.body.dataset.motion=h.getObjectByName('Tip').quaternion.x.toFixed(5)
r.render(s,c)
document.body.dataset.tris=r.info.render.triangles
})
