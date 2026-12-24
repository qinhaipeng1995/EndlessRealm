import {readFileSync as read,writeFileSync as write,copyFileSync as copy} from 'node:fs'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
const src='tools/jade/charge/',out='build/dev16/JV01-E02-R7/'
const text=p=>read(src+p,'utf8').replaceAll('\r','')
const original=text('../sword/stage.mjs')
const parser=original.slice(original.indexOf('const waiting='),original.indexOf('function dispose('))
    .replace("script.src=key+'/jade_'","script.src='jade_'").replace('ADVANCED?swordLight','false?swordLight')
const pigment=`
    vec3 p7=localBind;
    float x7=p7.x-.101,r7=abs(x7);
    float plane7=smoothstep(.314,.393,p7.z)*(1.-smoothstep(.39,.455,p7.y));
    float ink7=1.-smoothstep(.12,.36,diffuseColor.r);
    float skin7=plane7*(1.-ink7);
    vec2 eye7=vec2(r7-.093,p7.y-.319);
    float lens7=1.-smoothstep(.032,.050,length(eye7));
    float liner7=spotMask(vec2(r7-.091,p7.y-.371-.32*(r7-.091)),vec2(.063,.016));
    float cheek7=spotMask(vec2(r7-.146,p7.y-.267),vec2(.048,.027))*skin7;
    float grin7=spotMask(vec2(r7,p7.y-.242-5.6*r7*r7),vec2(.047,.0045));
    float lower7=spotMask(eye7-vec2(.0,-.025),vec2(.024,.014));
    outgoingLight=outgoingLight/(1.+max(outgoingLight-.48,vec3(0.))*.44*skin7);
    outgoingLight+=skin7*vec3(.084,.051,.039);
    outgoingLight=mix(outgoingLight,vec3(1.,.305,.172),.29*cheek7);
    outgoingLight*=1.-plane7*(.36*lens7+.46*liner7)*ink7;
    outgoingLight+=vec3(.41,.116,.009)*lower7*plane7*ink7;
    float star7=spotMask(vec2(x7-.093*sign(x7)+.011,p7.y-.333),vec2(.0085,.009));
    outgoingLight+=vec3(.31,.128,.038)*plane7*star7;
    outgoingLight=mix(outgoingLight,vec3(.17,.028,.011),.88*grin7*plane7);
    float silk7=smoothstep(.41,.505,p7.y);
    float beam7=pow(max(0.,dot(normal,normalize(vec3(-.38,.54,.82)))),12.);
    outgoingLight+=silk7*vec3(.14,.072,.044)*beam7;
`
const chestnut=`
    float angle7=atan(comb.y,comb.x);
    float arc7=comb.z+.043*sin(angle7*2.+comb.z*5.);
    float gleam7=pow(max(0.,1.-abs(fract(arc7*2.1+.14)-.5)),8.);
    float sun7=smoothstep(-.2,.75,normal.y-.61*normal.x);
    float strand7=.66+.34*cos(12.*angle7+.84*sin(10.*comb.z));
    outgoingLight*=vec3(1.07,1.01,.96)*(.84+.25*sun7);
    outgoingLight+=vec3(.29,.146,.096)*gleam7*sun7*strand7;
`
const studio=text('stage.mjs')
    .replace('function draw(){',`
let gaitView=false;
const markers=new T.Group();
scene.add(markers);
for(let i=0;i<21;i++){
    const step=new T.Mesh(new T.BoxGeometry(i%3===0?1.6:1.25,.003,.009),new T.MeshBasicMaterial({color:i%3===0?0x276f60:0x88ada2}));
    step.position.set(.1,-.952,0);
    markers.add(step);
}
const plane=new T.Mesh(new T.PlaneGeometry(14,14),new T.MeshStandardMaterial({color:0xc2d6ce,roughness:.9}));
plane.rotation.x=-Math.PI/2;
plane.position.y=-.956;
plane.receiveShadow=true;
markers.add(plane);
$('ruler').onclick=()=>{
    gaitView=!gaitView;
    $('ruler').setAttribute('aria-pressed',gaitView);
    if(gaitView){white=false;yaw=90;$('white').setAttribute('aria-pressed',false)}
    draw()
};
function draw(){`)
    .replace('    ground(tick,white,theta);',`    ground(tick,white,theta);
    markers.visible=gaitView&&!white;
    if(markers.visible){
        scene.background=new T.Color(0xe0e9e4);
        const spacing=.2025;
        for(let k=0;k<21;k++)markers.children[k].position.z=(k-10)*spacing-(tick*.0675)%(3*spacing);
    }`)
    .replace('    fx(tick,flying&&!white,theta);',`    fx(tick,flying&&!white,theta);
    if(flying&&!white){
        const sk=model.obj.getObjectByName('HairFace').skeleton;
        const screens=['Head','HandL','BootL','BootR'].map((k,i)=>{
            const bone=sk.bones.findIndex(b=>b.name.replace('.','')===k);
            const p=i===0?new T.Vector3(.101,.336,.404).applyMatrix4(sk.boneInverses[bone]).applyMatrix4(sk.bones[bone].matrixWorld):sk.bones[bone].getWorldPosition(new T.Vector3());
            return p.applyMatrix4(camera.matrixWorldInverse);
        });
        for(const group of scene.children.filter(g=>g.isGroup&&g!==model.obj&&g.children.length===6)){
            for(let j=0;j<6;j+=2){
                const item=group.children[j];
                const c=item.position.clone().applyMatrix4(camera.matrixWorldInverse);
                const d=new T.Vector3(1,0,0).applyQuaternion(item.quaternion).transformDirection(camera.matrixWorldInverse);
                const blocked=screens.some((p,i)=>{
                    const x=p.x-c.x,y=p.y-c.y;
                    const u=T.MathUtils.clamp((d.x*x+d.y*y)/Math.max(.001,d.x*d.x+d.y*d.y),-.135,.33);
                    return Math.hypot(x-u*d.x,y-u*d.y)<[.23,.177,.225,.225][i];
                });
                item.visible=group.children[j+1].visible=!blocked;
            }
        }
    }`)
    .replace('float dx4=abs',pigment+'\nfloat dx4=abs')
    .replace('float a=atan(comb',chestnut+'\nfloat a=atan(comb')
    .replace('const elevation=12','const elevation=(yaw===90?2:12)')
    .replace("let model,fx,tick=17","let model,fx,tick=13")
    .replace("yaw=48,play","yaw=48,play")
    .replace("canvas.dataset.ready='yes';","canvas.dataset.ready='yes';window.heroModel=model;window.heroCamera=camera;")
