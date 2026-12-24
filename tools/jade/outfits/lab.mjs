import {suits,labels,resolve,allParts} from './slots.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const $=q=>document.querySelector(q)
const canvas=$('canvas')
const polish=!!$('#battle')
const refine=!!$('main[data-refine]')
const original=document.body.classList.contains('original')
const tiers=polish?['high','low','battle']:['high','low']
const caption={high:'高清',low:'轻量',battle:'战斗'}
let speed=1
const scene=new T.Scene()
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,15)
const surface=document.createElement('canvas')
const context=surface.getContext('webgl2',{antialias:true,alpha:true})
if(!context){
    $('#status').textContent='此设备无法启动 WebGL 2。保留左侧审定稿。'
    document.querySelectorAll('button,input').forEach(el=>el.disabled=true)
    throw Error('WebGL 2 unavailable')
}
const renderer=new T.WebGLRenderer({canvas:surface,context,alpha:true,antialias:true})
const output=canvas.getContext('2d')
// Filter thin wire and hair highlights before compositing at phone widths.
function present(){
    const w=Math.min(780,Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio)))
    if(canvas.width!==w){
        canvas.width=w
        canvas.height=Math.round(w*930/780)
    }
    output.imageSmoothingQuality='high'
    output.globalCompositeOperation='copy'
    output.drawImage(surface,0,0,canvas.width,canvas.height)
    if(refine){
        // The ground stays fixed in model space while the feet leave it.
        output.save()
        output.globalCompositeOperation='destination-over'
        const radians=angle*Math.PI/180
        const units=canvas.height/(camera.top*2)
        const x=canvas.width/2+units*((.101-cameraTarget)*Math.cos(radians)+.165*Math.sin(radians))
        const y=canvas.height/2+.95*units
        const k=(frame-55)%9
        const flight=frame>=55&&k>5?Math.sin((k-5)*Math.PI/4):0
        output.translate(x,y)
        output.scale(units*(.44+.04*flight),units*.037)
        const shadow=output.createRadialGradient(0,0,0,0,0,1)
        shadow.addColorStop(0,'rgba(57,29,16,'+(.29-.11*flight)+')')
        shadow.addColorStop(1,'rgba(57,29,16,0)')
        output.fillStyle=shadow
        output.fillRect(-1,-1,2,2)
        output.restore()
    }
}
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

const loaded=new Map()
let cameraTarget=0
let current,version='',requested='',angle=0,frame=13,reference=0,white=false,playing=false,start=0,running=false,raf
const state=labels.map(()=>0)
function pressed(button,on){button.setAttribute('aria-pressed',String(on))}
function button(parent,label,click){
    const btn=document.createElement('button')
    btn.textContent=label
    btn.onclick=click
    $(parent).append(btn)
    return btn
}

