import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const {sin,cos,sqrt,hypot,abs,max,min,PI,floor,pow}=Math,tau=2*PI;
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
let seed=84481;function r(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const rand=(a,b)=>mix(a,b,r()), pick=a=>a[floor(r()*a.length)], color=s=>new T.Color(s), v=(...a)=>new T.Vector3(...a);
const tbl=Float32Array.from({length:65536},()=>r()*2-1);
function noise(x,z){
 const a=floor(x),b=floor(z),t=smooth(0,1,x-a),u=smooth(0,1,z-b),i=(a+b*251)&65535;
 return mix(mix(tbl[i],tbl[(i+1)&65535],t),mix(tbl[(i+251)&65535],tbl[(i+252)&65535],t),u)
}
const home=[5,5,10.5],routes=[
 [home,[-4,-3.5,8.1],[-10,-14,6.9],[-17.7,-23.2,8.2],[-29,-19.5,7.9],[-38.6,-12.5,7.2],[-47,-23.8,4.8]],
 [home,[15,.8,7.6],[19.4,-9.6,6.7],[15.9,-20.7,8.7],[26.6,-25.7,7.9],[37.1,-18.2,7.5],[47.2,-5.7,5]],
 [home,[-5.4,12,7.6],[-13.4,20.6,6.9],[-21.7,24.4,8.9],[-32,13.2,8.6],[-41,21.1,7.21],[-46.4,32,5.1]]
];
const cam=new T.OrthographicCamera(-55,55,34.375,-34.375,.1,320), scene=new T.Scene();
const angle=58*PI/180;
cam.position.set(0,140*sin(angle)+2,140*cos(angle));cam.lookAt(0,2,0);cam.updateMatrixWorld();
const web=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
web.setSize(2640,1650,false);
document.body.appendChild(web.domElement);web.shadowMap.enabled=true;web.shadowMap.type=T.PCFSoftShadowMap;
scene.background=color('#60b9c0');scene.fog=new T.FogExp2(0xaac7fc,.0011);
const hemi=new T.HemisphereLight(0xfff7ec,0x7685c2,1.39);scene.add(hemi);
const sun=new T.DirectionalLight(0xffebcc,2.46);sun.position.set(-48,85,38);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-68,right:68,top:60,bottom:-60,near:3,far:220});sun.shadow.mapSize.set(4096,4096);sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.05;sun.shadow.bias=-.00014;scene.add(sun);
const rim=new T.DirectionalLight(0x9dc9ff,.78);rim.position.set(28,35,-65);scene.add(rim);
const groundPal=['#a6ce57','#62a444','#77788b','#eaf8ff','#51434b','#dfab61','#554c8a'].map(color);
const pathPal=['#f7dfa3','#ebc489','#c7b8ae','#94d4df','#e69860','#f6d496','#9597ca'].map(color);
const edgePal=['#8a8863','#696b4e','#48495e','#62add6','#38303e','#a9613a','#383361'].map(color);
const islands=[[6,-7.8,5.3],[12,11,4.3],[19,8,3.5],[28,3,3.1],[30,8.7,2.1],[32,15.8,3.3],[38.7,18.6,2.45],[13,26.7,2.25],[9.8,30.3,1.8],[-21,2.2,2.75],[-19,7.2,1.5],[.2,-27.3,2.3],[3.9,-30,1.6],[-31.5,-34,1.9]];
const roads=[
 [[3.8,5.2],[1,4.7],[-3,4],[-6.6,.6],[-8,-2.7],[-7,-6],[-8.6,-9.35],[-13.2,-12],[-13.65,-15.5],[-17.6,-17.8],[-21.3,-18.1],[-24.6,-15.95],[-29,-14.5],[-33.3,-12.9],[-36.7,-9.3],[-40.2,-9],[-42.6,-11.8],[-43.2,-16.5]],
 [[7.6,5.2],[8.4,3.4],[11.1,2.65],[12,-1.27],[14.36,-3.7],[18,-4.8],[22.3,-6.85],[22.55,-10.58],[19.6,-14.23],[21.62,-17.62],[25.7,-20.12],[28,-20.7],[31.62,-19.35],[34,-15.3],[36.73,-13.65],[40.4,-14.6],[42,-14.1]],
 [[3.7,5.22],[1.92,6.56],[.05,9.3],[-1.9,12.8],[-6,15.93],[-9.73,19.6],[-11.79,23.6],[-16.1,24.7],[-19.32,28.63],[-21.5,29.48],[-26.57,28.1],[-28.84,21.95],[-32.8,18.74],[-36.66,20.59],[-39.24,24.12],[-42.2,26.28]]
];
const paths=roads.map(pts=>new T.CatmullRomCurve3(pts.map(([x,z])=>v(x,0,z))));
const S=7,N=116*S+1,M=86*S+1;
const roadDist=new Float32Array(N*M).fill(50);
for(const line of paths)for(const p of line.getSpacedPoints(990)){
 let a=(p.x+58)*S,b=(p.z+43)*S;
 for(let i=floor(a)-15;i<=a+15;i++)for(let j=floor(b)-15;j<=b+15;j++){
 let k=N*j+i;roadDist[k]=min(roadDist[k],sqrt((a-i)**2+(b-j)**2)/S);
 }
}
const parts=[];
for(let q=0;q<3;q++){
 const route=routes[q];
 for(let i=0;i<5;i++){let [x,z,w]=route[i],[u,t,b]=route[i+1],dx=u-x,dz=t-z;parts.push({x,z,w,dx,dz,q,len:1/(dx*dx+dz*dz),dw:b-w,i})}
}
function riverX(z){return 4.8+1.1*sin(z*.46)+max(0,z-6)*.68}
function sample(x,z){
 let d=-80,p=0,q=0,dist=100,isl=false;
 for(let seg of parts){
  const a=x-seg.x,b=z-seg.z,t=clamp((a*seg.dx+b*seg.dz)*seg.len),m=a-seg.dx*t,n=b-seg.dz*t;
  const h=sqrt(m*m+n*n),depth=seg.w+seg.dw*t-h-1.35*sin(PI*t);
  if(depth>d){d=depth;p=seg.i+t;q=seg.q;dist=h}
 }
 for(const [a,b,w] of islands){
  if(abs(a-x)>w+4||abs(b-z)>w+4)continue;
  let h=w-sqrt((x-a)**2+(z-b)**2);
  if(h>d){d=h;p=1;isl=true;dist=w-h}
 }
 const large=noise(.31*x,.31*z),fine=noise(1.5*x,1.5*z),rough=noise(3.3*x,3.3*z);
 d+=1.53*large+.72*noise(.92*x,.92*z)+.27*rough;
 const offset=roadDist[Math.round((z+43)*S)*N+Math.round((x+58)*S)];
 const local=smooth(.83,.37,offset+.111*fine);
 let y=1.62+.25*large+.11*fine+.045*rough+.24*noise(x*.16,z*.16);
 let relief=smooth(1,2.1,offset)*smooth(1.8,5.1,dist)*(.54+.64*noise(x*.41,z*.41)+1.25*noise(.18*x, .18*z));
 y+=max(0,relief)*(isl?1.6:1.15);
 if(p>1.4)y+=.58*smooth(1.4,2,p)+.72*smooth(2.2,3,p)-.65*smooth(3.7,4.5,p);
 y=mix(-1.3,y,smooth(-.85,.65,d))-.27*(1-smooth(.65,1.7,d));
 const stream=(z>-8&&z<21&&x>0&&x<20)?abs(x-riverX(z))+.12*noise(2*x,2*z):100;
 const water=smooth(1.57,.82,stream)*smooth(-8,-4,z);
 y=mix(y,-.34+fine*.03,water);
 if(abs(x-5)<11&&abs(z-5)<11)y=mix(y,1.68+.03*fine,smooth(5.9,3.4,hypot(x-5,z-5))*(1-water));
 return {y,p,q,d,stream,offset,local,n:.1*large+.06*fine+.04*rough+.06*noise(x*.65,z*.65),isl}
}
const heights=new Float32Array(N*M),shore=new Uint8Array(N*M*4);
const geo=new T.PlaneGeometry(116,86,N-1,M-1).rotateX(-PI/2);
const pos=geo.attributes.position,cols=new Float32Array(pos.count*3),c=new T.Color(),u=new T.Color();
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i),{y,p,d,stream,local,n,isl}=sample(x,z);
 heights[i]=y;pos.setY(i,y);
 const j=min(4,floor(p)),t=smooth(.23,.77,p-j+n*1.32);
 c.copy(groundPal[j]).lerp(groundPal[j+1],t);
 c.lerp(u.copy(pathPal[j]).lerp(pathPal[j+1],t),.95*local);
 c.lerp(u.copy(edgePal[j]).lerp(edgePal[j+1],t),max(.87*(1-smooth(.35,1.13,d+n)),.64*(1-smooth(1,1.53,stream))));
 if(p<2)c.lerp(u.set('#efda9d'),smooth(.25,-.3,d)*.86);
 c.multiplyScalar((1+n*1.45)*mix(.58,1,smooth(-.45,1.25,d)));c.toArray(cols,i*3);
 shore[4*i]=clamp(((z<14.8?min(d,stream-1.2):d)+5)/8)*255;shore[i*4+1]=clamp((y+.7)/2.5)*255*(d>-.6?1:smooth(16,13.85,z));shore[i*4+3]=255
}
function height(x,z){
 const a=clamp((x+58)*S,0,N-2),b=clamp((z+43)*S,0,M-2),k=floor(b)*N+floor(a),t=a%1;
 return mix(mix(heights[k],heights[k+1],t),mix(heights[k+N],heights[k+N+1],t),b%1)
}
geo.setAttribute('color',new T.BufferAttribute(cols,3));geo.computeVertexNormals();
const land=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));land.receiveShadow=land.castShadow=true;scene.add(land);

