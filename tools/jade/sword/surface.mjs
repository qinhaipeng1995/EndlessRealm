import * as T from 'three'

// Work in the undeformed vertex frame. Detail follows the skin and never swims as the camera turns.
const common=`
    float detailWave(float phase){
        float w = fwidth(phase);
        return cos(phase)*(1.0-smoothstep(1.0,3.1,w));
    }
    float spotMask(vec2 p,vec2 r){
        vec2 uv=p/r;
        return exp(-dot(uv,uv));
    }
`
const hair=`
    vec3 p = localBind;
    float u = p.x-.101;
    float ax = abs(u);
    float facing = smoothstep(.31,.38,p.z);
    float mask = smoothstep(.38,.49,p.y)+smoothstep(.26,.35,ax)*smoothstep(.23,.42,p.y);
    mask=clamp(mask,0.,1.)*(1.-smoothstep(.3,.62,diffuseColor.r));
    vec3 n = normalize(normal);
    float fres = pow(1.-clamp(dot(n,normalize(vViewPosition)),0.,1.),2.5);
    // A curved field over the swept fringe and a second flow following the tail.
    float tail=smoothstep(.17,.39,-u+.30*(.3-p.z));
    float wave=p.y+.095*sin(8.7*u-.82)+.13*p.z;
    float ribbon=.83*p.y-.31*p.z+.143*cos(8.4*u+.34)+.022*sin(12.*p.y-5.*p.x);
    float field=mix(ribbon,wave,tail);
    float thread=detailWave(field*672.+2.2*sin(field*47.))*.54+
                 detailWave(field*941.+.7*sin(39.*p.x))*.26+
                 detailWave(field*358.+1.8*sin(field*40.))*.20;
    float band=pow(max(0.,1.-abs(n.y-.51)),6.);
    float key=clamp(dot(n,normalize(vec3(-.43,.87,.41))),0.,1.);
    vec3 chestnut=outgoingLight*vec3(.86,.77,.83);
    chestnut*=1.+(.050+.07*key)*thread;
    chestnut+=vec3(.086,.037,.020)*band*(.20+key)*(.81+.19*thread);
    chestnut+=vec3(.225,.088,.026)*fres*(.4+key);
    outgoingLight=mix(outgoingLight,chestnut,mask);
    // Warm cheeks, a deeper upper lash line, amber iris and a small lower catchlight.
    vec2 pupil=vec2(ax-.093,p.y-.321);
    float dark=1.-smoothstep(.12,.31,diffuseColor.r);
    float warmSkin=smoothstep(.26,.54,diffuseColor.r)*smoothstep(.085,.25,diffuseColor.r-diffuseColor.b);
    float jaw=facing*warmSkin*smoothstep(.145,.2,p.y)*(1.-smoothstep(.375,.435,p.y));
    vec3 ivory=outgoingLight*vec3(1.012,1.047,1.023)+vec3(.031,.012,.008);
    float rouge=spotMask(vec2(ax-.146,p.y-.263),vec2(.052,.029));
    ivory+=vec3(.058,-.038,-.019)*rouge;
    float nose=spotMask(vec2(ax,p.y-.288),vec2(.015,.010));
    ivory+=vec3(.14,.075,.042)*nose;
    float lips=spotMask(vec2(ax,p.y-.251),vec2(.054,.009));
    ivory*=1.-vec3(.09,.15,.12)*lips;
    outgoingLight=mix(outgoingLight,ivory,jaw);
    float irisArea=facing*dark*(1.-smoothstep(.031,.047,length(pupil)));
    float amber=spotMask(pupil-vec2(.000,-.026),vec2(.031,.018));
    outgoingLight=mix(outgoingLight,outgoingLight*vec3(.80,.63,.55)+vec3(.25,.085,.012)*amber,irisArea);
`
const cloth=`
    vec3 p=localBind;
    vec3 n=normalize(normal);
    float threadA=detailWave((p.x*.73+p.y*.54+p.z*.84)*733.);
    float threadB=detailWave((p.x*.65-p.y*.85+p.z*.19)*819.);
    float weave=.5*(threadA+threadB);
    float rimLight=pow(1.-clamp(dot(n,normalize(vViewPosition)),0.,1.),2.3);
    float silk=pow(max(0.,dot(n,normalize(vec3(-.34,.72,.82)))),8.);
    float edgeGold=smoothstep(.20,.47,diffuseColor.r-diffuseColor.b)*smoothstep(.28,.70,diffuseColor.r);
    float green=smoothstep(.03,.22,diffuseColor.g-diffuseColor.r);
    float pearl=smoothstep(.41,.71,diffuseColor.r)*(1.-edgeGold);
    vec3 brocade=outgoingLight;
    brocade*=1.+.075*weave*(.65+.35*silk);
    brocade+=vec3(.01,.035,.062)*pearl*(.65+silk);
    brocade*=mix(vec3(1.),vec3(.86,1.03,1.08),green);
    brocade+=vec3(.034,.125,.113)*green*(rimLight+.78*silk);
    float shine=pow(max(0.,dot(n,normalize(vec3(-.28,.58,1.)))),32.);
    float shine2=pow(max(0.,dot(n,normalize(vec3(.49,-.15,.9)))),19.);
    vec3 gilt=outgoingLight*vec3(1.09,.935,.76);
    gilt+=vec3(.85,.52,.21)*(.10+shine+.43*shine2+.23*rimLight);
    outgoingLight=mix(brocade,gilt,edgeGold);
`

