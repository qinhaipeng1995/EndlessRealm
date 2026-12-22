import * as T from 'three'
import {prepare,drawFigure} from './fitting.mjs'
import neutral from '../../../build/dev16/JV01/r5/jade_lite.glb'

const $=q=>document.querySelector(q)
const canvas=$('canvas'),g=canvas.getContext('2d')
g.scale(960/444,960/444)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setSize(960,960,false)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const pitch=$('#pitch')
let pose=-1,angle=0,drag=null
const originalAngles=[0,0,90,180]
function blend(){
    const mix=$('#mix')
    mix.disabled=angle!==originalAngles[pose]||pitch.checked!==(pose===0)
    const amount=mix.disabled?0:+mix.value
    $('#overlay').style.opacity=amount/100
    $('#value').textContent=mix.disabled?'回到原角度可叠加':amount+'%'
}
$('#mix').oninput=blend
function show(){
    if(document.body.dataset.busy||pose<0)return
    angle=(angle%360+360)%360
    const hidden=pose>0&&$('#hide').checked
    const ok=drawFigure(renderer,g,.32+angle*Math.PI/180,()=>{},{sets:[0]},pitch.checked?.128:0,hidden)
    if(!ok)throw Error('模型加载失败')
    $('#caption').textContent='实时模型 · '+Math.round(angle)+'°'+(pitch.checked?' · 俯视 7.3°':' · 平视')
    if(hidden)$('#caption').textContent+=' · 已隐藏飘带'
    document.querySelectorAll('#angles button').forEach((b,i)=>b.setAttribute('aria-pressed',i*45===angle))
    document.body.dataset.ready=String(pose)
    blend()
}
async function select(index){
    if(document.body.dataset.busy)return
    document.body.dataset.busy='1'
    const sword=index===0
    if(pose<0||sword!==(pose===0))await prepare(sword?undefined:neutral,sword)
    pose=index
    $('#hide').disabled=sword
    angle=originalAngles[index]
    pitch.checked=sword
    const img=$('#art')
    img.src=sword?'sword.png':'standing.png'
    await img.decode()
    const span=278*3.47*(sword?.71:1)
    img.style.width=img.naturalWidth/span*100+'%'
    img.style.left=50-[478,427,934,1385][index]/span*100+'%'
    img.style.top=50-((sword?753:829)-115*3.47*(sword?.71:1))/span*100+'%'
    img.style.clipPath=['inset(10.2% 23% 54% 22.5%)','inset(0 65% 0 2%)',
        'inset(0 38% 0 35.2%)','inset(0 2% 0 65%)'][index]
    const overlay=$('#overlay')
    overlay.src=img.src
    overlay.style.cssText=img.style.cssText
    await overlay.decode()
    document.querySelectorAll('#poses button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
    delete document.body.dataset.busy
    show()
}
for(let i=0;i<8;i++){
    const b=document.createElement('button')
    b.textContent=i*45+'°'
    b.onclick=()=>{angle=45*i;show()}
    $('#angles').appendChild(b)
}
pitch.onchange=show
$('#hide').onchange=show
$('#hide').parentElement.hidden=!JADE_POSE
document.querySelectorAll('#poses button').forEach((b,i)=>b.onclick=()=>select(i))
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,angle]}
canvas.onpointermove=e=>{if(drag){angle=drag[1]+270*(e.clientX-drag[0])/canvas.clientWidth;show()}}
canvas.onlostpointercapture=()=>drag=null
select(0)
