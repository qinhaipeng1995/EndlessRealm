import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const $=q=>document.querySelector(q)
const canvas=$('canvas')
const scene=new T.Scene()
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,15)
const context=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
if(!context){
    $('#status').textContent='此设备无法启动 WebGL 2。保留左侧审定稿。'
    document.querySelectorAll('button,input').forEach(el=>el.disabled=true)
    throw Error('WebGL 2 unavailable')
}
const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(780,930,false)
renderer.toneMapping=T.NeutralToneMapping
renderer.toneMappingExposure=1.05
scene.add(new T.HemisphereLight(0xfff6ee,0xead7cc,1.22))
for(const [x,y,z,color,power] of [[-3,4,4,0xfff2eb,1.94],[3,1,2,0xebf2ff,.9],[1,3,-2,0xffeee0,2.85],[-2,2,-1,0xffdcad,1.20]]){
    const light=new T.DirectionalLight(color,power)
    light.position.set(x,y,z)
    scene.add(light)
}
const clay=new T.MeshStandardMaterial({color:0xe1d7ce,roughness:.78})
const slots=[
    ['武器',['Sword'],[]],
    ['发冠',['Crown'],['PlainTie']],
    ['外袍',['Robe','UpperRibbon','LowerRibbon'],['UnderTunic','Hem','Sash','SleeveL','SleeveR','Collar','Waist']],
    ['裤装',['Trousers'],['InnerLegL','InnerLegR','AnkleL','AnkleR']],
    ['靴子',['Boots'],['Gaiters']],
    ['护腕',['Bracers'],['WristWrap']]
]
const views=[[1,0],[1,90],[1,180],[1,315],[13,0],[13,45],[25,90],[25,0],[25,135]]
const loaded=new Map()
let current,version='',requested='',angle=0,frame=1,reference=0,white=false,playing=false,start=0,running=false
const state=slots.map(()=>true)
function pressed(button,on){button.setAttribute('aria-pressed',String(on))}
function button(parent,label,click){
    const btn=document.createElement('button')
    btn.textContent=label
    btn.onclick=click
    $(parent).append(btn)
    return btn
}
function outfit(){
    slots.forEach(([,on,off],i)=>{
        $('#parts').children[i].firstChild.checked=state[i]
        if(current){
            for(const name of on)current.parts[name].visible=state[i]
            for(const name of off)current.parts[name].visible=!state[i]
        }
    })
    if(current){
        current.parts.Trousers.visible=state[2]&&state[3]
        for(const name of ['HipL','HipR','BindingL','BindingR'])current.parts[name].visible=!state[2]&&state[3]
    }
}
function draw(){
    if(!current)return
    const radians=angle*Math.PI/180
    const height=frame===1&&!playing?2.15:2.42
    const x=height>2.15&&angle===0?.097:.0114
    camera.top=height/2
    camera.bottom=-camera.top
    camera.right=camera.top*780/930
    camera.left=-camera.right
    camera.position.set(x-5*Math.sin(radians),0,5*Math.cos(radians))
    camera.lookAt(x,0,0)
    camera.updateProjectionMatrix()
    current.action.paused=false
    current.mixer.setTime((frame-1)/24)
    scene.overrideMaterial=white?clay:null
    renderer.render(scene,camera)
    $('#frameText').textContent='第 '+Math.round(frame)+' 帧'
    $('#frame').value=frame
    $('#readout').textContent=(version==='low'?'轻量':'高清')+' · '+Math.round(angle)+'°'
    $('#tag').textContent='A0'+(reference<4?1:reference<6?2:3)+' · '+views[reference][1]+'°'
    const src='../a2/'+(white?'clay':'pose')+'_000'+(reference+1)+'.png'
    if($('#plate img').getAttribute('src')!==src)$('#plate img').src=src
    for(const b of $('#poses').children)pressed(b,Number(b.dataset.frame)===frame)
    for(const [i,b] of [...$('#angles').children].entries())pressed(b,i*45===angle)
    for(const [i,b] of [...$('#views').children].entries())pressed(b,reference===i)
    for(const k of ['high','low'])pressed($('#'+k),k===version)
    pressed($('#clay'),white)
    pressed($('#compare'),!$('#plate').hidden)
    Object.assign(canvas.dataset,{version,frame:Math.round(frame),angle,parts:state.map(Number).join(''),
        triangles:renderer.info.render.triangles,clip:current.clip.duration})
}
function stop(){
    playing=false
    $('#play').textContent='播放'
}
function setView(i){
    stop()
    reference=i
    ;[frame,angle]=views[i]
    draw()
}
function tick(now){
    if(!playing)return
    const duration=running?18:48
    frame=(running?55:1)+((now-start)*.024%duration)
    draw()
    requestAnimationFrame(tick)
}
async function load(tier){
    requested=tier
    $('#status').textContent='正在加载'+(tier==='low'?'轻量':'高清')+'模型…'
    try{
        if(!loaded.has(tier)){
            const pending=(async()=>{
                const bytes=await new Promise((resolve,reject)=>{
                    const script=document.createElement('script')
                    script.src='jade_'+tier+'.js'
                    script.onerror=reject
                    script.onload=()=>{
                        const b=Uint8Array.from(atob(window[tier]),c=>c.charCodeAt(0))
                        delete window[tier]
                        script.remove()
                        resolve(b)
                    }
                    document.head.append(script)
                })
                const asset=await new GLTFLoader().parseAsync(bytes.buffer,'')
                const alt=await Promise.all(asset.scene.userData.alternatives.map(i=>asset.parser.getDependency('node',i)))
                asset.scene.add(...alt)
                const parts={}
                const finished=new Set()
                asset.scene.traverse(o=>{
                    parts[o.name]=o
                    if(!o.isMesh)return
                    o.frustumCulled=false
                    const m=o.material
                    if(m.name!=='BakedMaterial'||finished.has(m))return
                    finished.add(m)
                    m.metalness*=.56
                    m.normalScale.setScalar(.50)
                    m.onBeforeCompile=shader=>{
                        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                            float rim = pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.0,1.0),3.0);
                            float locks = smoothstep(0.41,0.57,vHeight);
                            outgoingLight *= mix(vec3(1.0),vec3(0.76,0.86,1.14),locks);
                            outgoingLight += vec3(0.20,0.153,0.115)*rim*(0.17+locks);
                            #include <opaque_fragment>`)
                        shader.vertexShader='varying float vHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
                            '#include <begin_vertex>\n vHeight = position.y;')
                        shader.fragmentShader='varying float vHeight;\n'+shader.fragmentShader
                    }
                })
                for(const [,on,off] of slots)for(const name of [...on,...off])if(!parts[name])throw Error(name)
                const clip=asset.animations[0]
                const mixer=new T.AnimationMixer(asset.scene)
                const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
                action.clampWhenFinished=true
                action.play()
                return {model:asset.scene,mixer,clip,parts,action}
            })()
            loaded.set(tier,pending)
        }
        const next=await loaded.get(tier)
        if(tier!==requested)return
        if(current)scene.remove(current.model)
        current=next
        version=tier
        scene.add(next.model)
        outfit()
        draw()
        $('#status').textContent='已加载 40 根骨骼 · 24 帧/秒动作采样。跑步为原地循环。'
    }catch(e){
        console.error(e)
        loaded.delete(tier)
        if(tier!==requested)return
        if(tier==='high'){
            await load('low')
            if(version==='low')$('#status').textContent='高清文件不可用，已切换到轻量模型。'
            return
        }
        $('#status').textContent='加载失败，请检查本地文件与 WebGL 支持。可切换画质重试。'
    }
}
for(const k of ['high','low'])$('#'+k).onclick=()=>load(k)
$('#clay').onclick=()=>{white=!white;draw()}
$('#compare').onclick=()=>{
    $('#plate').hidden=!$('#plate').hidden
    $('#pair').classList.toggle('solo',$('#plate').hidden)
    draw()
}
for(let i=0;i<8;i++)button('#angles',i*45+'°',()=>{angle=i*45;draw()})
views.forEach((v,i)=>button('#views','0'+(i+1),()=>setView(i)))
slots.forEach(([label],index)=>{
    const el=document.createElement('label')
    el.innerHTML='<input type="checkbox" checked>'+label
    el.firstChild.onchange=e=>{state[index]=e.target.checked;outfit();draw()}
    $('#parts').append(el)
})
for(const btn of $('#poses').children)btn.onclick=()=>{
    const f=Number(btn.dataset.frame)
    if(f===55){stop();frame=55;draw();$('#play').click()}
    else setView(views.findIndex(v=>v[0]===f))
}
$('#frame').oninput=e=>{stop();frame=+e.target.value;draw()}
$('#play').onclick=()=>{
    if(playing)return stop()
    running=frame>=50
    playing=true
    $('#play').textContent='暂停'
    start=performance.now()-(frame-(running?55:1))/.024
    requestAnimationFrame(tick)
}
$('#reset').onclick=()=>{white=false;state.fill(true);outfit();setView(0)}
for(const k of ['wear','bare'])$('#'+k).onclick=()=>{state.fill(k==='wear');outfit();draw()}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,angle]}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onpointermove=e=>{
    if(!drag)return
    angle=((drag[1]+(e.clientX-drag[0])*270/canvas.clientWidth)%360+360)%360
    draw()
}
load('high')