function outfit(){
    if(original)return
    const visible=resolve(state)
    if(current)current.forEach(({parts},i)=>{
        for(const name of allParts(i))parts[name].visible=visible[i].includes(name)
    })
    for(const b of document.querySelectorAll('[data-slot]'))pressed(b,state[b.dataset.slot]===+b.dataset.suit)
    for(const [i,b] of [...$('#suits').children].entries())pressed(b,state.every(k=>k===i))
    pressed($('#bare'),state.every(k=>k===-1))
    $('#tag').textContent='B0'+(reference+1)+' · '+suits[reference]+' R1'
    $('#plate img').src=(refine?'../JV01/':'../')+'b1/look_'+reference+'.png'
}
function draw(){
    if(!current)return
    if(original){
        const id=frame===13?5:frame===25?7:angle===90?2:angle===180?3:1
        const src=(refine?'../JV01/':'../')+'a2/pose_000'+id+'.png'
        if($('#plate img').getAttribute('src')!==src)$('#plate img').src=src
        $('#tag').textContent='青玉白袍 · A0'+(id===5?2:id===7?3:1)+' R2'
    }
    const radians=angle*Math.PI/180
    const height=original&&frame===1&&!playing?2.15:2.42
    const x=.0114+(height===2.42?.0856:0)*Math.cos(radians)
    cameraTarget=x
    camera.top=height/2
    camera.bottom=-camera.top
    camera.right=camera.top*780/930
    camera.left=-camera.right
    camera.position.set(x-5*Math.sin(radians),0,5*Math.cos(radians))
    camera.lookAt(x,0,0)
    camera.updateProjectionMatrix()

    for(const {action,mixer} of current){
        action.paused=false
        mixer.setTime((frame-1)/24)
    }
    scene.overrideMaterial=white?clay:null
    renderer.render(scene,camera)
    present()
    $('#frameText').textContent='第 '+(refine&&!playing?Math.round(frame*2)/2:Math.round(frame))+' 帧'
    $('#frame').value=frame
    $('#readout').textContent=caption[version]+' · '+Math.round(angle)+'°'
    for(const b of $('#poses').children)pressed(b,Number(b.dataset.frame)===frame)
    for(const [i,b] of [...$('#angles').children].entries())pressed(b,i*45===angle)
    for(const k of tiers)pressed($('#'+k),k===version)
    pressed($('#clay'),white)
    pressed($('#compare'),!$('#plate').hidden)
    Object.assign(canvas.dataset,{version,frame:Math.round(frame),angle,parts:state.join(','),time:frame,
        triangles:renderer.info.render.triangles,clip:current[0].clip.duration})
}
function stop(){
    playing=false
    cancelAnimationFrame(raf)
    $('#play').textContent='播放'
}
function tick(now){
    if(!playing)return
    const duration=running?18:48
    const elapsed=(now-start)*.024*speed
    frame=(running?55:1)+(Math.max(refine&&running?-6:0,elapsed)%duration)
    draw()
    raf=requestAnimationFrame(tick)
}

