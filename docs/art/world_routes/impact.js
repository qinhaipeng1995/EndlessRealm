'use strict';
// 两套原稿和攻击物都按方位分行，按实际到达阶段分列。时间以命中为零点，单位为毫秒。
const Impact=(()=>{
 const boxes={"ice":[[64,53,295,308],[480,53,298,308],[896,53,298,308],[52,511,317,240],[470,512,316,239],[888,512,317,239],[52,903,318,283],[469,903,318,283],[887,903,318,283]],"basalt":[[105,29,238,352],[497,28,243,354],[916,28,242,354],[82,448,274,344],[476,448,275,344],[894,448,275,345],[77,878,265,323],[470,877,266,324],[888,876,265,325]]};
 const specs={
  ice:{warn:1300,radius:66,ink:'#b5f8ff',shade:'#135185',names:['水滴冰晶','双珠冰晶','旋涡冰晶']},
  basalt:{warn:900,radius:63,ink:'#ffd488',shade:'#8b2e18',names:['菱心火焰','双晶火焰','卷尖火焰']}
 };
 const duration=240, sheets={};
 const clamp=x=>Math.max(0,Math.min(1,x));
 function load(key){
  if(!sheets[key]){
   const img=new Image();
   img.src='impact/'+key+'.png';
   sheets[key]={img,ready:img.decode()};
  }
  return sheets[key].ready;
 }
 function cue(c,key,x,y,r,progress){
  const ice=key==='ice', {ink,shade}=specs[key];
  const start=ice?-Math.PI/2:-1.04, span=ice?Math.PI*2:Math.PI-2*start;
  c.lineCap='round';
  const arc=(part,width,color)=>{
   c.beginPath();c.ellipse(x,y,r,r*.39,0,start,start+span*part);
   c.lineWidth=width;c.strokeStyle=color;c.stroke();
  };
  // 喷火的后弧藏在果冻背后，不把预警画到眼睛上。
  arc(1,5,shade);arc(1,2.3,ink+'88');
  if(progress>0)arc(progress,3.3,ink);
 }
 function sprite(c,img,rect,x,y,w,h,flip,ice,u){
  const [sx,sy,sw,sh]=rect,k=Math.min(w/sw,h/sh),width=sw*k,height=sh*k;
  c.save();c.translate(x,y);
  if(flip)c.scale(-1,1);
  c.save();c.scale(1,.24);
  const halo=c.createRadialGradient(0,0,0,0,0,width*.64);
  halo.addColorStop(0,ice?'#145eb7dd':'#ffb621');halo.addColorStop(.55,ice?'#57e8ffc0':'#ff5406bd');
  halo.addColorStop(1,ice?'#7ce9ff00':'#ff580000');
  c.fillStyle=halo;c.fillRect(-width,-width,width*2,width*2);c.restore();
  // 冰棱自地面刺出，火舌升起后熄灭。只裁切、平移和淡出，保持原画比例。
  const rise=1-Math.pow(1-clamp(u/.24),3);
  const lift=ice?0:Math.pow(u,2)*17;
  c.beginPath();c.rect(-width/2-1,-height-lift-1,width+2,height+lift+3);c.clip();
  c.drawImage(img,sx,sy,sw,sh,-width/2,-rise*height-lift,width,height);
  c.restore();
 }
 function attach(host,key,d,s){
  const el=document.createElement('canvas'), c=el.getContext('2d');
  el.width=el.height=836;el.className='attack-layer';el.setAttribute('aria-hidden','true');
  el.dataset.cell=[key,d,s].join('/');
  host.append(el);
  const ice=key==='ice',spec=specs[key],rect=boxes[key][d*3+s];
  // 原画坐标。水灵锁定右侧演示落点，果冻的圆心始终在自身脚下。
  const x=ice?337:[197,199,199][d],y=ice?[363,348,345][d]:[362,348,352][d];
  const r=spec.radius*(ice?1:1.69);
  let time=80,loaded=false;
  const ready=load(key).then(()=>{loaded=true;draw(time)});
  function draw(t){
   time=t;
   if(!loaded)return;
   c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,418,418);
   if(t< -spec.warn||t>=duration)return;
   c.save();
   if(t<0)cue(c,key,x,y,r,1+t/spec.warn);
   else{
    const u=t/duration;
    c.globalAlpha=clamp((1-u)/.5);
    const img=sheets[key].img;
    if(ice)sprite(c,img,rect,x,y,107,109,false,true,u);
    else{
     sprite(c,img,rect,x-95,y+4,68,84,true,false,u);
     sprite(c,img,rect,x+98,y+6,71,100,false,false,u);
    }
   }
   c.restore();
  }
  return {draw,ready};
 }
 return {attach,specs,duration};
})();