const tex=new T.DataTexture(shore,N,M);tex.needsUpdate=true;tex.magFilter=tex.minFilter=T.LinearFilter;
const ocean=new T.Mesh(new T.PlaneGeometry(140,110).rotateX(-PI/2),new T.ShaderMaterial({
 uniforms:{coast:{value:tex}},vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 p;uniform sampler2D coast;
 float hash(vec2 a){return fract(sin(dot(a,vec2(42.27,17.13)))*12562.24);}
 float noise(vec2 a){vec2 i=floor(a),u=fract(a);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
 void main(){
 vec2 uv=p/vec2(116.,86.)+.5;vec2 S=texture2D(coast,uv).rg;
 float wave=noise(p*vec2(2.3,8.))*.5+noise(p*vec2(1.,3.))*.5;
 float f=noise(p*.12);float edge=S.r*8.-5.+.3*wave;
 float dark=min(min(distance(p,vec2(-47.,-23.8)),distance(p,vec2(47.2,-5.7))),distance(p,vec2(-46.4,32.)));
 float shall=smoothstep(-5.,.5,edge);
 float t=clamp(.42+.009*p.x+.011*p.y+.21*(f-.5)+.09*wave,0.,1.);
 vec3 base=mix(vec3(.072,.178,.36),vec3(.065,.644,.74),t);
 vec3 aqua=mix(base,vec3(.27,.865,.81),.7*shall);
 vec3 col=mix(aqua,vec3(.085,.076,.214),1.-smoothstep(8.,20.,dark+f*2.));
 col+=vec3(.135,.057,.325)*exp(-pow((dark-4.)*.19,2.))*(.54+f);
 col+=.008*sin(p.y*10.+3.*f+noise(p*vec2(.31,3.1))*3.)+.038*(wave-.5);
 col+=vec3(.27,.22,.38)*smoothstep(.78,.98,wave)*smoothstep(-9.,0.,edge);
 float foam=(1.-smoothstep(.05,.17,abs(S.g-.23+.21*(wave-.5))))*.74;
 foam+=.48*(1.-smoothstep(.02,.14,abs(edge+.8+f*.27)))*smoothstep(.38,.7,wave);
 col=mix(col,vec3(.88,1.,1.),clamp(foam,0.,.96));
 gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
 }`
}));scene.add(ocean);
const G={
 round:new T.IcosahedronGeometry(1,1),stone:new T.DodecahedronGeometry(1,0), peb:new T.IcosahedronGeometry(1,0),
 globe:new T.SphereGeometry(1,12,9),box:new RoundedBoxGeometry(1,1,1,1,.09),
 brick:new T.BoxGeometry(),cyl:new T.CylinderGeometry(1,1,1,12),
 log:new T.CylinderGeometry(.85,1,1,7),cone:new T.ConeGeometry(1,1,9),
 pine:new T.CylinderGeometry(.1,1,1,9), shard:new T.CylinderGeometry(.63,1,1,6),
 crag:new T.CylinderGeometry(.42,1,1,8),inv:new T.CylinderGeometry(1,.3,1,8)
};
const temp=new T.Object3D(), batches=new Map();
const material=new T.MeshStandardMaterial({roughness:.94});
const lit=new T.MeshBasicMaterial({toneMapped:false});
const cache=new Map();
function put(type,x,y,z,sx,sy,sz,col,ax=0,ay=0,az=0,glow=false){
 const key=type+(glow?'*':'');if(!batches.has(key))batches.set(key,{type,glow,m:[],c:[]});
 temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(ax,ay,az,'YXZ');temp.updateMatrix();
 if(!cache.has(col))cache.set(col,color(col));const b=batches.get(key);b.m.push(temp.matrix.clone());b.c.push(cache.get(col))
}
function dot(x,y,z,s,col,glow=false){put('round',x,y,z,s,s,s,col,0,0,0,glow)}
function bar(a,b,w,col,type='log',glow=false){
 const p=v(...a),d=v(...b).sub(p),l=d.length();if(l<.001)return;
 temp.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());let e=new T.Euler().setFromQuaternion(temp.quaternion,'YXZ');
 put(type,...p.addScaledVector(d,l*.5).toArray(),w,l+.025,w,col,e.x,e.y,e.z,glow)
}
function line(pts,w,col,type='log',glow=false){
 for(let i=1;i<pts.length;i++)bar(pts[i-1],pts[i],w,col,type,glow);
}
function curve(pts,w,col,steps=15,type='log',glow=false){
 const f=new T.CatmullRomCurve3(pts.map(a=>v(...a)));line(f.getPoints(steps).map(p=>p.toArray()),w,col,type,glow)
}
function rock(x,y,z,s,co,h=1){
 put('stone',x,y,z,s,s*h,s*rand(.64,1.07),co,rand(-.27,.28),r()*tau,rand(-.22,.2))
}
function ring(x,y,z,w,s,co,glow=false){
 let pts=[];for(let i=0;i<=22;i++)pts.push([x+w*cos(tau*i/22),y,z+w*sin(tau*i/22)]);line(pts,s,co,'cyl',glow)
}
function flush(){
 for(let {type,glow,m,c} of batches.values()){
   const obj=new T.InstancedMesh(G[type],glow?lit:material,m.length);
   for(let i=0;i<m.length;i++){obj.setMatrixAt(i,m[i]);obj.setColorAt(i,c[i])}
   obj.castShadow=obj.receiveShadow=!glow;obj.frustumCulled=false;scene.add(obj);
 }batches.clear()
}
const lawn=['#679932','#89b137','#9abc40','#578d36','#487e3c'],leaf=['#278048','#35894c','#4a9d46','#68ab41','#297754','#5e9e41'];
function tree(x,z,s,family=0){
 const y=height(x,z)-.18;
 put('log',x,y+s*.58,z,.19*s,1.36*s,.19*s,'#724630');
 if(family>0){
 const snow=family===2;
 for(let k=0;k<3;k++){
  let b=s*(1-k*.21);
  put('pine',x,y+s*(1.08+k*.51),z,.81*b,s*1.38,.81*b,snow?'#2e6274':['#105747','#247251','#448843'][k],0,.24*k);
  if(snow)put('pine',x,y+s*(1.24+k*.51),z,.79*b,s*1.28,.79*b,k===0?'#b6e4eb':'#f1ffff',0,.24*k)
 }return}
 let green=pick(leaf);
 for(let i=0;i<5;i++){
 const a=i*2.4,d=i===4?0:s*.53,b=s*(i===4?.86:rand(.61,.83));
 put('round',x+cos(a)*d,y+s*(i===4?1.95:rand(1.21,1.6)),z+sin(a)*d,b,b*1.12,b,i===4?pick(['#8db637','#69b13e','#66ab48','#96c13c']):green,.08,a,.09)
 }
}
function meadow(){
 for(let j=0;j<6200;j++){
 const x=rand(-55,55),z=rand(-38,38),y=height(x,z);if(y<.4)continue;
 let {p,d,stream,offset,isl}=sample(x,z);if(d<.91||offset<1.31||stream<1.6)continue;
 if(!isl&&hypot(x-5,z-5)<6.6)continue;
 if(p<1.6&&y>1){
 let s=rand(.45,1.18);if((x+5.4)**2+(z-12)**2<9||(x+4)**2+(z+3.5)**2<9||(x-15)**2+(z-.8)**2<9)s*=.42;if(isl)s*=.79;if(hypot(x-5,z-5)<8)s*=.66;
 if(r()<.68)tree(x,z,s,p<1.2&&r()<.64?0:1);
 else rock(x,y,z,s*.52,pick(lawn),.85)
 }
 if(p>2.28&&p<3.46&&r()<.4)tree(x,z,rand(.36,1),2);
 if(p>1.48&&p<2.31&&r()<.27)rock(x,y,z,rand(.22,.64),pick(['#5e487b','#83689e','#8271a6','#a18cc2']));
 if(p>3.48&&r()<.36)rock(x,y,z,rand(.21,.68),p<4.55?pick(['#423847','#594357','#7b493d']):pick(['#d78c46','#cb7c38','#b76732']));
 }
 for(let j=0;j<4600;j++){
 let x=rand(-54,54),z=rand(-37,37),y=height(x,z);if(y<-.74||y>1.3)continue;
 let {p,d,stream}=sample(x,z);if(d< -1.33||stream<1.38)continue;
 let b=rand(.19,.94);rock(x,max(-.24,y-.12),z,b,p<1.5?pick(['#788268','#6a786e','#abb598']):p<2.45?'#696478':p<3.46?'#83c4de':p<4.4?'#473d53':'#a36142',rand(.62,1.2))
 }
}

function cottage(x,z,s,a){
 const h=height(x,z);
 const P=(X,Y,Z)=>[x+s*(X*cos(a)+Z*sin(a)),h+Y*s,z+s*(Z*cos(a)-X*sin(a))];
 function B(X,Y,Z,w,l,d,c,t=0){put('box',...P(X,Y,Z),w*s,l*s,d*s,c,0,a,t)}
 const wood='#75422a',red=pick(['#ca5a27','#e16b24','#d86423']);
 B(0,.72,0,2.24,1.86,1.78,'#ffe2a6');
 B(0,.25,0,2.4,.47,1.95,'#b59b77');B(0,1.54,0,2.4,.16,1.9,wood);
 for(let t of [-1,1]){
 B(t*1.06,.91,.875,.12,1.37,.14,wood);
 B(t*.62,2.06,0,1.71,.18,2.41,red,-t*.67);
 for(let j=0;j<4;j++)for(let k=0;k<7;k++)
 B(t*(.2+.31*j),2.55-.247*j,-1.05+.35*k,.51,.16,.347,pick([red,'#e77829','#f59038','#d86322']),-t*.67);
 B(t*.65,1.03,.93,.43,.54,.07,wood);B(t*.65,1.04,.982,.31,.42,.06,'#ffbc54');
 B(t*.65,1.04,1.03,.046,.45,.036,wood);
 B(t*.65,.71,1.03,.55,.14,.21,wood);
 for(let j=0;j<3;j++)dot(...P(t*.65+(j-1)*.15,.85,1.06),s*.104,j===1?'#e77864':'#79ac3d')
 }
 for(let j=0;j<6;j++)B(0,1.72+j*.152,0,2.12-j*.356,.16,1.8,'#f6d193');
 B(0,.68,.936,.56,1.22,.15,wood);B(0,.16,1.13,.73,.2,.48,'#d9c49b');B(0,2.77,0,.26,.22,2.48,'#e7752b');
 dot(...P(0,2.05,.935),s*.244,wood);dot(...P(0,2.05,.986),s*.196,'#ffca66');
 B(.73,2.52,-.45,.4,1.09,.43,'#aa7955');B(.73,3.065,-.45,.54,.14,.55,'#895638');
}
function haven(){
 for(let [x,z,s,a] of [[1.42,1.9,1.27,.16],[7.7,1.32,1.24,-.25],[10,4.85,.98,-.32],[.08,6.65,.92,.34],[2.5,9,.76,.24]])cottage(x,z,s,a);
 const x=riverX(5.2),z=5.2;
 for(let j=-8;j<=8;j++){
 let h=1.72+.44*cos(j*PI/16);
 put('box',x+.29*j,h,z,.315,.36,1.55,'#fff1ca');
 for(let b of [-1,1])put('box',x+.29*j,h+.24,z+b*.78,.29,j%4===0?.74:.4,.19,'#e6d3ad')
 }
 for(let i=0;i<560;i++){
 let a=r()*tau,d=rand(3.7,7.9),x=5+cos(a)*d,z=5+sin(a)*d,y=height(x,z);
 if(y<1.28||abs(x-riverX(z))<1.54)continue;
 dot(x,y+.073,z,.09,pick(['#ffeed0','#ffd034','#ff7471','#fffadb','#fffadb','#b0cf49']))
 }
 for(let j=0;j<5;j++){
 let x=6.1+j*.65,z=-6.1+.34*cos(j),h=rand(1.25,2.9);
 rock(x,1.6,z,1.5,'#5a7670',h*.81);rock(x,1.6+h*.84,z,1.28,'#618d3d',.36)
 }
 for(let j=0;j<5;j++){
 let x=riverX(-4.5)+(j-2)*.24;
 curve([[x,3.12,-6],[x,3,-5.3],[x,.15,-4.4],[x,0,-3.4]],.15,j%2?'#e0ffff':'#76e4f0',10);
 }
}
function ancient(x,z,q){
 let y=height(x,z);
 if(q===2){
 put('log',x,y+1.04,z,1.4,2.64,1.4,'#965323',0,.21,-.23);
 put('log',x+.42,y+2.32,z,1.1,.15,1.1,'#f5c27b',0,.21,-.23);
 for(let j=0;j<6;j++)put('pine',x+rand(-.65,.42),y+2.24,z+rand(-.4,.4),.38,rand(1.4,3.5),.36,'#db8d43',0,0,-.44);
 for(let j=0;j<8;j++)bar([x,y+1,z],[x+2.5*cos(j),y,z+2.2*sin(j)],.38,'#855034');
 }else if(q===1){
 for(let i=0;i<3;i++){
  let s=2.5-.54*i;put('shard',x,y+i*.96,z,s*.97,1.43,s,'#636e69',0,.36*i);
  put('shard',x,y+.65+i*.96,z,s*.97,.36,s,'#8fbd46',0,.36*i)
 }
 put('log',x,y+3.78,z,.56,2.68,.55,'#84512c');
 for(let i=0;i<7;i++)rock(x+cos(i)*1.15,y+5+cos(i*2),z+sin(i),1.5,pick(leaf),1);
 }else{
 put('log',x,y+2.1,z,.78,4.6,.78,'#754326');
 for(let k=0;k<3;k++){
 let pts=[];for(let i=0;i<=17;i++){
 const a=k*2.09+i*.33,d=.93+1.49*pow(1-i/17,5);
 pts.push([x+d*cos(a),y+i*.245,z+d*sin(a)])
 }curve(pts,.396,k===1?'#875227':'#b9803d',24);
 }
 for(let i=0;i<5;i++)rock(x+cos(i)*1.1,y+4.45+sin(2*i)*.37,z+sin(i),1.25,pick(leaf),1)
 }
}
function tomb(x,z,q){
 let y=height(x,z);
 for(let i=0;i<16;i++){
 let a=i*2.39,d=rand(2,4.7),u=x+d*cos(a),w=z+d*sin(a),h=height(u,w);
 if(h<1.4)continue;
 let t=rand(-.27,.27);
 put('box',u,h+.6,w,.59,1.29,.31,'#aaa7af',0,.26,t);put('box',u,h+.1,w,.86,.21,.65,'#6c6778',0,.26,t)
 }
 for(let i=0;i<3;i++)put('box',x,y+i*.4,z,3.23-i*.47,.48,2.6-i*.4,'#807b91');
 if(q===2){
 put('box',x,y+2.51,z,1.44,3.54,.79,'#b8b3b4',0,.21,-.37);
 put('box',x+.49,y+4.15,z,1.7,.32,1,'#979199',0,.21,-.37)
 }else{
 for(let k of [-1,1]){
 put('cyl',x+k*.876,y+2.33,z,.39,3.1,.38,'#aaa3ae');
 put('box',x+k*.876,y+3.66,z,1,.47,1,'#88849a')
 }
 for(let i=0;i<11;i++){
 let a=i*PI/10;
 put('box',x+cos(a)*.87,y+3.7+sin(a)*.88,z,.33,.57,.78,'#bcb1be',0,0,a-PI*.5);
 }
 if(q===0)for(let i=0;i<28;i++)dot(x-.87+.43*cos(i*.5),y+i*.145+.78,z+.45*sin(i*.5),.206,'#51703c')
 }
 for(let i=0;i<5;i++){
  let a=i*1.72+.3,u=x+cos(a)*3.45,w=z+sin(a)*3.6,h=height(u,w);if(h<1)continue;
  bar([u,h,w],[u-.2,h+2.6,w],.155,'#49384c');bar([u-.1,h+1.2,w],[u+.81,h+2.16,w],.115,'#49384c');
  rock(u,h+2.57,w,.81,'#62447f',1.15)
 }
}
function ice(x,z,q){
 for(let i=0;i<13;i++){
 const a=i*2.42,d=(i===0?0:rand(1.9,5.45)),u=x+cos(a)*d,w=z+sin(a)*d*.7,y=height(u,w)-.2;
 if(y<1)continue;
 const h=i===0?7.7:rand(2.2,5.6),s=i===0?2.9:rand(1.09,2.7),tilt=rand(-.25,.25);
 const stone=q===1?'shard':'crag';
 put(stone,u,y+h*.35,w,s,h*.9,s,'#569bc8',0,a,tilt);
 put(stone,u-tilt*h*.45,y+h*.69,w,s*.78,h*.51,s*.83,'#8ad8ee',0,a,tilt);
 put(stone,u-tilt*h*.58,y+h*.92,w,s*.71,h*.29,s*.75,'#f2fdff',0,a,tilt);
 }
 if(q===0)for(let j of [-1,1])curve([[x+j*.8,9.88,z+.92],[x+j*.78,8.11,z+2],[x-j*.81,5.31,z+3],[x-j,2.73,z+4.35]],.44,'#71e6f8');
 for(let i=0;i<17;i++){
 const a=r()*tau,d=rand(3.4,5.9),u=x+d*cos(a),w=z+d*sin(a),y=height(u,w);
 if(y>1.48)rock(u,y,w,rand(.39,1.24),pick(['#ceebfb','#f8ffff','#85c8e9']))
 }
}
function volcano(x,z,q){
 let y=height(x,z),h=[6.05,5.23,6.61][q];
 for(let i=0;i<20;i++){
 let a=i*2.416,d=rand(2.3,4.85),u=x+d*cos(a),w=z+d*sin(a),b=height(u,w),s=rand(.69,1.44);
 if(b<1)continue;
 put('shard',u,b+.49,w,s,rand(2, q===1?9.3:5.3),s,pick(['#3e3442','#473745','#554052']),0,a,rand(-.18,.18))
 }
 const shape=[];
 for(const [s,k] of [[0,4.92],[.18,4.13],[.51,2.97],[.89,2.26],[1,1.99],[.96,1.52],[.79,1.25]])shape.push(new T.Vector2(k,h*s));
 const name='v'+q;
 G[name]=new T.LatheGeometry(shape,19);
 put(name,x,y-.1,z,1,1,1,'#453341');
 put('cyl',x,y+h-.4,z,1.69,.32,1.67,'#ff7b18',0,0,0,true);ring(x,y+h-.21,z,1.75,.19,'#ff4f0b',true);
 for(let i=0;i<7;i++){
 const a=i*tau/7+r()*.29;let pts=[];
 for(let j=0;j<=16;j++){
 let f=j/16,ang=a+(.12+.046*q)*sin(11*f+a)+.2*f,b=1.96+1.76*f+1.35*f*f+.042*sin(f*10+q*5);
 pts.push([x+b*cos(ang),y+h*(1-f)+.078,z+b*sin(ang)])
 }
 line(pts,i%3===0?.294:.162,'#f83608','cyl',true);
 line(pts.map(([a,b,c])=>[a+(a-x)*.079,b+.13,c+(c-z)*.079]),i%3===0?.134:.069,'#ffb327','cyl',true)
 }
 for(let i=0;i<32;i++){
 let a=r()*tau,d=r()*1.73;dot(x+cos(a)*d,y+h+r()**2*2,z+sin(a)*d,rand(.036,.117),pick(['#ffe08b','#ff9e1f','#fb4f19']),true)
 }
}

function bone(x,z,q){
 const co='#ffe7b5',iv='#fff6db';
 const y=height(x,z);
 for(let i=0;i<7;i++){
 const a=i*2.4,u=x+cos(a)*4,w=z+sin(a)*4,h=height(u,w);
 if(h>1)put('shard',u,h+.15,w,1.21,rand(.8,2.49),1.14,'#bd7337',0,a,.04);
 }
 if(q===0){
 put('crag',x,y+2.28,z,2.25,5.84,2.25,'#cb8037');
 for(let j=0;j<28;j++){
  const a=j*.32,b=2.92-j*.058,h=y+.48+j*.198;
  rock(x+b*cos(a),h,z+b*sin(a),.48,iv);
  bar([x+b*cos(a),h,z+b*sin(a)],[x+(b+.33)*cos(a),h+.84,z+(b+.33)*sin(a)],.15,co,'pine')
 }
 }else if(q===1){
 for(let j=-3;j<=3;j++){
  const d=(3.5-abs(j)*.43)*.95,w=z+j*.5,s=x+j*.98;
  dot(s,y+.38,w,.55,co);
  for(let t of [-1,1])curve([[s,y+.39,w],[s-t*.55*d,y+.93,w+t*.7*d],[s-t*.66*d,y+.86*d,w+t*.87*d],[s-t*.28*d,y+1.28*d,w+t*.55*d]],.197,iv,12);
 }
 }else{
  put('stone',x,y+1.75,z,2.28,2.15,1.87,iv,.11,.16);
  put('box',x+.09,y+.69,z+1.75,2.24,1.39,2.05,co,0,.07);
  for(const s of [-1,1]){
   put('round',x+s*.88,y+1.94,z+1.47,.58,.63,.36,'#412d32',0,s*.33,s*-.17);
   put('round',x+s*.45,y+.98,z+2.735,.21,.22,.14,'#72452c');
   curve([[x+s*1.36,y+2.52,z],[x+s*2.63,y+3.47,z-.46],[x+s*2.43,y+4.78,z-1.52]],.41,co);
   bar([x+s*2.43,y+4.78,z-1.52],[x+s*1.74,y+5.81,z-2.28],.366,iv,'pine')
  }
  for(let j=-2;j<3;j++)put('cone',x+j*.45,y+.26,z+2.68,.15,.67,.14,iv,0,0,PI)
 }
}
function abyss(x,z,q){
 let y=q===1?4.4:3.38;
 function isle(x,y,z,s){
  put('inv',x,y-s*.56,z,s,s*1.12,s,'#43376e',0,.14);
  put('shard',x,y-.05,z,s*1.04,.42,s*1.04,'#675a95',0,.14);
  for(let k=0;k<13;k++){
   const a=k*tau/13;
   let u=x+s*.83*cos(a),w=z+s*.83*sin(a);
   rock(u,y-.11,w,s*.24,k%2?'#554579':'#746eaa',.9);
   if(k%3===0)put('pine',u,y+.44,w,.13*s,s*.36,.12*s,'#af85f6',.19,0,-.15,true)
  }
 }
 isle(x,y,z,4.52);
 for(let j=0;j<12;j++){
 let a=j*2.4+.2,s=rand(.24,1.18),b=rand(4.98,6.18);
 isle(x+b*cos(a),rand(.59,3.18),min(36.3,z+b*sin(a)),s)
 }
 if(q===1){
 isle(x-1.35,y+1.42,z-1.02,3.07);x-=1.35;z-=1.02;y+=1.65
 }
 for(let i=0;i<7;i++){
 let k=i*.21;
 for(let j=0;j<12;j++){
  const a=j*PI/6+k;
  if(i>4&&.6<sin(a)&&cos(a)<.1||q===2&&i>1&&(sin(a)<.13||cos(a)<-.1))continue;
  put('brick',x+cos(a)*(1.84-i*.047),y+i*.72+.52,z+sin(a)*(1.84-i*.047),.66,.7,1.035,pick(['#494573','#625788','#544f82']),0,-a)
 }
 }
 for(let j=0;j<11;j++){
 let a=j*tau/11;
 if(sin(a)>.56&&cos(a)<.26||q===2&&(sin(a)<.2||cos(a)<0))continue;
 put('box',x+1.58*cos(a),y+5.54,z+1.58*sin(a),.66,.86,.59,'#7971a8',0,-a)
 }
 for(let a of [1.15,.16,2.18]){
  put('box',x+2.03*cos(a),y+2.6,z+2.03*sin(a),.19,1.43,.42,'#be96ff',0,-a,0,true)
 }
 if(q===0){
 for(let i=0;i<16;i++){
 let a=-2.6-i*.372,b=2.53+max(i-8,0)*.42,u=x+b*cos(a),w=z+b*sin(a),h=y+3.87-i*.276-max(0,i-13)*.82;
 let next=[];
 for(let j=0;j<=14;j++){
 let t=j*tau/14,l=.81*cos(t),g=.39*sin(t);
 next.push([u+l*sin(a)+(i%2?0:g*cos(a)),h+(i%2?g:0)+.25*l,w-l*cos(a)+(i%2?0:g*sin(a))])
 }
 line(next,.187,i%2?'#9a87bf':'#625584','cyl')
 }
 }
 if(q===1)isle(x-5.1,y-1.9,z+4.87,2.1);
 if(q===2){isle(x+4.7,y-2.1,z+1.4,2.29);put('box',x-2.7,y+1.6,z+2.09,1.22,4.55,1.38,'#493c77',.45,.31,-.9);curve([[x-3.8,y+.36,z+.65],[x-.3,y+.42,z-1.22],[x+2.2,y+.42,z-.85],[x+3.79,y+.28,z-1.56]],.135,'#b574f7',9,'log',true)}
 for(let k=0;k<67;k++){
  let a=r()*tau,b=rand(2.3,7.8);dot(x+b*cos(a),rand(.2,5.4),min(36.3,z+b*sin(a)),rand(.02,.09),'#deccff',true)
 }
}
function travel(){
 for(let [k,line] of paths.entries()){
 for(let i=1;i<105;i++){
 let pt=line.getPointAt(i/106),{x,z}=pt;if(height(x,z)<.65||abs(x-riverX(z))<1.39&&z<12&&z>-5)continue;
 let y=height(x,z),j=i/24;
 put('round',x,y+.04,z,.298,.052,.22,j<1.6?'#f7dda0':j<2.5?'#ccbdb6':j<3.4?'#cbe1e4':j<4.5?'#a5806c':'#f3d598',0,r()*3)
 }
 }
}
meadow();travel();haven();
routes.forEach((row,q)=>row.slice(1).forEach(([x,z],i)=>[ancient,tomb,ice,volcano,bone,abyss][i](x,z,q)));
function finish(){
 // small landmarks, path-side grasses and snow cliffs
 for(const [q,points] of routes.entries()){
  const [tx,tz]=points[2];
  for(let i=0;i<14;i++){
   let a=i*2.41,rad=rand(2.5,5.2),x=tx+rad*cos(a),z=tz+rad*sin(a),y=height(x,z);
   if(y<1.62||sample(x,z).offset<.93)continue;
   put('box',x,y+.63,z,.51,1.34,.29,'#bdadac',0,.28,rand(-.23,.23));
   put('box',x,y+.22,z,.87,.33,.54,'#6a6176');dot(x,y+1.36,z,.13,'#8cfdff',true);
   for(let j=0;j<4;j++)dot(x+r()*.64,y+.1,z+r()*.56,.17,pick(['#8077de','#9994f9','#719ef2']))
  }
  let [ix,iz]=points[3];
  for(let i=0;i<24;i++){
   let a=r()*tau,d=rand(2.21,5.66),x=ix+cos(a)*d,z=iz+sin(a)*d,y=height(x,z);
   if(y<1.91||sample(x,z).offset<1.12)continue;
   const b=rand(.28,.84),tilt=rand(-.23,.23),h=rand(1.53,4.57);
   put('cone',x,y+h*.38,z,b,h,b*.69,pick(['#74c6ec','#a1e7fa','#8fd8f1']),tilt,0,tilt);
  }
  const [bx,bz]=points[5];
  for(let i=0;i<21;i++){
   let a=i*2.42,d=rand(3.6,6.6),x=bx+d*cos(a),z=bz+d*sin(a),y=height(x,z);
   if(y<1.83||sample(x,z).offset<.9)continue;
   put('log',x,y+.59,z,.18,1.5,.18,'#7c923f');dot(x,y+1.32,z,.16,'#ef794a');
   bar([x,y+.59,z],[x+.36,y+.83,z],.113,'#8b9f45');bar([x+.36,y+.83,z],[x+.36,y+1.15,z],.103,'#8b9f45')
  }
 }
 for(let i=0;i<160;i++){
 const a=r()*tau,b=rand(1.75,7),x=5+2*b*cos(a),z=6+b*sin(a),y=height(x,z);
 if(y<1.2||sample(x,z).offset<.96)continue;
 for(let j=0;j<4;j++)dot(x+rand(-.2,.2),y+.21,z+rand(-.2,.2),rand(.072,.16),pick(['#f9ea7e','#fffde6','#ff8178','#ffdfc0']))
 }
 // A short fence edging the home valley.
 for(let [x,z,d] of [[-1.68,.38,1],[8.45,8.65,1],[1.13,10.6,-1],[10.36,2.4,1]]){
 for(let j=0;j<4;j++){
 let u=x+d*.69*j,y=height(u,z);
 put('box',u,y+.36,z,.17,.81,.17,'#995833');if(j<3)bar([u,y+.46,z],[u+d*.69,height(u+d*.69,z)+.46,z],.113,'#c17b3c','brick')
 }}
 // Graduated sea cliffs, little wave crests and seabirds
 for(let i=0;i<150;i++){
  let x=rand(17,47),z=rand(2,30),y=height(x,z);if(y<.54||sample(x,z).d<.9)continue;
  let s=rand(.36,.83);rock(x,y,z,s,'#577460',1.55);rock(x,y+s,z,s,'#85bb46',.73)
 }
 for(let [x,z,n] of [[22,21,5],[36,7,4],[-24,-4,4],[2,-15,3]]){
  for(let j=0;j<n;j++){
   const u=x+1.42*j,w=z+.97*j+1.3*sin(j),h=2.4+.38*cos(j);
   for(let d of [-1,1])bar([u,h,w],[u+.37*d,h+.23,w-.21],.056,'#fffce6','pine',true)
  }
 }
 for(let j=0;j<550;j++){
  let x=rand(-51,53),z=rand(-36,35);if(sample(x,z).d>-1.2)continue;
  if(routes.some(row=>hypot(row[6][0]-x,row[6][1]-z)<9))continue;
  put('peb',x,.044,z,rand(.11,.46),.019,.033,pick(['#a7e3df','#8fcfdb','#c5f4ef']),0,rand(-.07,.07),0,true)
 }
}
finish();
flush();
const width=2640,high=1650;
const target=new T.WebGLRenderTarget(width,high,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(width,high)});
web.setRenderTarget(target);web.render(scene,cam);web.setRenderTarget(null);
const composite=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
const shader=new T.ShaderMaterial({
 uniforms:{diffuseMap:{value:target.texture},zMap:{value:target.depthTexture},pixel:{value:new T.Vector2(1/width,1/high)}},
 vertexShader:`varying vec2 P;void main(){P=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D diffuseMap,zMap;uniform vec2 pixel;varying vec2 P;
 void main(){
  vec3 col=texture2D(diffuseMap,P).rgb;
  float current=texture2D(zMap,P).x;
  float ao=0.,s=0.;vec3 light=vec3(0.);
  for(int j=0;j<40;j++){
   float phase=2.39996*float(j);float b=(float(j)+1.)/40.;
   vec2 offset=vec2(cos(phase),sin(phase))*pixel*(1.9+35.*b*b);
   float depth=texture2D(zMap,P+offset).x;
   float delta=(current-depth)*319.9;
   ao+=smoothstep(.067+.28*b,.23+.49*b,delta)*(1.-smoothstep(1.,3.25,delta));
   vec3 glow=texture2D(diffuseMap,P+offset*1.31).rgb;
   light+=max(glow-.7,vec3(0.))*step(.58,glow.r);
   s+=1.;
  }
  col*=1.-vec3(.94,.89,.77)*min(.83,ao/s*1.36);
  col+=.38*light/s;
  float vignette=smoothstep(.35,.74,length(P-.5));
  col*=vec3(1.04,1.045,1.04)-vec3(.18,.14,.085)*vignette;
  float L=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(L),col,1.061);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
});
composite.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
web.render(composite,ortho);window.worldReady=true;