async function parse(data,i){
    const raw=atob(data)
    const bytes=new Uint8Array(raw.length)
    for(let j=0;j<bytes.length;j++)bytes[j]=raw.charCodeAt(j)
    const asset=await new GLTFLoader().parseAsync(bytes.buffer,'')
    const alt=await Promise.all(asset.scene.userData.alternatives.map(i=>asset.parser.getDependency('node',i)))
    asset.scene.add(...alt)
    const parts={}
    const finished=new Set()
    asset.scene.traverse(o=>{
        // Three sanitizes Hand.L to HandL, colliding with the hand mesh.
        const node=asset.parser.json.nodes[asset.parser.associations.get(o)?.nodes]
        if(node?.mesh!==undefined)parts[node.name]=o
        if(!o.isMesh)return
        o.frustumCulled=false
        const m=o.material
        if(finished.has(m))return
        if(polish&&m.name==='Filigree'){
            m.roughness=.25
            m.metalness=.42
        }
        if(m.name.startsWith('Outfit_')){
            finished.add(m)
            m.metalness*=.56
            m.normalScale.setScalar(.50)
            if(polish)m.onBeforeCompile=shader=>{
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
            if(polish){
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
                if(refine)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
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

    if(!original)for(const name of allParts(i))if(!parts[name])throw Error(name)
    if(original)for(const o of alt)o.visible=false
    const clip=asset.animations[0]
    // One skeleton drives all skinned parts. The other clips only animate cloth morphs.
    if(polish&&i)clip.tracks=clip.tracks.filter(t=>t.name.includes('morphTargetInfluences'))
    const mixer=new T.AnimationMixer(asset.scene)
    const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
    action.clampWhenFinished=true
    action.play()
    return {model:asset.scene,mixer,clip,parts,action}

}
async function load(tier){
    requested=tier
    $('#status').textContent='正在加载'+caption[tier]+'模型…'
    try{
        if(!loaded.has(tier)){
            const pending=new Promise((resolve,reject)=>{
                const script=document.createElement('script')
                script.src=(original?'original/':'')+tier+'.js'
                script.onerror=()=>{script.remove();reject(Error(tier))}
                script.onload=()=>{
                    const data=window[tier]
                    delete window[tier]
                    script.remove()
                    if(!Array.isArray(data)||data.length!==(original?1:3))return reject(Error(tier))
                    resolve(Promise.all(data.map(parse)).then(assets=>{
                        if(polish){
                            const skeleton=assets[0].parts.HairFace.skeleton
                            for(const item of assets.slice(1)){
                                item.model.traverse(o=>{
                                    if(!o.isSkinnedMesh)return
                                    if(o.skeleton.bones.some((bone,j)=>bone.name!==skeleton.bones[j].name))throw Error('骨骼不匹配')
                                    o.bind(skeleton,o.bindMatrix)
                                })
                            }
                        }
                        return assets
                    }))
                }
                document.head.append(script)
            })
            loaded.set(tier,pending)
        }
        const next=await loaded.get(tier)
        if(tier!==requested)return
        if(current)for(const o of current)scene.remove(o.model)
        current=next
        version=tier
        for(const o of current)scene.add(o.model)
        outfit()
        draw()
        $('#status').textContent='拖动模型转身 · 持剑请选第 13 帧 · 试穿仅本页有效'
    }catch(e){
        console.error(e)
        loaded.delete(tier)
        if(tier!==requested)return
        if(tier!=='low'){
            await load('low')
            if(requested==='low'&&version==='low')$('#status').textContent=caption[tier]+'文件不可用，已切换到轻量模型。'
            return
        }
        $('#status').textContent='加载失败，请检查本地文件与 WebGL 支持。可切换画质重试。'
    }
}
for(const k of tiers)$('#'+k).onclick=()=>load(k)
$('#clay').onclick=()=>{white=!white;draw()}
$('#compare').onclick=()=>{
    $('#plate').hidden=!$('#plate').hidden
    $('#pair').classList.toggle('solo',$('#plate').hidden)
    draw()
}
for(let i=0;i<8;i++)button('#angles',i*45+'°',()=>{angle=i*45;draw()})

function preset(i){
    if(!refine){
        stop()
        angle=0
        frame=13
        white=false
    }
    reference=i
    state.fill(i)
    outfit()
    draw()
}
suits.forEach((label,i)=>button('#suits','0'+(i+1)+' '+label,()=>preset(i)))
labels.forEach((label,slot)=>{
    const title=document.createElement('span')
    title.textContent=label
    $('#parts').append(title)
    ;['卸下',...suits].forEach((name,index)=>{
        const b=button('#parts',name,()=>{
            state[slot]=index-1
            outfit()
            draw()
        })
        Object.assign(b.dataset,{slot,suit:index-1})
        b.setAttribute('aria-label',label+' '+name)
    })
})
for(const btn of $('#poses').children)btn.onclick=()=>{
    stop()
    frame=Number(btn.dataset.frame)
    draw()
    if(frame===55){
        if(refine)frame=49
        $('#play').click()
    }
}
$('#frame').oninput=e=>{stop();frame=+e.target.value;draw()}
$('#play').onclick=()=>{
    if(playing)return stop()
    if(!refine&&frame>49&&frame<55)frame=55
    running=frame>=(refine?49:55)
    playing=true
    $('#play').textContent='暂停'
    start=performance.now()-(frame-(running?55:1))/(.024*speed)
    raf=requestAnimationFrame(tick)
}

$('#mix').onclick=()=>{
    state.splice(0,8,0,2,1,0,2,0,1,2)
    outfit()
    draw()
}
$('#bare').onclick=()=>{state.fill(-1);outfit();draw()}
$('#reset').onclick=()=>preset(reference)
outfit()
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,angle]}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onpointermove=e=>{
    if(!drag)return
    angle=((drag[1]+(e.clientX-drag[0])*270/canvas.clientWidth)%360+360)%360
    draw()
}
if(polish){
    if(refine)$('#launch').onclick=()=>{stop();frame=49;draw();$('#play').click()}
    for(const [id,f] of [['phase',55],['push',60],['flight',62]]){
        $('#'+id).onclick=()=>{stop();frame=f;draw()}
    }
    $('#slow').onclick=()=>{
        speed=speed===1?.5:1
        pressed($('#slow'),speed===.5)
        if(playing)start=performance.now()-(frame-(running?55:1))/(.024*speed)
    }
    angle=90
    frame=refine?49:55
}
new ResizeObserver(()=>{if(current)draw()}).observe(canvas)
load('high')
