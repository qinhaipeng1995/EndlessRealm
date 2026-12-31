'use strict';
// 所有场景共用 540 × 960 逻辑视口。长屏把额外高度留给上下状态栏，保留整幅地形和两端出口。
// 晨曦谷只在实际桥面上纵向行走。衔接区和战场均沿横轴前进。
const homePath=[[170,374,22],[206,340,22],[243,291,26],[282,255,28],[328,227,26],[370,211,38],[446,154,55],[535,99,40],[634,119,56],[710,154,52],[837,113,40],[960,174,55]];
const homeEdges=['M0 0H174L195 157L120 189L0 178Z M287 0H540V208L390 187L312 160Z','M0 194L205 232L152 313L0 285Z M411 220L540 260V402L293 337L350 265Z','M406 960L408 818L540 660V960Z M0 820L108 960H0Z'];
function homeAt(y){
 let i=1;while(i<homePath.length-1&&homePath[i][0]<y)i++;
 const [y1,x1,r1]=homePath[i-1],[y2,x2,r2]=homePath[i],p=clamp((y-y1)/(y2-y1),0,1);
 return [x1+(x2-x1)*p,r1+(r2-r1)*p];
}
function markHome(g){
 g.save();g.lineJoin=g.lineCap='round';g.strokeStyle='#ffd185';g.lineWidth=2;
 for(const d of homeEdges){const path=new Path2D(d);g.fillStyle='#491f1b70';g.fill(path);g.stroke(path)}
 g.beginPath();for(const [y,x,r] of homePath)g.lineTo(x-r,y);
 for(const [y,x,r] of [...homePath].reverse())g.lineTo(x+r,y);
 g.closePath();g.fillStyle='#13827584';g.fill();g.strokeStyle='#83f3ca';g.stroke();
 g.beginPath();for(const [y,x] of homePath)g.lineTo(x,y);g.setLineDash([10,8]);g.lineWidth=3;g.strokeStyle='white';g.stroke();g.restore()
}
// [路面中心 y, 右侧路灯距边界 x, 灯间距]。以五屏全幅为准，防止出口标注和灯座重叠。
const portals={
 2:[545,181,182],3:[532,132,171],4:[535,226,182],5:[526,145,154],
 7:[513,149,182],8:[520,171,170],9:[520,158,168],10:[539,202,148],
 11:[547,160,182],12:[540,175,182],13:[536,187,157],14:[519,177,169],
 15:[520,122,170],16:[530,149,169],17:[536,185,175],18:[533,160,173],
 19:[519,242,148],20:[529,163,155]
};
const bridgeY={2:492,3:496,4:494,7:492,8:503,9:484,10:490,11:494,12:478,13:490,14:484,15:492,16:495,17:493,18:491,19:491,20:475,5:486};
const roadY=n=>portals[n][0];
const isPass=s=>s.mode==='entry'||s.n===6;
function limits(x,n){
 const depth=clamp((Math.min(x,2700-x)-290)/140,0,1),y=roadY(n);
 return [y-30+(365-y+30)*depth,y+30+(746-y-30)*depth]
}
function markHorizontal(g,n,pass,locked,land=false,alt=false){
 const world=pass?540:2700,y=pass?bridgeY[n]:roadY(n),stop=locked?world-portals[n][1]:world;
 const boundary=land?terrainLimits:limits;
 const samples=land?Array.from({length:541},(_,i)=>i*5):[0,290,430,2270,2410,2700];
 const pts=pass?[[0,y-29],[135,y-29],[192,y-66],[398,y-66],[475,y-34],[540,y-34]]: samples.map(x=>[x,boundary(x,n)[0]]);
 const bot=pass?pts.map(([x,h])=>[x,2*y-h]):pts.map(([x])=>[x,boundary(x,n)[1]]);
 g.save();g.fillStyle='#50242d42';g.beginPath();g.rect(0,0,world,960);
 const shape=new Path2D();for(const [x,h] of [...pts,...bot.reverse()])shape.lineTo(Math.min(x,stop),h);shape.closePath();
 if(land)for(const o of formations(n))if(o.type==='I'){
  const hole=new Path2D();
  for(let i=0;i<=100;i++){const x=o.l+2*o.r*i/100;hole.lineTo(x,islandAt(o,x)[0])}
  for(let i=100;i>=0;i--){const x=o.l+2*o.r*i/100;hole.lineTo(x,islandAt(o,x)[1])}
  hole.closePath();shape.addPath(hole)
 }
 const bounds=new Path2D();bounds.rect(0,0,world,960);bounds.addPath(shape);g.fill(bounds,'evenodd');
 g.fillStyle='#0b8a7066';g.fill(shape,'evenodd');g.strokeStyle='#7ef6c6';g.lineWidth=2;g.stroke(shape);
 if(land){
  spawnLabel(g,n,false);
  const [l,r,top,bot]=regions[n].arena;
  g.strokeStyle='#92ffdc';g.lineWidth=3;g.strokeRect(l,top,r-l,bot-top);
  if(regions[n].alt)routeStroke(g,n,'#ffb663',3,[10,8],!alt);
  routeStroke(g,n,'#fffef0',4,[14,10],alt)
 }
 else {g.setLineDash([14,10]);g.strokeStyle='#f4fff3';g.lineWidth=3;g.beginPath();g.moveTo(0,y);g.lineTo(stop,y);g.stroke();g.setLineDash([])}
 for(let x=pass?180:95;x<stop-34;x+=pass?236:270){
  g.save();if(land){g.translate(x,detourY(n,x,alt));g.rotate(Math.atan2(detourY(n,x+3,alt)-detourY(n,x-3,alt),6));g.translate(-x,-y)}
  g.beginPath();g.moveTo(x-11,y-11);g.lineTo(x+2,y);g.lineTo(x-11,y+11);g.lineWidth=8;g.strokeStyle='#034d47';g.stroke();g.lineWidth=4;g.strokeStyle='#effff4';g.stroke();g.restore();
 }
 label(g,82,292,pass?'回晨曦谷':'左侧入口');label(g,world-82,292,pass?'进战斗区':locked?'出口未开':'右侧出口');g.restore()
}
const textures=new Map();
function tex(src){
 if(!textures.has(src)){
  const i=new Image();i.src=src;const p=i.decode().then(()=>i).catch(e=>{textures.delete(src);throw new Error('无法读取 '+src+' '+e)});
  textures.set(src,p);if(textures.size>30)textures.delete(textures.keys().next().value);
 }
 const p=textures.get(src);textures.delete(src);textures.set(src,p);return p;
}
const entryFile=n=>n===2?'06':'to'+num(n);
async function ready(s,preview=false){
 const id=s.mode==='entry'?entryFile(s.n):loc(s.n)>=0?fieldFile(s.n):num(s.n);
 const low=preview||s.quality==='low',files={bg:(low?'thumb/':'')+id+(low?'.jpg':'.png')};
 if(s.mode!=='bare'){
  for(const k of ['vanguard','casters','jade','region_forms'])files[k]='media/'+k+'.webp';
 }
 if(s.ore)files.ores='ores.png';
 if(s.mode==='gate'){files.gate='gate.png';files.barrier='barrier.png'}
 if(s.mode==='shop')files.workshops='workshops.png';
 const assets={},jobs=Object.entries(files).map(async([k,f])=>assets[k]=await tex(f));
 if(hasRelief(s)){
  assets.land={};assets.bank={};
  for(let k=27;k<=34;k++)jobs.push(tex(spritePath(s.n,k)).then(img=>assets.bank[k]=img))
  for(const p of reliefPieces(s.n))jobs.push(tex(p.src).then(img=>assets.land[p.key]=img))
 }
 if(s.layers&&s.wide&&loc(s.n)>=0&&s.mode!=='bare'&&!low){
  const i=bearing(s.n),k=i+12;
  jobs.push(tex(spritePath(s.n,k)).then(img=>assets.fg=img))
 }
 await Promise.all(jobs);
 return assets
}
function ellipse(g,x,y,w,h,c){
 g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);if(c){g.fillStyle=c;g.fill()}
}
function shadow(g,x,y,r){
 g.save();g.translate(x-2,y);g.scale(1,.28);const grad=g.createRadialGradient(0,0,1,0,0,r);
 grad.addColorStop(0,'#201b30a6');grad.addColorStop(.61,'#23173150');grad.addColorStop(1,'#201b3000');
 ellipse(g,0,0,r,r,grad);g.restore()
}
function label(g,x,y,word,ink='#ffefc0',size=17){
 g.save();g.font='bold '+size+'px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';
 const w=g.measureText(word).width+20;g.beginPath();g.roundRect(x-w/2,y-size*.82,w,size*1.68,8);g.fillStyle='#0c2334e8';g.fill();g.fillStyle=ink;g.fillText(word,x,y);g.restore()
}
function actor(g,a,job,x,y,sz,t=0,walk=false,face=1,attack=-1){
 const r=cast[job],scale=sz/444,phase=walk?t:-1;
 const arc=attack>=0&&attack<244?{time:attack,stage:1,castFacing:face}:undefined;
 shadow(g,x,y,sz*.31);g.save();g.translate(x,y);g.scale(scale*face,scale);g.translate(-222,-400);
 if(job<=1)Paint.drawVanguard(g,a.vanguard,r,false,phase,arc,false,false,false,face);
 else if(job===5)Paint.drawJade(g,a.jade,r,false,phase,arc,false,undefined,t);
 else Paint.drawCaster(g,a.casters,r,false,phase,arc,false,undefined,face,0);
 g.restore();
}
function dust(g,n,t){
 const f=loc(n),cycle=2*Math.PI*t/6000;
 g.save();
 if(n===1){
  for(let i=0;i<11;i++){
   const p=(t/3000+i*.134)%1;
   const x=(i%2?367:6)+p*133,y=(i%2?273:235)+(i*17)%45;
   ellipse(g,x,y,12,1.5,'rgba(228,255,242,'+Math.sin(p*Math.PI)*.78+')')
  }
 }else if([7,8,11,12,14,20,4].includes(n)){
  g.translate(96+Math.sin(cycle)*17,157+Math.cos(cycle)*11);
  g.scale(1,.52);const glow=g.createRadialGradient(0,0,0,0,0,144);
  const c=n===4?'8,36,25':n===14?'255,78,30':'179,215,255';
  glow.addColorStop(0,'rgba('+c+','+(.18+.14*Math.sin(cycle))+')');glow.addColorStop(1,'rgba('+c+',0)');g.fillStyle=glow;g.fillRect(-144,-144,288,288);
 }else{
  for(let i=0;i<19;i++){
   const p=(t/3000+i*.561)%1,q=Math.sin(p*Math.PI),k=i%3;
   const x=37+(i*81)%156+(f===2||f===4?57*p-35:Math.cos(p*3+i)*19);
   const y=(n===6?620:40)+(i*31)%149+(f===3?1-p:p)*(f===4&&n!==17?21:109);
   const ink=n===6?'#b5ee55':['#d5f594','#c7c9ff','#fff','#ffae54','#ffedb5','#99e6ff'][f];
   g.globalAlpha=.82*q;g.save();g.translate(x,y);
   if(f===0||n===6)g.rotate(n===3?1.5:Math.sin(p*5+i));if(n===3)g.fillStyle='#8ae9ff';
   ellipse(g,0,0,f===4&&n!==17?10:f===0||n===6?4+k:1.5+k*.5,1.2+k*.29,n===3?'#b3fcff':ink);g.restore()
  }
 }
 g.restore()
}

