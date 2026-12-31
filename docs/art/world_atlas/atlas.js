'use strict';
const $=id=>document.getElementById(id),screenEl=$('screen'),canvas=screenEl.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false});
const fire=(id,on)=>$(id).setAttribute('aria-pressed',String(!!on));
function button(text,click,on){const b=document.createElement('button');b.textContent=text;b.onclick=click;if(on!==undefined)b.setAttribute('aria-pressed',String(on));return b}
const link=(file,label)=>'<a target="_blank" rel="noopener" href="'+file+'">'+label+' ↗</a>';
const shops=['商人货架','分解台','强化台','锻造炉'];
const s={n:2,mode:'field',wide:true,alt:false,tall:false,x:272,y:roadY(2),face:1,job:0,steps:0,walk:false,ore:false,overlay:false,quality:matchMedia('(prefers-reduced-motion:reduce)').matches?'weak':'normal',gate:0,shop:0,lane:0};
let active='live',assets=null,revision=0,t=1820,before=0,auto=false,dir=1,drag=null,paused=false,hd=false,style='print',hold=0;
const down=new Set();
const modes=()=>['field','party','bare'].includes(s.mode)&&s.wide&&loc(s.n)>=0;
const changing=()=>s.mode==='gate'||s.mode==='shop'||s.mode==='entry';
const idFor=()=>s.mode==='entry'?entryFile(s.n):loc(s.n)>=0?fieldFile(s.n):num(s.n);
const buttons=(id,arr,cur,action)=>$(id).replaceChildren(...arr.map((label,i)=>button(label,()=>action(i),cur===i)));
function position(progress){
 const w=viewport(s);s.x=clamp(progress*5*w,65,5*w-65);s.y=laneY(s,s.x);resetWalk();paint()
}
function resetWalk(){s.den=0;s.wave=null;if($('dens'))$('dens').value='0';s.blocked="";dir=1;s.walk=false;auto=false;down.clear();drag=null;$('touch').style.display='none';fire('auto',false)}
function setMode(mode,wide=false,n=s.n){
 wide=loc(n)>=0&&['field','party','bare'].includes(mode);
 resetWalk();const was=s.n,prev=modes(),bare=s.mode==='bare';s.n=n;s.wide=wide;s.mode=mode;t=1820;hold=0;
 if(was!==n||!prev)s.alt=false;
 if(wide&&(was!==n||!prev))s.x=viewport(s)*.5;
 if(!wide||!prev||was!==n){s.y=wide?roadY(n):523;s.face=1}
 if(wide)s.overlay=false;
 if(wide&&mode==='party'&&hasRelief(s)){s.x=regions[n].mid;s.y=regions[n].fightY}
 else if(wide)s.y=bare?laneY(s,s.x):clamp(s.y,...laneBounds(s,s.x));
 if(mode==='gate'&&loc(n)<0)s.n=2;
 if(mode==='shop')s.n=1;
 if(active!=='live'){activate('live');window.scrollTo(0,0)}
 reload()
}
function list(){return modes()||s.mode==='entry'?matrix.flat():[1,6]}
function step(direction){
 if(s.mode==='gate'||s.mode==='shop'){const k=s.mode;s[k]=(s[k]+direction+4)%4;hold=0;reload();return}
 const all=list(),n=all[(all.indexOf(s.n)+direction+all.length)%all.length];
 setMode(s.mode,s.wide,n)
}
function watchDen(i){
 const p=spawnSites(s.n)[i-1];
 if(s.mode!=='field')setMode('field',true,s.n);
 resetWalk();paused=false;t=0;s.den=i;s.cast=null;
 const [lo,hi]=intervalAt(p.x,s.n,p.end),z=detourY(s.n,p.x,false);
 s.alt=z<lo||z>hi;
 s.x=p.x+(p.x>2200?-125:125);s.y=laneY(s,s.x);s.face=p.x<s.x?-1:1;
 describe();mapTerrain();paint()
}
function describe(){
 const wide=modes(),n=s.n,f=loc(n),entry=s.mode==='entry',gate=s.mode==='gate',shop=s.mode==='shop',bare=s.mode==='bare',party=s.mode==='party';
 $('where').textContent=gate?gateNotes[s.gate][1]:shop?shops[s.shop]:entry?'前往'+title(n):title(n);
 $('sub').textContent=(gate?gateNotes[s.gate][0]:entry?'06 / '+num(n):num(n))+'　·　'+(wide?'五屏战场':entry?'衔接区':shop?'晨曦谷':gate?'战斗区出口':'竖屏概念稿')+'　/　'+(n===1?'R1':wide?'R9':'R3');
 $('tip').textContent=hasRelief(s)?'点小地图定位，拖动或用方向键移动。青框为四人空地，橙色编号为出怪口。':wide?'拖动画面或按方向键移动，点小地图可定位。选「自动往返」走完全程。':gate?'第 5 屏右侧出口。依次查看解锁和集合。':entry?'向左过桥回晨曦谷，向右沿石路进入战斗区。':shop?'设施单独展示，预留出生点和桥面。':'切换行走，沿推荐路线往返。';
 $('mapArea').hidden=!wide;
 $('region').hidden=gate||shop;
 $('region').replaceChildren(...list().map(k=>new Option(num(k)+'  '+title(k),k,false,k===n)));
 $('job').hidden=bare||gate||shop;
 $('quality').value=s.quality;$('job').value=String(s.job);
 $('auto').hidden=gate||shop||bare;
 $('auto').textContent=wide?'自动往返':'沿路行走';
 $('zone').hidden=shop||wide;$('ores').hidden=changing()||bare||f<0;
 $('layers').hidden=!wide||bare||s.quality==='low';fire('layers',s.layers);
 fire('auto',auto);fire('ores',s.ore);fire('zone',s.overlay);fire('long',s.tall);fire('pause',paused);
 $('pause').textContent=paused?'继续':'暂停';
 screenEl.classList.toggle('tall',s.tall);
 const pick=f>=0?[['五屏战场','field',true],['四人同屏','party',true],['空场','bare',true],['衔接入口','entry',false]]:[['单人','field',false],['空场','bare',false]];
 if(n===1)pick.push(['家园设施','shop',false]);
 if(n===6||wide)pick.push(['右侧关口','gate',false]);
 if(gate)pick.splice(0,pick.length,['门与集合','gate',false],['五屏战场','field',true],['衔接入口','entry',false]);
 $('modes').replaceChildren(...pick.map(([k,m,w])=>button(k,()=>setMode(m,w),s.mode===m&&w===s.wide)));
 $('entries').replaceChildren();
 if(hasRelief(s)){
  const level=regions[n];
  const controls=[button('定位四人空地',()=>{resetWalk();s.x=level.mid;s.y=level.fightY;s.cast=null;paint()})];
  if(level.alt)controls.push(button(s.alt?'切回主路':'试走岔路',()=>{
   s.alt=!s.alt;position(0);s.face=1;paused=false;auto=true;mapTerrain();describe();paint()
  }));
  const dens=document.createElement('select');dens.id='dens';dens.setAttribute('aria-label','定位出怪口');
  dens.add(new Option('查看出怪口','0'));
  for(const p of spawnSites(n))dens.add(new Option(p.idx+' 号 · '+(p.north?'洞口':'地穴'),p.idx));
  dens.value=String(s.den||0);
  dens.onchange=()=>{if(+dens.value)watchDen(+dens.value);else{resetWalk();describe();paint()}};
  $('entries').replaceChildren(...controls,dens)
 }
 if(gate)buttons('entries',['关门','开门','等待 3/4','到齐 4/4'],s.gate,i=>{s.gate=i;hold=0;describe();paint()});
 if(shop)buttons('entries',shops,s.shop,i=>{s.shop=i;describe();paint()});
 if(entry)buttons('entries',['回到晨曦谷','进入战斗区'],null,i=>i?setMode('field',true):setMode('field',false,1));
 if(n===1&&s.mode==='field')buttons('entries',['桥左','桥中','桥右','前往衔接区'],s.lane+1,i=>{if(i===3)setMode('entry',false,2);else{s.lane=i-1;auto=true;paused=false;describe()}});
 let [head,copy,fx]=notes[n];
 if(gate){$('sub').textContent=title(n)+'　·　第 5 屏右侧　/　R3';head=gateNotes[s.gate][1];copy=gateNotes[s.gate][2];fx=s.gate===3?'短暂停留后进入衔接区。':''}
 if(shop){head=shops[s.shop];copy=['条纹布篷和木架映出货物，和储物棚区分。','破盾与锯子提示拆解。','金色镶座托住晶石，强化台保持冷光。','铁砧和砖炉一冷一热，便于远望。'][s.shop];fx=''}
 if(entry){head=notes[n][0];copy='桥和暖灯在左，右侧的地标预告下个战斗区。';fx=''}
 if(party){head=names[f];copy=cues[f];fx='战斗动作取自项目现有角色与地域怪，演示仅供美术检查。'}
 if(wide&&!party)copy='从第 1 屏左侧进入，沿开阔地向右走。第 5 屏右侧两盏路灯夹着出口。';
 if(hasRelief(s)){
  const l=regions[n];head=l.name;
  copy=party?'空地宽 '+(l.arena[1]-l.arena[0])+' 像素，可供四人展开。'+cues[f]:l.note;
  fx=l.alt?'小地图白线是当前路线，金色虚线是另一条路。':'拖动或用方向键沿路移动。'
 }
 if(s.den&&hasRelief(s)){
  head=s.den+' 号出怪口';copy='怪物从'+(s.den%2?'上方洞窟':'下方地穴')+'进入道路。';fx='选择其他编号切换位置，移动角色可继续跑图。'
 }
 if(s.overlay&&!shop)fx=hasRelief(s)?'青色是脚下可走范围，青框为四人空地，白线是自动路线，橙标指示出怪方向。':n===1?'绿色为过桥路线，棕色为景物范围。':'青色为通行建议，白色虚线从左侧入口指向右侧出口。';
 $('descrip').innerHTML='<b>'+head+'</b>'+copy+' '+(bare&&!s.overlay?'':fx);
 $('files').innerHTML=link(idFor()+'.png',wide?'全幅原画':'场景空景')+(wide?link('views/team'+num(n)+'.png','四人附图'):gate?link('views/06'+'abcd'[s.gate]+'.png','森林门态附图'):shop?link('workshops.png','透明素材'):link('views/'+idFor()+'.png','人物主图'))+(s.ore&&wide?link('ores.png','双矿图集'):'');
 if(wide)$('files').innerHTML+=link('walk.mp4','四区跑图')+link('spawns.jpg','六境出怪口')+link('terrain.jpg','地形全览')+link('relief.jpg','路线全览')+link('parts/index.html#map-'+num(n),'本图障碍');
}
function mapTerrain(){
 const c=$('reliefMap'),m=c.getContext('2d');
 m.setTransform(c.width/2700,0,0,c.height/960,0,0);m.clearRect(0,0,2700,960);
 if(!assets?.land||!hasRelief(s))return;
 drawRelief(m,assets,s.n);
 mapRoutes(m,s.n,s.alt)
}
async function reload(){
 secureFeet(s);const version=++revision;assets=null;hd=false;s.cast=null;s.wave=null;describe();
 $('load').hidden=false;$('load').textContent='载入画面…';
 canvas.width=s.tall?780:810;canvas.height=s.tall?1688:1440;
 $('map').style.aspectRatio=(5*viewport(s))+'/960';
 const path=idFor(),fallback='thumb/'+path+'.jpg';
 if(modes())$('strip').src=fallback;
 const commit=(a,high)=>{
  if(revision!==version||hd&&!high)return;
  assets=a;hd=high;$('load').hidden=true;
  if(modes())$('strip').src=high&&s.quality!=='low'?path+'.png':fallback;
  mapTerrain();paint()
 };
 const r={...s,ore:s.ore&&loc(s.n)>=0&&['party','field'].includes(s.mode)};
 const low=ready(r,true).then(a=>commit(a,false)).catch(()=>{});
 try{const a=await ready(r);commit(a,true)}
 catch(e){await low;if(revision!==version)return;
  if(!assets){$('load').textContent=e.message;$('load').hidden=false}
  else $('tip').textContent='高清原画未载入，已保留当前方向的轻量图。'}
}
function paint(){
 if(!assets||active!=='live')return;
 secureFeet(s);
 const cam=stage(g,assets,s,t),w=viewport(s);
 if(modes()){
  $('lens').style.left=cam/(w*5)*100+'%';
  $('dot').style.left=s.x/(w*5)*100+'%';$('dot').style.top=s.y/9.6+'%';
  const k=clamp(Math.floor(s.x/w),0,4);
  if($('map').getAttribute('aria-valuenow')!==String(k+1)){
   $('map').setAttribute('aria-valuenow',String(k+1));Array.from($('stops').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)))
  }
  $('badge').textContent=(k+1)+' / 5　'+(s.blocked|| (s.den?s.den+' 号出怪口':s.mode==='party'?'四人同屏':s.mode==='bare'?'空场':'镜头跟随'))
 }else $('badge').textContent=s.mode==='gate'?gateNotes[s.gate][0]+'　战斗区出口':s.mode==='shop'?shops[s.shop]:s.mode==='entry'?'衔接区':num(s.n)+'　'+title(s.n)
}
function play(time){
 requestAnimationFrame(play);
 if(document.hidden||!assets||active!=='live')return;
 const dt=Math.min(56,time-before);if(dt<(s.quality==='low'?32:13))return;before=time;
 if(paused){if(!down.size&&!drag)return;paused=false;describe()}
 t+=dt;
 const w=viewport(s),dx=dir*dt*.221;
 if(s.mode==='gate'&&s.gate===3&&(hold+=dt)>3500){s.gate=0;setMode('entry',false,s.n);return}
 if(modes()){
  secureFeet(s);const x=s.x,y=s.y;
  if(auto){s.blocked='';const prior=s.alt;followLane(s,dx);if(prior!==s.alt){mapTerrain();describe()}if(s.x>=5*w-65&&dir>0||s.x<=65&&dir<0)dir*=-1}
  else{
   const right=(a,b)=>Number(down.has(a)||down.has(b));
   const vx=drag?.x??right('ArrowRight','d')-right('ArrowLeft','a');
   const vy=drag?.y??right('ArrowDown','s')-right('ArrowUp','w');
   const scale=dt*.265/Math.max(1,Math.hypot(vx,vy));steer(s,vx*scale,vy*scale);
  }
  const length=Math.hypot(s.x-x,s.y-y);
  s.walk=length>.05;if(s.walk&&s.den){s.den=0;describe()}if(s.walk)s.steps+=length*3.8;
  if(Math.abs(s.x-x)>.03)s.face=s.x<x?-1:1;
 }else s.walk=auto;
 paint()
}
function onPointer(e){
 if(!drag||drag.id!==e.pointerId)return;
 const x=e.clientX-drag.ax,y=e.clientY-drag.ay,dist=Math.max(33,Math.hypot(x,y));drag.x=x/dist;drag.y=y/dist;
 $('touch').style.setProperty('--dx',43+drag.x*25+'px');$('touch').style.setProperty('--dy',43+drag.y*25+'px')
}
canvas.onpointerdown=e=>{
 if(!modes())return;resetWalk();canvas.setPointerCapture(e.pointerId);
 const r=canvas.getBoundingClientRect();
 drag={id:e.pointerId,ax:e.clientX,ay:e.clientY,x:0,y:0};Object.assign($('touch').style,{display:'block',left:(e.clientX-r.left)+'px',top:(e.clientY-r.top)+'px'});onPointer(e)
};
canvas.onpointermove=onPointer;
canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;$('touch').style.display='none'};
$('map').onpointerdown=e=>{$('map').setPointerCapture(e.pointerId);scrub(e)};
$('map').onpointermove=e=>{if($('map').hasPointerCapture(e.pointerId))scrub(e)};
function scrub(e){const r=$('map').getBoundingClientRect();position((e.clientX-r.left)/r.width)}
$('stops').replaceChildren(...[1,2,3,4,5].map(i=>button(i===1?'1 · 入口':i===5?'5 · 出口':'第 '+i+' 屏',()=>position((i-.5)/5))));
$('full').onclick=()=>{$('phone').classList.toggle('focus');$('full').textContent=$('phone').classList.contains('focus')?'×':'⛶';screenEl.focus()};
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){$('phone').classList.remove('focus');$('full').textContent='⛶';return}
 if(active!=='live'||!modes()||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return;
 if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','a','s','d','w'].includes(e.key)){
   e.preventDefault();if(auto)resetWalk();
   if(e.target===$('map')){position(s.x/viewport(s)/5+((e.key==='ArrowRight'||e.key==='ArrowUp')?.2:-.2));return}
   down.add(e.key)
 }
 if(/^[1-5]$/.test(e.key))position((Number(e.key)-.5)/5)
});
window.addEventListener('keyup',e=>down.delete(e.key));
window.onblur=()=>{down.clear();drag=null;$('touch').style.display='none'};
document.addEventListener('visibilitychange',()=>{before=performance.now();window.onblur()});
$('region').onchange=e=>setMode(s.mode,s.wide,+e.target.value);
$('job').replaceChildren(...cast.map((k,i)=>new Option(k,i)));
$('job').onchange=e=>{s.job=+e.target.value;paint()};
$('quality').onchange=e=>{s.quality=e.target.value;reload()};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('auto').onclick=()=>{s.den=0;auto=!auto;dir=s.x>=viewport(s)*5-67?-1:1;paused=false;describe()};
$('long').onclick=()=>{const q=s.x/viewport(s);s.tall=!s.tall;s.x=clamp(q*viewport(s),65,5*viewport(s)-65);reload()};
$('zone').onclick=()=>{if(modes())return;s.overlay=!s.overlay;mapTerrain();describe();paint()};
$('ores').onclick=()=>{s.ore=!s.ore;reload()};
$('layers').onclick=()=>{s.layers=!s.layers;reload()};
$('pause').onclick=()=>{paused=!paused;describe()};
$('mono').onclick=()=>fire('mono',$('live').classList.toggle('grey'));

