import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const r=new T.WebGLRenderer({alpha:true,antialias:true}),s=new T.Scene(),c=new T.OrthographicCamera(-144,144,268,-20,1,1500)
document.querySelector('main').append(r.domElement)
r.setSize(960,960,false)
c.position.set(0,103,700)
c.lookAt(0,0,0)
s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture
s.environmentIntensity=.42
for(const [x,y,z,p] of [[-300,480,370,1.65],[100,250,-230,3.6],[240,100,250,.42]]){
const l=new T.DirectionalLight(0xffeddf,p);l.position.set(x,y,z);s.add(l)}
const data=Uint8Array.from(atob(window.jade),a=>a.charCodeAt(0))
const {scene:h}=await new GLTFLoader().parseAsync(data.buffer,'')
s.add(h)
const clay=new T.MeshStandardMaterial({color:0xffeddc,side:T.DoubleSide})
h.traverse(o=>{if(o.isMesh)o.material.side=T.DoubleSide})
let yaw=.28,drag,auto=false,t=0,live=true
const canvas=r.domElement
document.querySelector("input").oninput=e=>document.querySelector("img").style.opacity=e.target.value/100
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX;auto=false}
canvas.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.012;drag=e.clientX}}
canvas.onlostpointercapture=()=>drag=null
document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
if(i<4){auto=false;yaw=[.28,0,1.57,Math.PI][i]}
if(i===4)auto=!auto
if(i===5)s.overrideMaterial=s.overrideMaterial?null:clay
if(i===6)live=!live
if(i===7)h.getObjectByName('Crystal').visible=!h.getObjectByName('Crystal').visible
})
let prev=0
r.setAnimationLoop(ms=>{
let dt=Math.min(.05,(ms-prev)*.001);prev=ms
if(live)t+=dt
if(auto)yaw+=dt*.7
h.rotation.y=yaw
h.getObjectByName("Coat").rotation.y=.12
h.getObjectByName("Crystal").rotation.y=-.12
h.getObjectByName('Ponytail').rotation.z=.04*Math.sin(2*t)
h.getObjectByName('Scarf').rotation.z=.03*Math.sin(2*t+.5)
for(const o of h.children)if(o.name.startsWith('Eye')&&!o.name.includes('_'))o.scale.y=1-.95*Math.max(0,1-Math.abs(t%4-3)*10)
h.scale.y=1+.004*Math.sin(t*2)
r.render(s,c)
document.body.dataset.tris=r.info.render.triangles
})
