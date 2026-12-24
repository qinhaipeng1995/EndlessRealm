// 固定分镜和采样轨迹，仅供审稿，无战斗循环、游戏接口或存档读写。
const $=s=>document.querySelector(s), cv=$('canvas'), c=cv.getContext('2d');
c.scale(2,2);
const img={}, pi=Math.PI, green='#143e37ed', cream='#fffae7', lime='#d7fb76';
let tab=2,choice=0,hero=2,t=1060,playing=false,prev=0,frame=0,w=21,mode='step';
const slider=$('input'), play=$('#play');
const clamp=n=>Math.max(0,Math.min(1,n));
function rect(x,y,a,b,r,fill,stroke,weight=1){
 c.beginPath(); c.roundRect(x,y,a,b,r); paint(fill,stroke,weight);
}
function paint(fill,stroke,n){
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=n;c.stroke()}
}
function oval(x,y,a,b,fill,stroke,width=1,angle=0){
 c.beginPath();c.ellipse(x,y,a,b,angle,0,pi*2);paint(fill,stroke,width);
}
function label(s,x,y,size=14,col=cream,side='center',outline=0){
 c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.textAlign=side;c.textBaseline='middle';
 if(outline){c.strokeStyle='#193638';c.lineWidth=outline;c.lineJoin='round';c.strokeText(s,x,y)}
 c.fillStyle=col;c.fillText(s,x,y);
}
function stroke(pts,col,size,dash=[]){
 c.beginPath();c.setLineDash(dash);pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.lineWidth=size;c.stroke();c.setLineDash([]);
}
function sprite(id,cols,rows,i,x,y,size,flip=false){
 const m=img[id],a=m.width/cols,b=m.height/rows;
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);
 c.drawImage(m,i%cols*a,Math.floor(i/cols)*b,a,b,-size/2,-size/2,size,size);c.restore();
}
function shadow(x,y,r){oval(x,y,r,r*.32,'#17332942')}
function mob(id,x,y,size=50){
 shadow(x,y+size*.37,size*.38);
 if(id==='bean'||id==='bat')sprite('ranged',2,1,+(id==='bat'),x,y,size);
 else if(id==='jelly')sprite('jelly_faces',3,1,0,x,y,size);
 else sprite('creatures',3,2,id,x,y,size);
}
function character(x,y,size=94,walk=false,flip=true){
 shadow(x,y,size*.26);
 sprite(walk?'hero_moves':'hero_states',walk?4:3,2,walk?Math.floor(t/92)%4:0,x,y-size*.41,size,flip);
}
function grad(x,y,r,a,b){const h=c.createRadialGradient(x-r*.2,y-r*.38,r*.05,x,y,r);h.addColorStop(0,a);h.addColorStop(1,b);return h}
function bottle(x,y,s,turn=0){
 c.save();c.translate(x,y);c.rotate(turn);c.scale(s,s);
 rect(-4,-15,8,8,1,'#df995c','#61305b',1.4);
 rect(-5,-11,10,9,2,'#e9fbba','#51345c',1.5);
 oval(0,1,10,10,'#d6ffd9','#51345c',1.6);
 oval(0,2,8,7,grad(0,2,8,'#d5ff49','#129842'));
 oval(0,-1,7.5,2,'#e5ff58');
 oval(-4,-3,2,3,'#fff');oval(3,4,1,1,'white');c.restore();
}
function poisoner(x,y,held=true){
 c.save();c.translate(x,y);shadow(0,28,31);
 for(const d of [-1,1]) oval(12*d,23,9,7,'#593776','#3b315f',1.5);
 oval(0,3,26,24,grad(0,3,27,'#f7e5ff','#8046ad'),'#513364',1.8);
 oval(0,7,20,15,grad(0,7,21,'#fffce0','#debde0'));
 for(const d of [-1,1]){
  oval(d*8,4,3.3,5,'#411847');oval(d*8-1,2,1,1,'white');
  oval(d*14,10,4,2.5,'#f793a8');oval(d*24,13,6.5,8,'#a36bce','#63398c',1);
 }
 stroke([[-3,11],[0,13],[3,11]],'#572343',1.6);
 oval(0,-13,33,13,'#67409a','#443172',2);
 oval(-1,-19,31,18,grad(-1,-20,30,'#e6a5ff','#7a43be'),'#613692',1.5);
 for(const [u,v,r] of [[-16,-24,6],[3,-16,4],[18,-22,5],[-22,-14,2]]){
  oval(u,v,r,r*.76,'#e8ffc2');oval(u-1,v-1,r*.6,r*.44,'#fbffdf');
 }
 oval(-8,-36,11,4,'#86ca32','#4d7735',1,.56);oval(6,-38,10,4,'#c0e844','#4d7735',1,-.7);
 if(held)bottle(29,7,1.18,.24);c.restore();
}
function badge(text,x,y,width,fill=green,color=cream){
 rect(x-width/2,y-15,width,30,15,fill);label(text,x,y,14,color);
}
function hud(stats,hp,level,wave){
 rect(12,29,154,51,22,'#142f40e8');
 oval(38,54,22,22,'#cae4c7','#fff6cb',2);c.save();c.clip();
 sprite('hero_states',3,2,0,39,71,87,true);c.restore();
 label('Lv.'+level,68,44,12,'white','left');label(hp+'/'+stats.max,158,44,11.5,'white','right');
 rect(68,56,88,9,4,'#0b2528');rect(69,57,86*hp/stats.max,7,3,'#99f478');
 rect(69,69,67,3,2,'#59d5ce');
 rect(173,29,155,51,21,'#142f40e8');label('晨曦谷 · 第 '+wave+' 波',250,48,15);
 rect(190,62,120,4,2,'#173538');rect(190,62,88,4,2,'#63d7cb');
 oval(354,54,21,21,'#142f40e8');for(const d of [-1,1])rect(352+d*4,46,4,16,2,'white');
 oval(72,631,49,49,'#24363830','#ffffffbd',2);oval(72,631,21,21,'#ffffff9e');
}
function caption(title,sub){
 rect(23,677,344,59,18,green);label(title,195,696,16,cream);label(sub,195,718,12,'#b6e8d0');
}
function field(){
 c.drawImage(img.meadow,-14,-14,422,782);
 mob('jelly',56,468,49);mob(0,319,536,49);mob(1,87,558,59);
}
const bridgeNames=['公共版','宽桥＋到达距离','再加本岸引导'];
function bridge(){
 const p=study.paths[choice],f=t/250,i=Math.floor(f),a=p.frames[i],b=p.frames[Math.min(i+1,60)];
 c.drawImage(img.turf,0,0,760,760);
 c.save();c.translate(267,308);c.scale(.67,.67);
 const path=[...p.river.map((x,j)=>[x,j*5-200])];path.unshift([path[0][0],-480]);path.push([path.at(-1)[0],700]);
 for(const [r,col] of [[44,'#90b755'],[40,'#efd49a'],[36,'#2dadaa'],[29,'#56cbc6'],[22,'#6cd5d1']]){
  c.beginPath();for(const [x,y] of path)c.lineTo(x-r,y);
  for(const [x,y] of [...path].reverse())c.lineTo(x+r,y);
  c.closePath();paint(col);
 }
 path.forEach(([x,y],j)=>{if(j%6===2)stroke([[x-6,y],[x+2,y+1],[x+6,y-1]],'#bcfff4',2)});
 c.save();c.rotate(Math.atan(-.26));
 const half=choice?65:37;
 rect(-84,-half,168,half*2,4,'#a9805b','#956b46',4);c.clip();
 for(let r=-5;r<=5;r++)for(let j=-4;j<4;j++){
  const x=j*33+r%2*16,y=r*18;
  rect(x,y,32,17,3,'#cbab83');rect(x,y,32,15,3,Math.abs(j+r)%2?'#fbefd9':'#f0dfc3');
 }
 c.restore();
 if(choice===2){c.setLineDash([7,5]);oval(-70,18,29,29,'#ffffef50','#12674d',3);c.setLineDash([])}
 c.setLineDash([6,6]);oval(0,-28,60,60,'#eac16928','#d37832',2.3);c.setLineDash([]);
 const queue=Array.from({length:24},(_,j)=>{
  const k=3+j*2,at=n=>a[n]+(b[n]-a[n])*(f-i);
  return {j,x:at(k),y:at(k+1)};
 }).sort((v,u)=>v.y-u.y);
 for(const {j,x,y} of queue){
  mob([1,'jelly',0,'jelly'][j%4],x,y-9,j===4?60:j%4===0?47:38);
  if(j===4)rect(x-15,y-41,30,4,2,'#fbd858','#805032');
 }
 character(0,0,90);
 c.restore();
 rect(17,24,356,76,20,green);label('第 11 波　·　'+bridgeNames[choice],195,49,18);
 label('24 只混编　 /　桥心定点　 /　'+(t/1000).toFixed(2)+' 秒',195,77,13,'#d4ecd7');
 badge('桥心守点',270,155,106);
 rect(20,529,350,86,20,'#fffef3ee');
 ['靠近过','起手过','可扣血次数'].forEach((s,j)=>{
  label(s,78+j*116,554,13,'#3a6a59');label(''+a[j],78+j*116,585,25,'#145849');
 });
 caption('橙色虚线圈内距目标不超过 60','前两项按不同怪物计数，末项按受击保护计数');
 return '已尝试出手 '+a[1]+' 只，最近距离进入 60 以内的有 '+a[0]+' 只。';
}
function pool(x,y){
 c.save();c.translate(x,y);
 oval(0,0,46,46,'#51347791','#3f2b61',4);
 oval(0,0,45,45,grad(0,0,46,'#925caa99','#583680ce'),'#e7f98f',2.3);
 for(let i=0;i<11;i++){
  const a=i*2.4, d=30+(i%3)*4;
  oval(Math.cos(a)*d,Math.sin(a)*d,4+i%3,3,'#92c93ada','#d6ff78',1.3);
 }
 for(let i=0;i<14;i++){
  const f=(t/1100+i*.337)%1,x=Math.cos(i*2.2)*(40-i%4*4),y=Math.sin(i*2.2)*35-f*20;
  c.globalAlpha=1-f;oval(x,y,2+i%3,2+i%3,'#b6ed4b','#f4ffbc',1.5);
 }
 c.restore();
}
function scene(){
 const preview=tab===2, cancel=preview&&choice===2&&t>=600,quick=preview&&choice===1;
 const exit=quick?350:!preview&&choice===1?4450:Infinity;
 const leave=Math.min(exit+300,7350), move=clamp((t-exit)/670),x=187+move*105,y=403;
 const thrown=!cancel&&t>=1350,active=thrown&&t<7350;
 const count=thrown?Math.max(0,Math.min(6,Math.floor((Math.min(t,leave)-1350)/1000))):0;
 const stacks=Math.max(0,Math.min(count,5)-Math.floor(Math.max(0,t-leave)/1000));
 const gear=study.gear[hero], cost=gear.ticks.slice(0,count).reduce((n,v)=>n+v,0);
 field();
 if(!cancel){
  if(!thrown){
   oval(187,y,46,46,'#c0475359','#913138',3.5);oval(187,y,44,44,null,'#ffb566',1.5);
   c.beginPath();c.arc(187,y,50,-pi/2,-pi/2+pi*2*t/1350);paint(null,'#fff19b',4);
   for(let i=0;i<4;i++){const a=i*pi/2;stroke([[187+Math.cos(a)*53,y+Math.sin(a)*53],[187+Math.cos(a)*59,y+Math.sin(a)*59]],'#fff2a7',3)}
   stroke([[251,y],[300,y]],'#fff8c2',4,[7,6]);stroke([[291,y-7],[302,y],[291,y+7]],'#fff8c2',4);
  }
  if(active)pool(187,y);
  poisoner(73,257,t<800);badge('毒菇投手',74,183,95);
  if(t>=800&&t<1350){
   const arc=u=>[95+92*u,248+155*u-370*u*(1-u)],v=(t-800)/550;
   stroke(Array.from({length:21},(_,j)=>arc(j/20)),'#fffcc3c4',2,[3,6]);bottle(...arc(v),1.35,v*5);
  }
 }else badge('出手已打断',88,241,114);
 character(x,y,94,move>0&&move<1,move===0);
 if(count&&t<1350+count*1000+550)label('−'+gear.ticks[count-1],x+44,y-96,22,lime,'center',4);
 hud(gear,gear.max-cost,[12,24,36,24][hero],21);
 if(stacks){
  rect(14,88,200,36,16,'#402958ed','#eac1ff',1);
  bottle(33,106,.79,-.28);
  label('中毒 '+stacks+' 层',50,106,14,lime,'left');
  label('回复 −'+10*stacks+'%',137,106,13);
  for(let i=0;i<5;i++)rect(23+27*i,129,23,5,2,i<stacks?lime:'#3c344ca1','#43294f',.7);
 }
 if(active)badge('毒池  '+((7350-t)/1000).toFixed(1)+' 秒',187,479,113,'#3d2757ec',lime);
 const status=cancel?'投手倒下，预警撤销':quick&&t>=leave?'已躲开落点':!thrown?'毒瓶将落下，走出红圈':t>=7350?'毒池已散':t>=leave?'已离开毒池':count?'中毒 '+stacks+' 层，快离开紫圈':'毒瓶落地，尚未扣血';
 caption(status,!thrown&&!cancel?'起手锁定落点，红圈不追人':stacks&&t>=leave?'现在不再掉血，每秒解除 1 层':stacks?'每秒最多加 1 层，至多 5 层':'未中毒时回复正常');
 return status+'。当前累计毒伤 '+cost+' 点，当前回复效率 '+(100-stacks*10)+'%。';
}

