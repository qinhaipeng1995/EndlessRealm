import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {surface} from '../sword/surface.mjs';
import {field} from './field.mjs';
import {orbit} from './orbit.mjs';
const $=id=>document.getElementById(id);
/*MODEL*/
const canvas=$('hero');
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=T.NeutralToneMapping;
renderer.toneMappingExposure=1.04;
renderer.setSize(800,1120,false);
const scene=new T.Scene();
const camera=new T.OrthographicCamera(-1.26,1.26,1.764,-1.764,.1,18);
scene.add(new T.HemisphereLight(R5?0xfff6eb:0xfff7e7,R5?0xc5d8c2:0xf3dec3,R5?1.09:1.26));
if(R5){
    const dusk=new T.DirectionalLight(0xffd591,1.23);
    dusk.position.set(-.3,2,-4);
    scene.add(dusk);
}
for(const [x,y,z,c,p] of [[-3,4,4,0xffeed6,1.86],[3,1,2,0xe2f2ff,.98],[1,3,-2,0xffe6b0,3.37],[-2,2,-1,0xffca88,1.6]]){
    const light=new T.DirectionalLight(c,p);
    light.position.set(x,y,z);
    scene.add(light);
}
const ground=field(scene,renderer);
const solid=new T.MeshStandardMaterial({color:0xe5ded2,roughness:.72});
let model,fx,tick=17,yaw=48,play=false,last=0,speed=1,white=false,flying=true;
const origin=new T.Vector3(.101,0,.165);
function draw(){
    if(!model)return;
    const theta=yaw*Math.PI/180;
    const elevation=12*Math.PI/180;
    const right=new T.Vector3(Math.cos(theta),0,Math.sin(theta));
    const center=origin.clone().addScaledVector(right,.11*Math.sin(theta)/.86);
    camera.zoom=1.08-.14*Math.max(0,Math.abs(Math.sin(theta))-.76)/.24;
    camera.updateProjectionMatrix();
    center.y=-.07;
    camera.position.copy(center).add(new T.Vector3(-Math.sin(theta)*Math.cos(elevation),Math.sin(elevation),Math.cos(theta)*Math.cos(elevation)).multiplyScalar(6));
    camera.lookAt(center);
    camera.updateMatrixWorld(true);
    model.action.paused=false;
    model.mixer.setTime(tick/24);
    model.obj.updateMatrixWorld(true);
    renderer.setClearColor(0xede5da,white?1:0);
    renderer.toneMappingExposure=white?.71:R5?1.02:1.07;
    scene.overrideMaterial=white?solid:null;
    ground(tick,white,theta);
    fx(tick,flying&&!white,theta);
    renderer.render(scene,camera);
    $('frame').value=tick;
    $('label').textContent=(tick<9||tick>=35?'持剑跑':tick<16?'蓄力':tick<22?'出剑':'回防')+'  ·  '+tick.toFixed(1)+' 帧';
    canvas.dataset.frame=tick;
    canvas.dataset.yaw=yaw;
}
function loop(now){
    if(!play)return;
    if(last)tick=(tick+Math.min(90,now-last)*.024*speed)%54;
    last=now;
    draw();
    raf=requestAnimationFrame(loop);
}
let handle,raf;
function pause(){
    play=false;
    cancelAnimationFrame(raf);
    last=0;
    $('play').textContent='播放';
}
$('play').onclick=()=>{if(play)return pause();play=true;$('play').textContent='暂停';raf=requestAnimationFrame(loop)};
$('frame').oninput=e=>{pause();tick=+e.target.value;draw()};
$('speed').onchange=e=>speed=+e.target.value;
for(const el of document.querySelectorAll('[data-t]'))el.onclick=()=>{pause();tick=+el.dataset.t;draw()};
for(const el of document.querySelectorAll('[data-a]'))el.onclick=()=>{yaw=+el.dataset.a;draw()};
$('white').onclick=()=>{white=!white;$('white').setAttribute('aria-pressed',white);draw()};
$('fx').onclick=()=>{flying=!flying;$('fx').setAttribute('aria-pressed',flying);draw()};
canvas.onpointerdown=e=>{handle=[e.clientX,yaw];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(handle){yaw=handle[1]+(e.clientX-handle[0])*220/canvas.clientWidth;draw()}};
canvas.onlostpointercapture=()=>handle=null;
window.pose=(t,a=48)=>{pause();tick=t;yaw=a;draw()};
async function load(){
    const tier=new URLSearchParams(location.search).get('tier');
    const item=await parse('charge',['battle','low'].includes(tier)?tier:'high');
    model=item;
    model.obj.traverse(o=>{
        if(!o.isMesh)return;
        o.castShadow=true;
        const m=o.material;
        if(o.name==='HairFace'){
            const prior=m.onBeforeCompile;
            m.onBeforeCompile=(shader,render)=>{
                prior.call(m,shader,render);
                shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                    {
                        vec3 p=localBind;
                        float lockMask=max(smoothstep(.41,.52,p.y),smoothstep(.09,.23,-p.z));
                        vec3 n=normalize(normal);
                        float edge=pow(1.-clamp(abs(n.z),0.,1.),2.2);
                        float strand=p.y+.092*sin(9.*p.x+.6)+.084*p.z;
                        float fibres=detailWave(strand*255.+.62*sin(40.*strand))+.42*detailWave(strand*564.);
                        vec3 silk=outgoingLight*vec3(.8,.74,.82)/(1.+outgoingLight*vec3(2.45,3.3,3.7));
                        float band=pow(max(0.,dot(n,normalize(vec3(-.45,.54,.82)))),17.);
                        float line=pow(max(0.,1.-abs(n.y-.48)),10.);
                        float rim=smoothstep(.04,.73,n.y-n.x*.64);
                        silk*=.7+.33*rim+.065*fibres;
                        silk+=vec3(.16,.086,.072)*(.62*band+.49*line)*(.92+.16*fibres);
                        silk+=vec3(.46,.215,.126)*edge*rim;
                        silk+=vec3(.52,.26,.14)*pow(rim*edge,3.);
                        float plume=smoothstep(.075,.23,-p.z);
                        float ridges=detailWave(132.*strand+2.2*sin(p.x*19.));
                        silk*=1.+plume*(.085*ridges+.056*fibres);
                        silk=mix(silk,silk/(1.+silk*vec3(1.48,2.02,2.14)),plume);
                        outgoingLight=mix(outgoingLight,silk,lockMask);
                        ${R4?`
                            float dx4=abs(p.x-.101);
                            float cheek4=spotMask(vec2(dx4-.143,p.y-.265),vec2(.056,.03))*smoothstep(.315,.39,p.z);
                            float eye4=spotMask(vec2(dx4-.09,p.y-.316),vec2(.026,.034))*smoothstep(.33,.395,p.z);
                            float lip4=spotMask(vec2(dx4,p.y-.248),vec2(.045,.007))*smoothstep(.35,.412,p.z);
                            outgoingLight+=vec3(.095,-.018,-.016)*cheek4;
                            outgoingLight*=1.-vec3(.08,.11,.12)*eye4;
                            outgoingLight*=1.-vec3(.14,.35,.34)*lip4;
                            ${R5?`
                                float warm=smoothstep(.31,.59,diffuseColor.r)*smoothstep(.095,.24,diffuseColor.r-diffuseColor.b);
                                float skin5=warm*(1.-smoothstep(.37,.47,p.y))*smoothstep(.126,.20,p.y);
                                float bounce=clamp(.55-.55*n.y,0.,1.);
                                float back5=pow(1.-clamp(abs(n.z),0.,1.),2.);
                                vec3 ivory=outgoingLight*vec3(1.,.985,1.03);
                                ivory+=vec3(.093,.047,.028)*bounce+vec3(.38,.119,.045)*back5;
                                ivory+=vec3(.10,.026,.016)*cheek4;
                                outgoingLight=mix(outgoingLight,ivory,skin5);
                            `:''}
                        `:''}
                    }
                    #include <opaque_fragment>`);
            };
        }
        if(o.name==='SilkLocks'){
            m.customProgramCacheKey=()=>'r3-locks';
            m.onBeforeCompile=shader=>{
                if(R4){
                    shader.vertexShader='attribute vec3 _flow; varying vec3 comb;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncomb=_flow;');
                    shader.fragmentShader='varying vec3 comb;\n'+shader.fragmentShader;
                }
                shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                    {
                        vec3 n=normalize(normal);
                        float rim=pow(1.-clamp(abs(n.z),0.,1.),2.5);
                        float sun=smoothstep(.13,.8,n.y-.72*n.x);
                        vec3 c=outgoingLight*vec3(.9,.9,1.09);
                        c=c/(1.+c*vec3(1.92,2.02,2.14));
                        c+=vec3(.45,.19,.086)*rim*sun;
                        outgoingLight=c+vec3(.012,.006,.007);
                        ${R4?`
                            float a=atan(comb.y,comb.x);
                            float f=comb.z;
                            float edge=length(fwidth(comb.xy));
                            float drift=.058*sin(11.*f+.85*cos(3.*a))+.042*sin(5.*f);
                            float strands=.57*cos(31.*(a+drift))*(1.-smoothstep(.043,.117,edge))
                               +.32*cos(58.*(a+.79*drift))*(1.-smoothstep(.022,.063,edge))
                               +.21*cos(89.*(a+.61*drift))*(1.-smoothstep(.014,.038,edge));
                            float combShade=cos(8.*a+.38*sin(f*11.));
                            float sheen=pow(max(0.,dot(n,normalize(vec3(-.38,.50,.78)))),16.);
                            float streak=pow(max(0.,1.-abs(n.y-.51)),8.);
                            float glint=pow(max(0.,dot(n,normalize(vec3(.51,.24,.81)))),28.);
                            outgoingLight*=vec3(1.03,1.01,1.08)*(.98+.16*strands+.078*combShade);
                            outgoingLight+=vec3(.198,.104,.081)*(.77*sheen+.39*streak+.31*glint)*(.96+.24*strands);
                            outgoingLight+=vec3(.62,.35,.15)*rim*sun;
                        `:''}
                    }
                    #include <opaque_fragment>`);
            };
        }
        if(['Robe','LowerRibbon','UpperRibbon'].includes(o.name)){
            const prior=m.onBeforeCompile;
            const fabric=o.name==='Robe';
            m.customProgramCacheKey=()=>fabric?'r3-coat':'r3-scarf';
            m.onBeforeCompile=(shader,render)=>{
                prior.call(m,shader,render);
                shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                    {
                        vec3 n=normalize(normal);
                        float rim=pow(1.-abs(n.z),2.3);
                        float soft=dot(n,normalize(vec3(-.47,.60,.62)));
                        float shine=pow(max(0.,soft),12.);
                        float edge=smoothstep(-.08,.62,n.y-.53*n.x);
                        vec3 c=outgoingLight;
                        ${fabric?`
                            float white=smoothstep(.48,.82,diffuseColor.r)*smoothstep(.29,.6,diffuseColor.g);
                            float gold=smoothstep(.16,.53,diffuseColor.r-diffuseColor.b)*(1.-white);
                            vec3 pearl=c*vec3(.72,.89,1.11)+vec3(.038,.067,.085);
                            c=mix(c,pearl,white);
                            c*=.65+.24*soft+.16*edge;
                            c+=gold*vec3(1.1,.63,.21)*(.63*shine+.38*rim);
                        `:`
                            c=c*vec3(.72,.97,.92)*(.72+.35*soft);
                            c+=vec3(.045,.16,.15)*(.35+shine*1.5);
                            ${R5?`
                                float stripe=pow(1.-abs(n.y-.32)*.71,7.);
                                c*=vec3(.84,1.03,.99)*(.90+.12*soft);
                                c+=vec3(.084,.169,.157)*stripe+vec3(.012,.023,.028);
                                c+=vec3(.21,.39,.37)*rim*edge;
                            `:''}
                        `}
                        outgoingLight=c+vec3(.68,.56,.34)*rim*edge+vec3(.18,.16,.13)*shine;
                    }
                    #include <opaque_fragment>`);
            };
        }
        if(R4&&['LotusGuard','SilkTassel','GiltHem'].includes(m.name)){
            m.customProgramCacheKey=()=> 'r4-metal';
            m.onBeforeCompile=shader=>{
                shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                    {
                        vec3 n=normalize(normal);
                        float light=pow(max(0.,dot(n,normalize(vec3(-.32,.52,.93)))),15.);
                        float jade=smoothstep(.1,.35,diffuseColor.g-diffuseColor.r);
                        outgoingLight=outgoingLight*.85+diffuseColor.rgb*.28;
                        outgoingLight+=mix(vec3(.92,.55,.18),vec3(.31,.96,.82),jade)*(.08+.76*light);
                    }
                    #include <opaque_fragment>`);
            };
        }
        if(['Azure','Crystal','Frost','Catchlight'].includes(m.name)){
            m.color.set(({Azure:0x4782a6,Crystal:0x85c3e4,Frost:0xb2eaff,Catchlight:0xf5ffff})[m.name]);
            m.metalness=.22;
            m.roughness=.25;
            m.emissive.set(m.name==='Catchlight'?0xb3deee:m.name==='Frost'?0x69b2d9:0x477b9e);
            m.emissiveIntensity=.79;
            if(R4){
                m.emissiveIntensity=m.name==='Azure'?.44:.86;
                m.metalness=.41;
                m.roughness=.2;
            }
        }
    });
    scene.add(item.obj);
    fx=orbit(scene,item.obj);
    draw();
    $('status').textContent='拖动人物转身，拖动进度条查帧';
    canvas.dataset.ready='yes';
}
load().catch(e=>{$('status').textContent='需 WebGL 2，请打开同目录的动作动图';console.error(e)});