let noNames=false,gray=false;
function activate(page){
 active=page;resetWalk();$('live').hidden=page!=='live';$('library').hidden=page==='live';
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.page===page)));
 if(page!=='live')library();else paint()
}
function library(){
 const album=$('album'),browse=$('browse'),roads=active==='roads',props=active==='props',pan=!roads&&!props&&style==='panorama';
 album.replaceChildren();browse.replaceChildren();album.className=[pan?'panorama':'',noNames?'hiddenText':'',gray?'grey':''].join(' ');
 $('hideNames').hidden=props;$('heading').textContent=props?'灯火与归途':roads?'从晨曦谷出发':pan?'十八区战场':'世界场景图鉴';
 $('subtitle').textContent=props?'04　/　共用设施与出口':roads?'03　/　六境 · 三向':'02　/　无尽荒境 · 场景概念';
 const chunk=(target,tag,body,cl='')=>{const el=document.createElement(tag);el.className=cl;el.innerHTML=body;target.append(el);return el};
 function group(text,items,objects=false){
  if(text)chunk(album,'h2',text,'printTitle');
  const line=chunk(album,'div','','group'+(objects?' objects':''));
  for(const [id,desc,action,numText] of items){
   const b=button('',action);b.className='card';
   const alt=noNames?'场景预览':desc;
   if(id.startsWith('shop'))chunk(b,'span','','item').style.backgroundPosition=(id.endsWith('0')||id.endsWith('2')?'0%':'100%')+' '+(+id.at(-1)<2?'0%':'100%');
   else {const img=document.createElement('img');img.src='thumb/'+id+'.jpg';img.alt=alt;b.appendChild(img)}
   chunk(b,'span','<span>'+desc+'</span><i>'+(numText??'')+'</i>','caption');line.appendChild(b)
  }
 }
 function card(n,k='print'){
  const wide=loc(n)>=0,entry=k==='entry',team=k==='party';
  const id=entry?'art'+entryFile(n):team?'team'+num(n):k==='panorama'?'land'+num(n):wide?'solo'+num(n):'art'+num(n);
  return [id,loc(n)<0?title(n):dirs[bearing(n)]+' · '+(entry?notes[n][0]:regions[n].name),()=>setMode(entry?'entry':team?'party':'field',wide||team,n),entry?'06':num(n)]
 }
 if(props){
  group('晨曦谷 · 四处设施',shops.map((name,i)=>['shop'+i,name,()=>{s.shop=i;setMode('shop',false,1)}]),true);
  chunk(album,'p','点选设施可查看与人物的大小对照。　'+link('workshops.png','透明原图'),'mini');
  group('通关条件与四人集合',gateNotes.map(([id,desc],i)=>[id,desc,()=>{s.gate=i;setMode('gate',false,2)},id]),true);
  chunk(album,'p','第 4 个首领节点决定开门。已开门后，四人全部到达最终出口才切换场景。　'+link('gate.png','门柱和门扇')+'　'+link('barrier.png','门锁'),'mini');
  chunk(album,'h2','六境矿体 · A 与 B');
  chunk(album,'p','每行从左至右为两个地域，每地一组尖晶和圆矿。依次为森林、墓地、冰峡、熔岩、龙骨和深渊。','mini');
  chunk(album,'div','<a href="ores.png" target="_blank"><img class="raw" alt="六境十二种可采矿体" src="ores.png"></a>');
  chunk(album,'h2','六境地形与障碍');
  chunk(album,'p','每处障碍使用独立透明图，按所在地图和摆放次序编号。　'+link('parts/index.html','逐件查看')+'　'+link('relief.jpg','十八区布局'),'mini');
  const banks=chunk(album,'div','','group');
  matrix.forEach((row,i)=>{
   const link=chunk(banks,'a','<img class="raw" src="thumb/land'+num(row[0])+'.jpg" alt="'+names[i]+'">'+names[i]+' · '+row.reduce((c,n)=>c+formations(n).length,0)+' 件');
   link.href='parts/index.html#zone-'+terrainGroups[i]
  });
  chunk(album,'h2','地域地标与前景');
  chunk(album,'p','每组上排依次为西南、东北、西北地标，下排为边景素材。点选查看透明原稿。','mini');
  const sets=chunk(album,'div','','group');
  regionSets.forEach((name,i)=>chunk(sets,'a','<img class="raw" src="set_'+name+'.png" alt="'+names[i]+'">'+names[i]).href='set_'+name+'.png');
  return
 }
 if(roads){
  chunk(browse,'p','左侧桥栏、白花与两盏暖灯提示回城。沿石路向右进入战斗区。');
  group('出村路线',[card(1),card(6),card(2)]);
 }else{
  for(const [id,label] of [['print','五屏取景'],['panorama','五屏全幅'],['party','四人战斗']])browse.append(button(label,()=>{style=id;library()},style===id));
  chunk(browse,'p','每组依次为西南、东北、西北。选择画面进入动态预览。　'+link('relief.jpg','十八区地形')+'　'+link('all-18.jpg','纯底图'));
  if(style==='print')group('从暖谷到深渊',[card(1),card(6),card(5)]);
 }
 matrix.forEach((row,i)=>group('0'+(i+1)+'　'+names[i],row.map(n=>card(n,roads?'entry':style))));
}
$('hideNames').onclick=()=>{noNames=!noNames;fire('hideNames',noNames);library()};
$('noColor').onclick=()=>{gray=!gray;fire('noColor',gray);library()};
$('nav').onclick=e=>{if(e.target.dataset.page==='live')setMode('field',true,loc(s.n)<0?2:s.n);else if(e.target.dataset.page)activate(e.target.dataset.page)};
activate('live');reload();requestAnimationFrame(play);