export function surface(scene){
    const seen=new Map()
    scene.traverse(o=>{
        if(!o.isMesh)return
        const face=o.name==='HairFace'
        if(!face&&!/^(Robe|Crown|Sleeve[LR]|Bracers|Boots|SashTabs|UpperRibbon|LowerRibbon|UnderTunic|Shoulder|Collar|Hem|Sash)$/.test(o.name))return
        const source=o.material
        const key=source.uuid+(face?'face':'cloth')
        if(!seen.has(key)){
            const m=source.clone()
            const prior=source.onBeforeCompile
            const tag=face?'face':source.name.startsWith('Outfit_')?'outfit':source.name==='BakedMaterial'?'base':'plain'
            m.customProgramCacheKey=()=> 'jade-finish-'+tag
            m.onBeforeCompile=(shader,renderer)=>{
                if(face||tag==='outfit')prior.call(m,shader,renderer)
                shader.vertexShader='varying vec3 localBind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
                    '#include <begin_vertex>\nlocalBind=position;')
                shader.fragmentShader='varying vec3 localBind;\n'+common+shader.fragmentShader.replace('#include <opaque_fragment>',
                    '{\n'+(face?hair:cloth)+'\n}\n#include <opaque_fragment>')
            }
            seen.set(key,m)
        }
        o.material=seen.get(key)
    })
}
export function impact(group,samples){
    const burst=new T.Group()
    group.add(burst)
    const fill=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,
        side:T.DoubleSide,opacity,toneMapped:false})
    const ring=new T.Mesh(new T.RingGeometry(.95,1,48),fill(0xf39126))
    const flash=new T.Mesh(new T.CircleGeometry(.065,24),fill(0xfffbca))
    burst.add(ring,flash)
    const rays=[]
    for(let i=0;i<12;i++){
        const o=new T.Mesh(new T.OctahedronGeometry(1),fill(i%2===0?0xffb637:0xfff8b8))
        const a=i*Math.PI/6+.26
        o.rotation.z=a
        rays.push({o,c:Math.cos(a),s:Math.sin(a)})
        burst.add(o)
    }
    const events=[33,57,104,119.5,135,181]
    return (t,enabled,camera)=>{
        const hit=events.find(n=>t>=n&&t<n+4)
        burst.visible=enabled&&hit!==undefined
        if(!burst.visible)return false
        const u=(t-hit)/4, fade=1-u, phase=1-fade*fade
        const {base,p}=samples[hit*2]
        burst.position.lerpVectors(base,p,hit===135||hit===181?.985:.84)
        burst.quaternion.copy(camera.quaternion)
        ring.scale.setScalar(.045+.17*phase)
        ring.material.opacity=.84*fade*fade
        flash.scale.setScalar(fade*fade)
        flash.material.opacity=fade
        rays.forEach(({o,c,s},i)=>{
            const dist=.044+phase*(.133+.046*Math.cos(i*2.47))
            o.position.set(c*dist,s*dist,.007)
            o.scale.set((i%3?.049:.107)*fade,.014*fade,.008)
            o.material.opacity=fade
        })
        return true
    }
}
