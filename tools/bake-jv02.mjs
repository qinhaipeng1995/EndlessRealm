// 离线烘焙 JV02 审定原稿。用 node tools/bake-jv02.mjs <原稿目录> 重建图集与装备挂点。
import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {buildSync} from 'esbuild';
import {LEGS} from '../client/legCycle.ts';
const src=process.argv[2]||'build/dev16/JV02/art';
const png=Object.fromEntries(['duo','ready','strike','rage','run','s_turn','r_turn'].map(n=>[n,'data:image/png;base64,'+readFileSync(src+'/'+n+'.png').toString('base64')]));
// 图名，原稿视口，水平轴，鞋底，比例，槽位，刃口分层多边形，走攻上身轮廓。
// 槽位顺序沿用 wearPoses。反向的原画以负比例标志，还原朝向由战场控制。
const frames=[
 ['duo',[0,0,706,0,706,392,602,522,602,1024,0,1024],396,996,.364,
 [576,443,674,250,323,123,332,510,465,550,267,910,508,897,453,441,284,657,284,600],
 [546,411,631,221,694,215,695,352,608,453]],
 ['run',[630,0,1254,0,1254,626,630,626],993,621,.548,
 [1144,326,1236,223,928,121,945,338,1017,399,775,565,992,529,1038,318,885,395,915,365],
 [1115,306,1212,180,1254,168,1254,351,1163,351],
 [630,408,873,409,902,450,971,432,1050,397,1122,388,1139,362,1153,358,1254,367]],
 ['run',[0,0,630,0,630,626,0,626],338,604,-.545,
 [177,388,22,373,300,139,370,328,338,389,525,453,147,522,288,325,490,347,445,327],
 [193,342,169,447,0,443,0,321],
 [0,450,200,449,248,425,378,448,505,442,474,396,630,387]],
 ['ready',[0,0,749,0,749,887,0,887],392,871,.38,
 [586,416,733,193,351,155,310,462,442,537,174,748,541,754,444,435,212,530,269,508],
 [557,384,708,181,744,152,745,270,610,439],
 [0,623,257,570,346,621,480,665,541,685,509,578,517,539,749,518]],
 ['strike',[0,0,1536,0,1536,1024,0,1024],628,985,.278,
 [1155,462,1480,422,517,153,491,543,667,681,146,897,1011,897,612,552,260,607,343,596],
 [1147,379,1536,298,1536,510,1168,519],
 [0,715,388,738,491,848,681,769,785,878,759,664,809,603,1536,602]],
 ['s_turn',[0,0,525,0,525,445,660,700,660,887,0,887],319,871,.412,
 [511,606,623,749,282,106,236,419,324,487,214,791,411,791,323,384,172,581,186,525],
 [534,565,646,700,652,782,570,769,488,627]],
 ['duo',[711,0,1536,0,1536,1024,609,1024,609,500,711,387],1016,997,.364,
 [1313,673,1508,988,1013,151,859,366,1093,552,872,896,1159,880,1092,452,841,647,816,574],
 [1332,626,1536,795,1536,1024,1370,1024,1254,697]],
 ['run',[630,630,1254,630,1254,1254,630,1254],981,1240,.56,
 [1072,982,1235,864,933,763,874,929,1005,1000,788,1121,1013,1164,1018,967,906,1019,895,978],
 [1042,955,1160,814,1254,815,1254,935,1091,1009],
 [630,986,830,981,794,1044,945,1098,981,1042,1048,1028,1111,1012,1254,1021]],
 ['run',[0,630,628,630,628,1254,0,1254],321,1232,-.547,
 [365,1036,34,1068,278,753,409,914,312,999,506,1097,106,1149,268,975,157,950,173,929],
 [357,998,366,1073,88,1106,0,1097,0,986],
 [0,1110,100,1102,364,1070,420,1083,493,1050,628,993]],
 ['rage',[0,0,783,0,783,887,0,887],473,881,.478,
 [459,249,351,1,330,353,370,527,528,613,284,787,638,757,447,474,518,412,474,449],
 [408,279,286,57,286,0,427,0,532,241]],
 ['rage',[789,0,1774,0,1774,887,789,887],1126,879,.411,
 [1371,755,1575,873,1223,397,1134,574,1183,635,912,768,1110,805,1268,585,1238,716,1216,671],
 [1399,716,1735,675,1730,887,1396,887,1357,798]],
 ['r_turn',[0,0,576,0,576,500,760,793,760,887,0,887],326,872,.408,
 [553,609,712,859,287,126,178,354,338,486,219,784,443,784,332,379,144,565,146,514],
 [584,561,757,723,758,886,635,886,512,637]]
];
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const page=await browser.newPage();
await page.addScriptTag({content:buildSync({stdin:{contents:"export * from 'three'",resolveDir:process.cwd()},bundle:true,write:false,globalName:'T'}).outputFiles[0].text});
const {atlas,poses,soles,edges,thumb}=await page.evaluate(async({frames,png,legs})=>{
const images={};
for(const [n,src] of Object.entries(png)){const p=new Image();p.src=src;await p.decode();images[n]=p}
const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=1776;
const g=canvas.getContext('2d');g.imageSmoothingQuality='high';
const poses=[],edges=[],soles=[];
function clip(ctx,coords){ctx.beginPath();for(let j=0;j<coords.length;j+=2)ctx.lineTo(coords[j],coords[j+1]);ctx.closePath();ctx.clip()}
for(const [k,index] of [...frames.keys(),1,2,3,4,7,8].entries()){
const [pic,crop,axis,base,scale,points,blade,hem]=frames[index];
const sy=Math.abs(scale);
const px=x=> (x-axis)*scale+222, py=y=> (y-base)*sy+400;
const pose=points.map((p,i)=>Math.round(i%2?py(p):px(p)));poses.push(pose);
const x=k%4*320,y=Math.floor(k/4)*240;
const render=(a,b,edge)=>{
 g.save();g.beginPath();g.rect(a,b,320,240);g.clip();
 g.translate(a+160,b+222);g.scale(scale/2,sy/2);g.translate(-axis,-base);clip(g,crop);
 if(k>=12)clip(g,[crop[0],crop[1],crop[2],crop[3],...hem.slice().reduce((acc,v,i)=>i%2? [hem[i-1],v,...acc]:acc,[])]);
 if(edge)clip(g,blade);
 g.drawImage(images[pic],0,0);
 if(!edge){clip(g,blade);g.clearRect(0,0,2000,2000)}
 g.restore()
};
render(x,y,false);
if(k<12){
 const bx=Math.floor(Math.min(...blade.filter((_,i)=>i%2===0).map(px))/2)-2;
 const by=Math.floor(Math.min(...blade.filter((_,i)=>i%2===1).map(py))/2)-2;
 edges.push([bx*2,by*2]);
 const a=k%8*160,b=1200+Math.floor(k/8)*144;
 g.save();g.beginPath();g.rect(a,b,160,144);g.clip();render(a-bx-49,b-by-22,true);g.restore()
}
}

const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setSize(480,288);
const cam=new T.OrthographicCamera(-160,160,38,-154,1,1000);cam.position.z=500;
const ball=new T.SphereGeometry(1,30,22),mat=new Map();
const facet=new T.OctahedronGeometry(1,0);
for(let k=0;k<24;k++){
 const rage=k>=12,scene=new T.Scene();
 const key=new T.DirectionalLight(0xfff0dc,2.2);key.position.set(-2,4,3);
 const rim=new T.DirectionalLight(0xffddae,2);rim.position.set(3,1,-3);
 scene.add(key,rim,new T.HemisphereLight(0xfaf6ff,0xdda398,1.65));
 function part(host,c,x,y,z,w,h,d,r=0,geo=ball){
  if(!mat.has(c))mat.set(c,new T.MeshPhongMaterial({color:c,shininess:32,specular:c===0xe7a44b?0x725348:0x221729}));
  const obj=new T.Mesh(geo,mat.get(c));obj.scale.set(w,h,d);obj.position.set(x,-y,z);obj.rotation.z=r;host.add(obj)
 }
 const boots=[];
 for(const [i,l] of legs[k%12].entries()){
  const z=i?-37:37,{hipX,roll}=l;
  const ankleX=Math.round(l.ankleX*1.24),ankleY=Math.round(l.ankleY*1.09);
  const kneeX=Math.round(l.kneeX*1.13),kneeY=Math.round(l.kneeY*1.12);
  const cloth=i?0x342b3d:0x493d57,leather=rage?(i?0x392832:0x50313a):(i?0x523238:0x663e38),gold=0xe7a44b;
  function limb(x,y,u,v,r,c){part(scene,c,(x+u)/2,(y+v)/2,z,r,Math.hypot(u-x,v-y)/2+17,r,Math.atan2(u-x,v-y))}
  limb(hipX,-6,kneeX,kneeY,29,cloth);limb(kneeX,kneeY,ankleX,ankleY,21,cloth);
  part(scene,cloth,kneeX,kneeY,z,26,24,25);
  const shoe=new T.Group();shoe.position.set(ankleX,-ankleY,z);shoe.rotation.z=-roll;scene.add(shoe);
  part(shoe,leather,0,-8,0,20,32,22);
  part(shoe,rage?0x3f333e:0xf8e3c9,0,-25,0,23,10,24);
  part(shoe,0x351e27,9,21,0,34,6,24);
  part(shoe,rage?gold:0xb78461,10,18,0,34,4,25);
  part(shoe,leather,1,7,0,22,14,24);
  part(shoe,leather,20,8,0,23,12,23);
  part(shoe,rage?0x6c4240:0x835145,10,3,1,17,10,23,-.48);
  part(shoe,rage?gold:0x925f48,0,-9,0,21,4,22,.16);
  part(shoe,gold,10,-9,20,4,5,4);
  if(rage)part(shoe,0x9f6436,29,8,1,15,10,23,-.31);
  if(rage){
   part(scene,0xad722f,kneeX,kneeY,z+11,25,24,26);
   part(scene,gold,kneeX+3,kneeY-2,z+31,22,21,17,0,facet);
   part(shoe,gold,0,-24,1,24,4,25)
  }
  boots.push(ankleX+5,ankleY,Math.round(ankleX+9*Math.cos(roll)-20*Math.sin(roll)),Math.round(ankleY+9*Math.sin(roll)+20*Math.cos(roll)+Math.hypot(35*Math.sin(roll),7*Math.cos(roll))));
 }
 soles.push(boots);part(scene,rage?0x482731:0x3d314a,0,0,0,52,25,30);
 renderer.render(scene,cam);g.drawImage(renderer.domElement,k%8*160,1488+Math.floor(k/8)*96,160,96);
}
renderer.dispose();
const thumb=canvas.toDataURL();
return {atlas:canvas.toDataURL('image/webp',.81),poses,edges,soles,thumb};
},{frames,png,legs:LEGS});
if(!atlas.startsWith('data:image/webp;'))throw Error('WebP');
const buf=Buffer.from(atlas.split(',')[1],'base64');
writeFileSync('client/assets/vanguard.webp',buf);
writeFileSync('client/vanguardFrames.ts','// tools/bake-jv02.mjs 从 R1 生成。444 坐标，足部为踝和鞋底中心。\n'+Object.entries({POSES:poses,BLADES:edges,FEET:soles.slice(0,12)}).map(([n,a])=>'export const '+n+' = [\n'+a.map(row=>'    '+JSON.stringify(row)+',').join('\n')+'\n];\n').join(''));
if(process.argv.includes('--inspect'))writeFileSync('sheet.png',Buffer.from(thumb.split(',')[1],'base64'));
console.log('vanguard',buf.length,'bytes',poses.length,'poses');
}finally{await browser.close()}