function rows(){
 return study.rows.filter(r=>r.profile===hero&&r.w===w&&r.mode===mode);
}
function wave(){
 const list=rows(),r=list[choice],stats=study.gear[hero],adjust=choice===3||choice===2;
 field();character(183,397);mob('bean',55,262,55);mob('bat',300,279,62);
 if(adjust&&w>=11){mob('bean',312,455,50);if(w>=16)mob('bat',180,191,56)}
 stroke([[80,279],[151,344]],'#fffdc8',3,[6,7]);oval(116,311,7,7,'#88bb2c','#feffc4',2);
 hud(stats,stats.max,[12,24,36,24][hero],w);
 badge('普通波  /  '+['公共版','仅加攻击','仅调远程','攻击＋远程'][choice],195,122,205);
 rect(27,474,336,112,18,'#fffef3f2');
 label('30 秒后平均生命',195,497,14,'#395748');
 const old=list[0];
 for(const [j,q] of [old,r].entries()){
  const y=528+j*30;
  label(j?'所选':'现版',61,y,13,'#295649');rect(90,y-5,179,10,5,'#dfdfca');
  if(q.hp>0)rect(90,y-5,179*q.hp/stats.max,10,5,j?'#0d8872':'#9db6a0');
  label(q.hp.toFixed(1),335,y,15,'#164f45','right');
 }
 const limit=adjust?(w<11?5:w<16?6:w<21?7:8):5;
 caption('远程替换门槛 '+limit+' 只　·　最多同时蓄力 2 只','战场站位示意，数值为六个种子均值，不含毒池');
 return '平均受到 '+r.hits+' 次伤害，来自远程与水灵的有 '+r.rangedHits+' 次。';
}
function render(){
 const status=tab===0?wave():tab===1?bridge():scene();
 $('#readout').textContent=status;
 slider.value=t;$('output').textContent=(t/1000).toFixed(2)+' s';
}
function pause(){playing=false;cancelAnimationFrame(frame);play.textContent='播放'}
function seek(v){pause();t=v;render()}
function loop(stamp){
 if(!playing)return;
 t=Math.min(+slider.max,t+Math.min(100,stamp-prev));prev=stamp;render();
 if(t>=+slider.max)pause();else frame=requestAnimationFrame(loop);
}
play.onclick=()=>{
 if(playing){pause();return}
 if(t>=+slider.max)t=0;
 playing=true;prev=performance.now();play.textContent='暂停';frame=requestAnimationFrame(loop);
};
slider.oninput=()=>seek(+slider.value);
function group(el,names,index,fn){
 $(el).replaceChildren(...names.map((s,j)=>{
  const b=document.createElement('button');b.textContent=s;
  if(index!==-1)b.setAttribute('aria-pressed',index===j);
  b.onclick=()=>fn(j);return b;
 }));
}
function select(el,name,values,active,fn){
 const sel=document.createElement('select');sel.setAttribute('aria-label',name);
 for(const [key,val] of values){const op=document.createElement('option');op.value=key;op.textContent=val;op.selected=key===active;sel.append(op)}
 sel.onchange=()=>fn(sel.value);$(el).append(sel);
}
function facts(stats,bars,note){
 $('.facts').innerHTML=stats.map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('');
 $('#bars').innerHTML=bars.map(([s,v,ratio,col])=>'<div class="line"><b>'+s+'</b><div class="track"><i style="width:'+100*clamp(ratio)+'%;background:'+col+'"></i></div><em>'+v+'</em></div>').join('');
 $('#notes').textContent=note;
}
const titles=['给走位留出收益','让后排走到桥头','看清落点，再躲毒瓶','站得越久，回复越少'];
const intros=[
 '选一套装备和一种走法，对比怪物加攻、增加远程和两者合用时，30 秒内的掉血与回复。',
 '同一批怪从下游追向桥心。切换三种寻路条件，观察有多少只真正接近了玩家。',
 '毒菇投手在脚下标出红圈，0.8 秒后出手，瓶子再飞 0.55 秒。预警期间移动就能躲开。',
 '踏入毒池每满一秒加一层。离开立即停伤，身上的毒每秒退一层。重叠毒池只计一份。'
];
const notes=[
 '取各波单独开局，最多模拟 30 秒，倒地即止。固定装备与技能，不开觉醒。小步指每 6 秒横移 0.25 秒，绕圈采用恒定转向输入。只提供跑过的波数。',
 '画面为种子 2026 的一条轨迹，每 250 毫秒采样。每次出招或靠近只计入该怪第一次。固定玩家无反击，受击计数仅估算 720 毫秒保护。完整样本包含 4 座桥、6 个种子和两个方向。',
 '只要场上没有可走的安全出口，就延后投毒。桥和唯一窄路保持畅通。投手在瓶子离手前被击杀可取消，离手后仍落在原地。',
 '第 5 层起继续掉血，最多降低 50% 回复。毒伤不减速、不打断、不触发连续震屏。这里仅按生命和防御计算毒伤，未叠加其他攻击和实际治疗。'
];
function refresh(){
 pause();
 $('h1').textContent=titles[tab];$('#serial').textContent='EB03-0'+(tab+1)+'   /   R1　'+['数值对照','寻路回放','投掷分镜','状态对照'][tab];
 $('#intro').textContent=intros[tab];$('#details').textContent=notes[tab];
 $('canvas').setAttribute('aria-label',titles[tab]+'。'+intros[tab]);
 $('nav').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===tab));
 $('.controls').hidden=!tab;$('#steps').hidden=!tab;
 slider.max=[0,15000,3050,12400][tab];
 $('#extra').replaceChildren();
 const opts=[['现版','仅加攻','仅调远程','两项一起'],bridgeNames,['原地停留','立即躲开','抬手击杀'],['站满 6 秒','三层撤出']][tab];
 group('#options',opts,choice,j=>{choice=j;refresh()});
 const g=study.gear[hero];
 if(!tab){
  select('#extra','职业',study.gear.map((q,j)=>[j,q.name]),hero,v=>{hero=+v;w=[11,21,21,21][hero];refresh()});
  select('#extra','波数',study.rows.filter(r=>r.profile===hero&&r.mode==='still'&&r.plan==='old').map(r=>[r.w,'第 '+r.w+' 波']),w,v=>{w=+v;refresh()});
  select('#extra','走位方式',[['still','站定'],['step','小步'],['orbit','绕圈']],mode,v=>{mode=v;refresh()});
  const list=rows(),r=list[choice];
  facts([['总扣血',r.impact],['实际回复',r.healed],['倒地局数',r.deaths+' / 6']],
   list.map((q,j)=>[opts[j],q.hp.toFixed(1),q.hp/g.max,j===choice?'#0a8067':'#afc8b7']),
   '横条为平均剩余生命。初始生命 '+g.max+'，防御 '+g.def+'。替换只用普通果冻和跳跳的名额，仍受存量和候场影响。');
 }else if(tab===1){
  facts([['每组怪物','24'],['平均靠近',[7.4,9.5,12.3][choice]],['平均起手',[3.9,5.2,7][choice]]],
   [185,250,336].map((v,j)=>[['公共版','宽桥','加引导'][j],v,v/1152,j===choice?'#0a8067':'#afc8b7']),
   '横条为 48 组共 1,152 只怪里，15 秒内起手过的数量。引导组在开始时给每只怪一个本岸桥头目标，尚未模拟动态分流。');
  group('#steps',['出发','第 3 秒','第 6 秒','第 15 秒'],-1,j=>seek([0,3000,6000,15000][j]));
 }else if(tab===2){
  facts([['锁定到落地','1.35 秒'],['半径','46'],['持续','6 秒']],[],
   '不追踪，不在落地瞬间扣血。出手前击杀可取消。圈内满 1 秒才结算首跳。');
  group('#steps',['锁定','抛出','落地','首次结算'],-1,j=>seek([420,1060,1480,2410][j]));
 }else{
  group('#extra',study.gear.map(s=>s.name),hero,j=>{hero=j;refresh()});
  const k=choice?3:6,d=g.ticks.slice(0,k).reduce((v,a)=>a+v,0);
  facts([['初始生命',g.max],[choice?'3 秒总毒伤':'6 秒总毒伤',d],['最高减疗',choice?'30%':'50%']],
   g.ticks.slice(0,k).map((v,j)=>['第 '+(j+1)+' 秒','−'+v,v/10,'#8451a6']),
   '按防御 '+g.def+' 试算，一次毒池最多损失 '+(d*100/g.max).toFixed(1)+'% 生命。减疗仅影响战斗回复，保留复活与救援。');
  group('#steps',['一层','三层','第 5 秒','离池','消退完毕'],-1,j=>seek([2460,4460,6450,choice?5100:7500,choice?7850:12400][j]));
 }
 render();
}
function choose(j){
 tab=j;choice=j===0?3:j===1?2:0;t=[0,6000,1060,6450][j];hero=j===0?1:2;mode='step';w=21;refresh();
}
Promise.all(['turf','meadow','jelly_faces','creatures','hero_states','hero_moves','ranged'].map(async name=>{
 const m=img[name]=new Image();m.src='../client/assets/'+name+'.webp';await m.decode();
})).then(()=>{
 $('nav').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>choose(j));
 choose(2);document.body.dataset.ready=1;
}).catch(e=>{$('#intro').textContent='资源加载失败，请从原项目目录打开。';console.error(e)});
