import * as T from 'three'
import {swordLight} from './light.mjs'
import {surface} from './surface.mjs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
const scene=new T.Scene()
const camera=new T.OrthographicCamera(-1.19,1.19,1.19,-1.19,.01,14)
const context=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
if(!context){
    $('status').textContent='需要 WebGL 2。可打开目录里的连续动作图。'
    throw Error('WebGL2')
}
const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.toneMapping=T.NeutralToneMapping
renderer.toneMappingExposure=1.05
scene.add(new T.HemisphereLight(0xfff6ee,0xead7cc,1.22))
for(const [x,y,z,color,power] of [[-3,4,4,0xfff2eb,1.94],[3,1,2,0xebf2ff,.9],[1,3,-2,0xffeee0,2.85],[-2,2,-1,0xffdcad,1.2]]){
    const light=new T.DirectionalLight(color,power)
    light.position.set(x,y,z)
    scene.add(light)
}
const clay=new T.MeshStandardMaterial({color:0xddd2c4,roughness:.81})
const shadow=document.createElement('canvas')
shadow.width=shadow.height=128
const ctx=shadow.getContext('2d')
const falloff=ctx.createRadialGradient(64,64,0,64,64,64)
falloff.addColorStop(0,'rgba(65,39,23,.30)')
falloff.addColorStop(1,'rgba(65,39,23,0)')
ctx.fillStyle=falloff
ctx.fillRect(0,0,128,128)
const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}))
halo.position.set(.101,-.95,.165)
halo.scale.set(1.08,.087,1)
scene.add(halo)
const suits={original:'青玉',wind:'晨风',star:'星砂',jade:'青岚'}
const tiers={high:'高清',low:'轻量',battle:'战斗'}
const moves=[
    ['完整演示',0,96,'四秒连续动作。先持剑起跑，移动中出剑，收步后定身挥斩，再受击回防。'],
    ['持剑起跑',0,6,'D01　从持剑站姿起跑，保持握点，重心随步幅下沉。'],
    ['持剑跑',6,24,'D01　观察左右脚交替支撑、剑尖起伏与飘带回弹。'],
    ['移动出剑',24,42,'D02　保持步态相位。肩先转，剑随后劈下，最后回到持剑跑姿。'],
    ['收步',42,48,'D02　前脚承重，后脚补位。收回剑尖，回到稳定站姿。'],
    ['定身斩',48,66,'D03　脚底保持稳定，观察转肩、手腕与剑尖的先后顺序。'],
    ['受击回防',66,78,'D03　上身短暂后仰，手腕随身体缓冲，保持握剑。'],
    ['持剑待机',78,96,'D03　检查呼吸和马尾细微起伏，保持双脚稳定。']
]
if(ADVANCED){
    moves[0]=['完整演示',0,216,'九秒连续动作。持剑跑与移动斩、横斩接上挑和突刺，最后御剑回手。']
    moves.push(['横斩',96,112,'D04　转肩蓄势，剑刃横向扫过，再转入低位。'],
        ['上挑',112,128,'D04　剑尖从低位挑起，视线朝前。'],
        ['突刺',128,144,'D04　先收肘再前送，短暂停住后回到防守。'],
        ['三连击',96,144,'D04　横斩、上挑、突刺连续衔接。可关闭剑光检查刃口。'],
        ['放剑',144,168,'D05　手指松开，剑离手后升起悬停。'],
        ['觉醒',168,192,'D05　剑阵展开，主剑前冲。仅供视觉审稿。'],
        ['收剑',192,216,'D05　剑柄先回到掌心，手指扣紧后还原站姿。'],
        ['御剑全段',144,216,'D05　放剑、唤出剑阵、收剑。白模可单独看主剑路径。'])
}
let light=true
let focus='full',feedback=true
const center=new T.Vector3()
let ruler
if(ADVANCED){
    // Fitted to the sole-bone travel over the first four frames of each footfall.
    ruler=new T.Group()
    const tick=new T.BoxGeometry(.016,.049,.008)
    const dark=new T.MeshBasicMaterial({color:0x337c76,toneMapped:false})
    const pale=new T.MeshBasicMaterial({color:0xbd9c74,toneMapped:false})
    for(let i=-12;i<=12;i++){
        const mark=new T.Mesh(tick,i%4?pale:dark)
        mark.position.set(.101,-.992,.325+.06413*2.25*i)
        mark.scale.y=i%4?.44:1
        ruler.add(mark)
    }
    scene.add(ruler)
    ruler.visible=false
}
let model,frame=0,angle=45,selected=0,speed=1,playing=false,white=false,last=0,raf
const waiting=new Map()
window.receiveModel=(id,src)=>waiting.get(id)?.(src)
async function parse(key,tier){
    const id=key+'_'+tier
    const raw=await new Promise((resolve,reject)=>{
        const script=document.createElement('script')
        waiting.set(id,resolve)
        script.src=key+'/jade_'+tier+'.js'
        script.onerror=()=>{waiting.delete(id);script.remove();reject(Error(id))}
        script.onload=()=>{waiting.delete(id);script.remove()}
        document.head.append(script)
    })
    const body=atob(raw)
    const bin=new Uint8Array(body.length)
    for(let j=0;j<body.length;j++)bin[j]=body.charCodeAt(j)
    const asset=await new GLTFLoader().parseAsync(bin.buffer,'')
    const finished=new Set()
    asset.scene.traverse(o=>{
        if(!o.isMesh)return
        o.frustumCulled=false
        const m=o.material
        if(finished.has(m))return
        if(m.name==='Filigree'){
            m.roughness=.25
            m.metalness=.42
        }
        if(m.name.startsWith('Outfit_')){
            finished.add(m)
            m.metalness*=.56
            m.normalScale.setScalar(.50)
            m.onBeforeCompile=shader=>{
                shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                    float thread=smoothstep(.28,.65,diffuseColor.r-diffuseColor.b)*smoothstep(.35,.72,diffuseColor.r);
                    float lustre=pow(max(0.,dot(normal,normalize(vec3(-.24,.44,1.)))),22.);
                    outgoingLight+=vec3(.38,.245,.095)*thread*(.24+lustre);
                    #include <opaque_fragment>`)
            }
        }
        if(m.name!=='BakedMaterial')return
        finished.add(m)
        m.metalness*=.56
        m.normalScale.setScalar(.50)
        m.onBeforeCompile=shader=>{
            shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                float rim = pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.0,1.0),3.0);
                float locks = smoothstep(0.41,0.57,vHeight);
                outgoingLight *= mix(vec3(1.0),vec3(0.76,0.86,1.14),locks);
                outgoingLight += vec3(0.22,0.163,0.135)*rim*(0.17+locks);
                outgoingLight += vec3(.032,.022,.017)*locks*smoothstep(.1,.9,normal.y);
                float skin = smoothstep(.02,.18,diffuseColor.r-diffuseColor.b)*smoothstep(.29,.67,diffuseColor.r);
                outgoingLight += vec3(.16,.086,.055)*skin;
                #include <opaque_fragment>`)
            shader.vertexShader='varying float vHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\n vHeight = position.y;')
            shader.fragmentShader='varying float vHeight;\n'+shader.fragmentShader
            {
                shader.vertexShader='varying vec3 vBind;\n'+shader.vertexShader.replace('vHeight = position.y;', 'vHeight = position.y; vBind = position;')
                shader.fragmentShader='varying vec3 vBind;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
                    float dx=abs(vBind.x-.101);
                    float front=smoothstep(.28,.38,vBind.z);
                    vec2 cheek=vec2((dx-.14)/.064,(vHeight-.262)/.04);
                    float flush=exp(-dot(cheek,cheek))*skin*front;
                    outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.09,.64,.67)+vec3(.04,.006,.008),.60*flush);
                    float iris=front*(1.-smoothstep(.026,.052,length(vec2(dx-.088,(vHeight-.321)*.87))))*(1.-skin);
                    outgoingLight+=iris*(vec3(.134,.049,.006)*smoothstep(.34,.38,.66-vHeight)+diffuseColor.rgb*.13);
                    float sheen=pow(max(dot(normal,normalize(vec3(-.24,.67,1.))),0.),10.);
                    outgoingLight+=vec3(.15,.095,.064)*locks*sheen;
                    #include <opaque_fragment>`)
                shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                    float face=front*skin*smoothstep(.14,.2,vHeight)*(1.-smoothstep(.41,.49,vHeight));
                    float fringe=smoothstep(.325,.425,vHeight+.15*dx);
                    float chin=1.-smoothstep(.185,.28,vHeight);
                    outgoingLight*=1.-face*(fringe*.32+chin*.21+smoothstep(.162,.26,dx)*.18);
                    vec2 spot=vec2((vBind.x-.101)-sign(vBind.x-.101)*.09+.013,vHeight-.338);
                    outgoingLight+=vec3(.82,.76,.68)*iris*(1.-smoothstep(.003,.008,length(spot)));
                    float edge=pow(1.-max(0.,normal.z),2.)*smoothstep(-.25,.68,normal.y-.48*normal.x);
                    outgoingLight+=locks*edge*vec3(.31,.21,.16);
                    float glint=pow(max(dot(normal,normalize(vec3(-.48,.66,.69))),0.),22.);
                    outgoingLight+=locks*vec3(.13,.093,.067)*glint;
                    #include <opaque_fragment>`)
            }
        }

    })
    if(FINISH)surface(asset.scene)
    const mixer=new T.AnimationMixer(asset.scene)
    const action=mixer.clipAction(asset.animations[0]).setLoop(T.LoopOnce,1)
    action.clampWhenFinished=true
    action.play()
    const fx=ADVANCED?swordLight(asset.scene,mixer,action):null
    return {key,tier,obj:asset.scene,mixer,action,fx}
}
function dispose(item){
    item.mixer.stopAllAction()
    item.mixer.uncacheRoot(item.obj)
    const resources=new Set()
    item.obj.traverse(o=>{
        if(!o.isMesh)return
        resources.add(o.material)
        resources.add(o.geometry)
        if(o.skeleton)resources.add(o.skeleton)
        for(const v of Object.values(o.material))if(v?.isTexture)resources.add(v)
    })
    for(const o of resources)o.dispose()
}
let wantSuit='original',wantTier='high',loading=false
async function load(key,tier){
    if(loading)return
    if(model?.key===key&&model?.tier===tier)return
    loading=true
    $('status').textContent='正在加载'+suits[key]+' · '+tiers[tier]
    for(const b of document.querySelectorAll('#tiers button,#suits button'))b.disabled=true
    let fallback=false
    try{
        let next
        try{next=await parse(key,tier)}
        catch(err){
            if(tier==='low')throw err
            fallback=true
            tier='low'
            next=await parse(key,tier)
        }
        if(model){scene.remove(model.obj);dispose(model)}
        scene.add(next.obj)
        model=next
        wantSuit=key
        wantTier=tier
        select('suits',Object.keys(suits).indexOf(key))
        select('tiers',Object.keys(tiers).indexOf(tier))
        $('status').textContent=(fallback?'文件不可用，已转轻量。':'')+'仅载入所选模型。换装保留视角与动作进度。'
        draw()
    }catch(error){
        $('status').textContent='模型加载失败，请切换精度重试。'
        console.error(error)
    }finally{
        loading=false
        for(const b of document.querySelectorAll('#tiers button,#suits button'))b.disabled=false
    }
}
function select(id,index){
    Array.from($(id).children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)))
}
function draw(){
    if(!model)return
    const theta=angle*Math.PI/180
    const flight=ADVANCED?Math.min(1,Math.max(0,(frame-144)/14),Math.max(0,(216-frame)/14)):0
    const widen=ADVANCED?Math.min(1,Math.max(0,(frame-96)/5),Math.max(0,(144-frame)/5)):0
    let x=.077+.115*widen+.12*flight,z=.335+.225*flight,y=0
    model.action.paused=false
    model.mixer.setTime(frame/24)
    camera.zoom=1-.31*flight-.115*widen
    if(FINISH){
        const face=model.obj.getObjectByName('HairFace')
        const weights=face.morphTargetInfluences
        if(focus!=='full'){
            model.obj.updateMatrixWorld(true)
            const sk=face.skeleton
            const idx=sk.bones.findIndex(b=>b.name===(focus==='portrait'?'Head':'Chest'))
            if(focus==='portrait')center.set(.101,.472,.206)
            else center.set(.101,-.155,.205)
            center.applyMatrix4(sk.boneInverses[idx]).applyMatrix4(sk.bones[idx].matrixWorld)
            x=center.x
            z=center.z
            y=center.y
            camera.zoom=focus==='portrait'?2.20:2.23
        }
        const mood=weights[2]>.4?'受击':weights[0]>.55?'专注':weights[1]>.68?'微笑':'准备'
        model.obj.getObjectByName('Sword').visible=focus==='full'
        $('detail').textContent=focus==='portrait'?'神态 · '+mood+'　近景已隐藏剑身':focus==='fabric'?
            '近看领口、袖口和袍摆金线':white?'白模 · 已隐藏剑光和命中反馈':feedback?'金色闪光标记剑刃接触时刻':'命中反馈已关 · 可对照空挥'
        Object.assign(canvas.dataset,{mood,focus,feedback})
    }
    camera.updateProjectionMatrix()
    camera.position.set(x-5*Math.sin(theta),y,z+5*Math.cos(theta))
    camera.lookAt(x,y,z)
    if(ruler?.visible)ruler.position.z=-.06413*((frame-6)%9)
    model.fx?.(frame,light&&!white&&focus==='full',feedback&&!white&&focus==='full',camera)
    scene.overrideMaterial=white?clay:null
    halo.visible=!white
    const phase=(frame-6)%9
    const rise=frame>=6&&frame<42&&phase>5?Math.sin((phase-5)*Math.PI/4):0
    halo.material.opacity=1-.4*rise
    renderer.render(scene,camera)
    $('time').value=frame
    $('frame').textContent=(Math.round(frame*2)/2)+' 帧'
    $('view').textContent=suits[model.key]+' · '+tiers[model.tier]+' · '+Math.round(angle)+'°'
    const idx=selected||moves.findIndex((m,i)=>i&&frame<m[2])
    $('phase').textContent=moves[idx<0?moves.length-1:idx][0]
    select('angles',angle/45)
    Object.assign(canvas.dataset,{suit:model.key,tier:model.tier,frame,angle,selected,playing,white})
}
function stop(){
    playing=false
    canvas.dataset.playing='false'
    cancelAnimationFrame(raf)
    $('play').textContent='播放'
}
function tick(now){
    if(!playing)return
    const [,a,z]=moves[selected]
    const next=frame+Math.max(0,now-last)*.024*speed
    if(([1,4,8,9,10,12,13,14].includes(selected))&&next>=z){
        frame=z
        stop()
        draw()
        return
    }
    frame=a+(next-a)%(z-a)
    last=now
    draw()
    raf=requestAnimationFrame(tick)
}
function start(){
    stop()
    if(frame>=moves[selected][2])frame=moves[selected][1]
    playing=true
    $('play').textContent='暂停'
    last=performance.now()
    raf=requestAnimationFrame(tick)
}
function segment(index){
    if(ruler?.visible){
        ruler.visible=false
        $('stride').setAttribute('aria-pressed','false')
    }
    selected=index
    const [,a,z,desc]=moves[index]
    $('time').min=a
    $('time').max=z
    frame=a
    $('note').textContent=desc
    select('moves',index)
    draw()
}
function button(id,label,run){
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=run
    $(id).appendChild(b)
}
for(let j=0;j<8;j++)button('angles',45*j+'°',()=>{angle=j*45;draw()})
for(const [key,name] of Object.entries(suits))button('suits',name,()=>load(key,wantTier))
for(const [key,name] of Object.entries(tiers))button('tiers',name,()=>load(wantSuit,key))
for(const [index,[name]] of moves.entries())button('moves',name,()=>{segment(index);start()})
$('time').oninput=e=>{stop();frame=+e.target.value;draw()}
$('play').onclick=()=>playing?stop():start()
$('slow').onclick=()=>{speed=speed===1?.5:1;$('slow').setAttribute('aria-pressed',String(speed===.5))}
$('clay').onclick=()=>{white=!white;$('clay').setAttribute('aria-pressed',String(white));draw()}
if(ADVANCED)$('fx').onclick=()=>{light=!light;$('fx').setAttribute('aria-pressed',String(light));draw()}
if(FINISH){
    const views=['full','portrait','fabric']
    for(const id of views)$(id).onclick=()=>{
        focus=id
        for(const key of views)$(key).setAttribute('aria-pressed',String(id===key))
        if(id!=='full'&&ruler.visible){
            ruler.visible=false
            $('stride').setAttribute('aria-pressed','false')
            $('note').textContent=moves[selected][3]
        }
        draw()
    }
    $('hit').onclick=()=>{feedback=!feedback;$('hit').setAttribute('aria-pressed',String(feedback));draw()}
}
if(ADVANCED)$('stride').onclick=()=>{
    if(ruler.visible){
        ruler.visible=false
        $('stride').setAttribute('aria-pressed','false')
        $('note').textContent=moves[selected][3]
        draw()
        return
    }
    if(FINISH)$('full').click()
    angle=90
    segment(2)
    ruler.visible=true
    $('stride').setAttribute('aria-pressed','true')
    $('note').textContent='深色刻度相隔一步。看前脚承重时是否和刻度同步后移。速度来自这段模型的脚底轨迹，实战仍需匹配移动距离。'
    draw()
    start()
}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,angle]}
canvas.onpointermove=e=>{
    if(!drag)return
    angle=((drag[1]+(e.clientX-drag[0])*270/canvas.clientWidth)%360+360)%360
    draw()
}
canvas.onlostpointercapture=()=>drag=null
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
segment(0)
load('original','high').then(()=>{if(model&&!matchMedia('(prefers-reduced-motion: reduce)').matches)start()})