write(out+'stage.mjs',studio)
const html=text('index.html').replace('JV01-E02　','JV01-E02 R7　').replace('实时模型','R7 实时模型')
    .replace('<button id="white">','<button id="ruler" aria-pressed="false">侧跑标尺</button><button id="white">')
    .replace('value="17" id="frame"','value="13" id="frame"')
    .replace('<button data-a="180">','<button data-a="140">背侧</button><button data-a="180">')
    .replace('本地独立审稿','<a href="review.html">手机试玩</a>　·　<a href="charge.webp">循环动图</a>　·　<a href="../../../docs/art/jv01_e/charge_r7/index.html">对照册</a>　·　独立审稿')
write(out+'index.html',html)
copy('docs/art/jv01_e/e02_r2.png',out+'target.png')
copy('client/three-license.txt',out+'three-license.txt')
await build({stdin:{contents:studio.replace('/*MODEL*/',parser),resolveDir:process.cwd()+'/'+src},outfile:out+'study.js',bundle:true,minify:true,define:{FINISH:'true',R4:'true',R5:'true'}})
let atlas=text('atlas.mjs').replace(/const target=.*/,"const target='JV01-E02-R7';")
    .replace("const fine=target.endsWith('FINE');","const fine=true;")
    .replaceAll('../JV01-E02-R5/','./')
    .replace("read(src+'/stage.mjs')","read(work+'/stage.mjs')")
    .replace("read(src+'/index.html')","read(work+'/index.html')")
    .replace(/if\(key==='HairFace'\)detail=[\s\S]+?else if\(key==='Robe'\)/,"if(key==='HairFace'||key==='SilkLocks')detail='';else if(key==='Robe')")
    .replace("const turn=n<7?1.02:n===7?-.24:n===15?.48:n===22?.36:n>=36&&n<48?.42:0;","const turn=n<7?1.02:0;")
    .replace('const bounds=[],poses=[];','const bounds=[],poses=[],marks=[];')
    .replace('const {poses,variants,bounds,proof,patches}', 'const {poses,variants,bounds,proof,patches,marks}')
    .replace("if(fine)writeFileSync(work", "writeFileSync(work+'/marks.json',JSON.stringify(marks));if(fine)writeFileSync(work")
    .replace("return {variants,bounds,poses,patches,", "return {variants,bounds,poses,patches,marks,")
    .replace('        model.obj.updateMatrixWorld(true);\n        const yaw=',text('r7/pose.inc')+'\n        const yaw=')
    .replace('        poses.push(',text('r7/trace.inc')+'\n        poses.push(')
    .replace("if(msg.type()==='error')errors.push", "if(msg.type()==='error')console.log(msg.text().slice(-400)),errors.push")
write(out+'atlas.mjs',atlas)
if(process.argv.includes('--bake'))await import(pathToFileURL(out+'atlas.mjs').href)