// 分离原画、矿体、脚下预警、人物和前景提示。所有距离都是世界坐标，镜头只负责平移。
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const viewport=()=>540;
const camera=(x,w)=>clamp(x-w/2,0,4*w);
const fieldFile=n=>'wide'+num(n);
const regionSets=['forest','tomb','frost','magma','bone','void'];
function cut(g,img,x,y,w,h,left,top,width,height,div=400){
 g.drawImage(img,x*img.width/div,y*img.height/div,w*img.width/div,h*img.height/div,left,top,width,height)
}
function mine(g,a,f,k,x,y){
 const index=f*2+k,xx=[27,175,327,478][index%4],yy=[22,166,311][Math.floor(index/4)];
 const s=a.ores.width/640,r=a.ores.height/480;
 shadow(g,x,y,61);g.drawImage(a.ores,xx*s,yy*r,136*s,136*r,x-53,y-97,106,106);
}
function workshop(g,a,id){
 shadow(g,288,590,154);const w=a.workshops.width/2;
 g.drawImage(a.workshops,id%2*w,(id>>1)*w,w,w,135,300,305,305);
 actor(g,a,0,177,655,135)
}
function gate(g,a,state,t,n){
 // 闸板沿南北方向跨在第五屏的东西向路口，两盏地灯属于原画。
 const [y,inset,span]=portals[n],x=540-inset;
 if(state===0){
  g.save();g.translate(x,y);g.rotate(-1.40);shadow(g,0,0,span*.65);g.restore();
  g.save();g.transform(.24,-.96,0,1,x-2,y+15);
  cut(g,a.gate,27,220,151,157,-span/2,-87,span/2+1,92);
  cut(g,a.gate,222,220,151,157,0,-87,span/2,92);g.restore();
  const h=span+8,bw=h*a.barrier.width/a.barrier.height;
  g.drawImage(a.barrier,x-bw/2,y-h/2-16,bw,h)
 }
 if(state<2){actor(g,a,0,x-143,y,135,t);return}
 label(g,270,147,state===2?'3/4   等待队友':'4/4   全员到齐',state===2?'#ffdf9a':'#aafbd9',22);
 const far=Math.min(471,x+97),near=x-88;
 for(const [i,xx,yy] of [[0,near,y-27],[1,far,y+8],[2,near+1,y+73],[3,state===2?64:near-89,y+12]]){
  actor(g,a,i,xx,yy,95,t,false,1)
 }
}
function ring(g,x,y,r,p,ice=false){
 g.save();
 ellipse(g,x,y,r,r*.78,ice?'#3b9cdd44':'#f068394d');
 g.lineWidth=8;g.strokeStyle='#702336ea';g.stroke();
 g.lineWidth=4;g.strokeStyle=ice?'#f8fcff':'#ffeb9b';g.stroke();
 ellipse(g,x,y,r*p,.78*r*p,ice?'#a0f3ff8a':'#ff704067');
 g.lineWidth=2;g.strokeStyle=ice?'#48eafa':'#ffab38';g.stroke();g.restore()
}
function beast(g,a,f,x,y,t,active,phase,low,hud=true){
 const hp=(t%6000)/6000,tier=f===5&&hp>.5?6:f;
 const frame=active?2:low?0:Math.sin(t*.008+phase)>0?1:0;
 const w=a.region_forms.width/4,h=a.region_forms.height/7,d=f===5?122:101;
 shadow(g,x,y,d*.36);
 g.save();g.translate(x,y-(low||active?0:Math.abs(Math.sin(t*.006+phase))*6));g.scale(phase%2?-1:1,1);
 g.drawImage(a.region_forms,frame*w,tier*h,w,h,-d/2,-d*.855,d,d);g.restore();
 if(!hud)return;
 g.fillStyle='#30192b';g.fillRect(x-32,y-d*.94,64,9);g.fillStyle='#ff7368';g.fillRect(x-30,y-d*.94+2,60*(hp<.5?.87-hp:.85-hp*.48),5);
 if(f===1)label(g,x+40,y-d*.9,hp<.5?'＋':'−','#bfffc5',16)
}
function rising(g,a,s,site,t,emerge){
 const n=s.n,low=s.quality!=='normal';
 const d=denBox(site,a.bank[site.k]),p=emergeAt(site,clamp((emerge-.36)/.64,0,1));
 const f=clamp(emerge/.36,0,1),y=p.y+(1-f)*(d.mouth+(site.north?27:61)-site.inlet);
 if(f<=0)return;
 g.save();g.globalAlpha*=Math.min(1,f*1.8);
 if(f<1){
  g.beginPath();g.ellipse(p.x,d.mouth,d.w*(.23+.53*f),d.h*(.15+.75*f),0,0,Math.PI*2);g.clip()
 }
 beast(g,a,loc(n),p.x,y,t,false,site.idx,low,f>=.97);g.restore()
}
function denPatrol(g,a,s,t,cam,w){
 for(const site of spawnSites(s.n)){
  if(site.x<cam-90||site.x>cam+w+90)continue;
  if(s.den&&site.idx!==s.den)continue;
  const age=(t+(s.den?0:site.idx*950))%4100;
  if(age>3480)continue;
  const leave=clamp((age-2780)/700,0,1);
  g.save();
  g.globalAlpha=1-leave;
  rising(g,a,s,site,t,clamp((age-220)/1470,0,1));
  g.restore()
 }
}
function encounter(g,a,s,t,x,y,cam,w,moving){
 const f=loc(s.n),tm=t%6000,low=s.quality!=='normal';
 const cx=cam+w/2,dx=w/540,fromTop=tm<3000,u=tm%3000;
 const anchor=clamp(x,cam+w*.28,cam+w*.72);
 const enemies=[],group=[],marks=[],show=s.mode==='party';
 const lineY=clamp(y,430,587);
 // 两端轮换登场。小队与战斗提示不跟随材质漂移。
 const wave=clamp((u-200)/1170,0,1),edge=fromTop?-45:1058;
 const by=fromTop?lineY-135:lineY+188;
 let mx=anchor+(fromTop?36:-48)*dx,my=edge+(by-edge)*wave;
 if(f===3){my+=(fromTop?115:-159)*wave;mx+=(fromTop?37:111)*dx}
 const zone=hasRelief(s)?regions[s.n]:null;
 const atArena=zone&&Math.abs(zone.mid-cx)<=92;
 if(zone){
  const action=Math.floor(t/3000);
  if(!s.wave||s.wave.action!==action||s.wave.n!==s.n||s.wave.time>tm){
   const [l,r,top,bot]=zone.arena;
   const target=upper=>atArena?
    [upper?r-64:l+55,upper?top+76:bot-47]:
    [clamp(anchor+(upper?147:-142),250,2450),y+(upper?-103:97)];
   s.wave={n:s.n,action,leader:planWave(s.n,fromTop,...target(fromTop)),guard:planWave(s.n,!fromTop,...target(!fromTop))}
  }
  s.wave.time=tm;
  [mx,my]=wavePosition(s.n,s.wave.leader,wave)
 }
 const p=f===2?1300:f===3?900:800,start=1400,warn=u>=start&&u<start+p;
 // 同一次起手的施法者和目标记在地面上，移动和转镜头都不得重算。
 const action=Math.floor(t/3000);
 if(!s.cast||s.cast.action!==action||u<start){
  s.cast={action,x:mx,y:my,landX:x,landY:y};
 }
 if(u>=start){mx=s.cast.x;my=s.cast.y}
 const k=clamp((u-start)/p,0,1),landing=[s.cast.landX,s.cast.landY];
 if(f===0&&wave>0&&wave<.9&&!low){
  for(let i=-1;i<2;i++){g.strokeStyle='#ffffd6cf';g.lineWidth=3;g.beginPath();g.moveTo(mx+15*i,my-34);g.lineTo(mx+15*i,my-34+(fromTop?-57:57));g.stroke()}
 }
 if(f===4){
  const [tx,ty]=landing;
  if(warn){
   g.save();g.strokeStyle='#85222e';g.lineWidth=4;g.setLineDash([8,7]);g.beginPath();g.moveTo(mx,my);g.lineTo(tx,ty);g.stroke();g.restore();
   label(g,mx,my-121,fromTop?'➤ ➤':'➤');ring(g,tx,ty,59,k)
  }
  const rush=clamp((u-2200)/200,0,1);
  if(rush&&zone){
   const dash={mode:s.mode,n:s.n,wide:true,x:mx,y:my};
   steer(dash,(tx-mx)*rush,(ty-my)*rush);mx=dash.x;my=dash.y
  }else if(rush){mx+=(tx-mx)*rush;my+=(ty-my)*rush}
 }
 if(warn&&f===2)ring(g,...landing,90,k,true);
 if(warn&&f===3)ring(g,mx,my,89,k);
 if((f===2||f===3)&&u>=start+p&&u<start+p+225){
  const [xx,yy]=f===2?landing:[mx,my],power=(u-start-p)/225;
  g.save();g.translate(xx,yy);g.scale(1,.78);g.globalAlpha=1-power;
  for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.fillStyle=f===2?'#d5fbff':'#ffe085';g.beginPath();g.moveTo(-6,17);g.lineTo(0,63+power*25);g.lineTo(6,17);g.fill()}g.restore()
 }
 if(zone){
  if(wave<.32)rising(g,a,s,s.wave.leader.site,t,wave/.32);
  else enemies.push([mx,my,0]);
  const cover=clamp((u-40)/1280,0,1);
  if(cover<.32)rising(g,a,s,s.wave.guard.site,t,cover/.32);
  else enemies.push([...wavePosition(s.n,s.wave.guard,cover),1])
 }else enemies.push([mx,my,0]);
 if(!zone)for(let j=0;j<5;j++){
  const u=(j+.5)*w;
  if(Math.abs(u-cx)<w){
   for(const slot of [[u-130*dx,337,2],[u+87*dx,745,1]]){
    const [px,py]=slot;
    if(hasRelief(s)&&formations(s.n).some(o=>Math.abs(px-o.x)<o.r+60))continue;
    if(Math.hypot(px-mx,py-my)>90)enemies.push(slot)
   }
  }
 }
 group.push([s.job,x,y,show?112:138,s.face||1]);
 if(show)for(const [i,X,Y] of teamSlots(s,cx,lineY)){
  const j=(s.job+i)%6;group.push([j,X,Y,105,i===3?-1:1])
 }
 const list=[];
 for(const [xx,yy,i] of enemies)list.push([yy,()=>beast(g,a,f,xx,yy,t,warn&&i===0,i,low)]);
 group.forEach(([job,xx,yy,z,face],i)=>{
  list.push([yy,()=>actor(g,a,job,xx,yy,z,s.steps??t,moving,face,(t+i*322)%1640)]);
  if(show)marks.push(()=>label(g,xx,yy-z*.9-10,i?'队友 '+i:'我',i?'#d1faff':'#ffe197',14));
 });
 list.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());marks.forEach(draw=>draw())
}
function stage(g,a,s,t=0){
 secureFeet(s);
 const w=viewport(s),pass=isPass(s),n=pass?6:s.n,gateView=s.mode==='gate',wide=s.wide&&loc(s.n)>=0&&['field','party','bare'].includes(s.mode);
 const full=wide||gateView,world=full?w*5:w,cam=gateView?world-w:wide?camera(s.x,w):0;
 const x=wide?s.x:270,y=pass?bridgeY[s.n===6?2:s.n]:wide?s.y:523;
 const scale=g.canvas.width/w,pad=Math.max(0,(g.canvas.height/scale-960)/2);
 g.setTransform(scale,0,0,scale,0,0);
 if(pad>1){
  g.fillStyle='#11252a';g.fillRect(0,0,w,960+pad*2);
  const bottom=pad+960;
  if(full){
   // 长屏在底部保留独立的五屏位置条，避免左右路口被居中裁切。
   const u=gateView?5*w-portals[n][1]:x;
   g.fillStyle='#62847b';g.fillRect(60,bottom+30,420,3);
   for(let i=0;i<=4;i++)ellipse(g,60+i*105,bottom+31,5,5,'#95b1aa');
   ellipse(g,60+420*u/(5*w),bottom+31,9,9,'#ffde91');
   label(g,60,bottom+64,'入口');label(g,480,bottom+64,'出口');
   label(g,270,bottom+64,title(n),'#d8e7e4',18)
  }else label(g,270,bottom+50,pass?'回晨曦谷    ←     石桥     →    进入战场':'晨曦谷   ·   安全乡');
 }
 g.save();g.translate(-cam,pad);g.beginPath();g.rect(cam,0,w,960);g.clip();
 // 统一五屏宽度。原画比例的小数差异只在纵向居中处理。
 const bh=world*a.bg.height/a.bg.width;
 g.drawImage(a.bg,0,(960-Math.max(960,bh))/2,world,Math.max(960,bh));
 if(s.quality==='normal'&&s.mode!=='party'&&s.mode!=='bare'&&s.mode!=='gate'&&!(s.ore&&n===3)){
  g.save();g.globalAlpha=s.walk?.45:1;
  if(wide)g.translate(world*.185,0);dust(g,n,t);g.restore()
 }
 if(a.land&&hasRelief(s))drawRelief(g,a,n,cam,w);
 if(s.overlay&&!wide){
  if(full||pass)markHorizontal(g,s.n===6?2:s.n,pass,gateView&&!s.gate,hasRelief(s),s.alt);
  else markHome(g)
 }
 if(s.ore&&loc(n)>=0&&['field','party'].includes(s.mode)){
  const slots=hasRelief(s)?oreSlots(n):[[.184,420],[.344,732],[.661,418],[.823,714]];
  slots.forEach(([u,v],i)=>mine(g,a,loc(n),i%2,u*(wide?world:540),v))
 }
 if(s.mode==='field'&&hasRelief(s))denPatrol(g,a,s,t,cam,w);
 if(s.mode==='party')encounter(g,a,s,t,x,y,wide?cam:(540-w)/2,w,s.walk);
 else if(gateView){g.save();g.translate(cam,0);gate(g,a,s.gate,t,n);g.restore()}
 else if(s.mode==='shop')workshop(g,a,s.shop);
 else if(s.mode!=='bare'){
  if(pass&&s.walk){
   const phase=t*Math.PI/3300;
   actor(g,a,s.job,270-214*Math.cos(phase),y,132,t,true,Math.sin(phase)>=0?1:-1)
  }else if(!wide&&s.walk){
   const phase=t*Math.PI/3000,yy=183+(1-Math.cos(phase))*255;
   const [xx,r]=homeAt(yy);
   actor(g,a,s.job,xx+(s.lane||0)*r*.65,yy,132,t,true,Math.sin(phase)>0?-1:1)
  }else actor(g,a,s.job,x,y,139,s.steps??t,!!s.walk,s.face||1)
 }
 if(wide&&a.fg&&s.quality!=='low'){
  const px=world*[.26,.612,.923][bearing(n)],d=186,h=d*a.fg.height/a.fg.width;
  if(px>=cam-d&&px<=cam+w+d){
   shadow(g,px,955,d*.38);
   g.drawImage(a.fg,px-d/2,974-h,d,h)
  }
 }
 g.restore();return cam
}
