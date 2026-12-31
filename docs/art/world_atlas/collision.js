'use strict';
// 地形的世界坐标独立于镜头、画质和绘制状态。每列是整个 [x,x+1) 都能站稳的脚底中心区间。
const walkGrids=new Map();
function walkGrid(n){
 if(!walkGrids.has(n)){
  const runs=walkRuns[n],cols=new Array(2700);
  for(let i=0;i<runs.length;i++){
   const [x,a,b,c,d]=runs[i];
   cols.fill(c===undefined?[[a,b]]:[[a,b],[c,d]],x,runs[i+1]?.[0]??2700)
  }
  walkGrids.set(n,cols)
 }
 return walkGrids.get(n)
}
function spans(x,n){return walkGrid(n)[clamp(Math.floor(x),0,2699)]}
function intervalAt(x,n,y){
 const p=spans(x,n);
 return p.length===1||y<=(p[0][1]+p[1][0])*.5?p[0]:p[1]
}
function canStand(n,x,y){
 return Number.isFinite(x)&&Number.isFinite(y)&&x>=65&&x<=2635&&spans(x,n).some(([a,b])=>a<=y&&y<=b)
}
// 定位、复位、切图和动作入口一并处理。原位置不合规时先在本列找最近的路面。
function secureFeet(s){
 if(!hasRelief(s))return;
 s.x=Number.isFinite(s.x)?clamp(s.x,65,2635):65;
 const y=Number.isFinite(s.y)?s.y:detourY(s.n,s.x,s.alt);
 s.y=clamp(y,...intervalAt(s.x,s.n,y))
}
const trails=new Map();
function buildTrail(n,alt){
 const columns=walkGrid(n),islands=formations(n).filter(o=>o.type==='I');
 const lo=[],hi=[],line=[];
 // 整数节点取左右两列的交集，线段在列内插值，全程不会切过折角。
 function band(x){
  const p=columns[clamp(x,0,2699)];
  if(p.length===1)return p[0];
  const o=islands.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b);
  return p[guideY(n,o.x,alt)>o.y?1:0]
 }
 for(let x=0;x<=2700;x++){
  const [a,b]=band(x-1),[c,d]=band(x),l=Math.max(a,c),h=Math.min(b,d);
  if(l>h)throw Error('路线中断 '+n+' '+x);
  lo.push(l);hi.push(h);line.push(guideY(n,x,alt))
 }
 // 先给两侧留出减速和转弯距离，再在安全区间内平滑自动路线。
 function envelope(){
  for(const sign of [1,-1]){
   for(let x=sign>0?1:2699;x>=0&&x<=2700;x+=sign){
    lo[x]=Math.max(lo[x],lo[x-sign]-2.1);hi[x]=Math.min(hi[x],hi[x-sign]+2.1);
    if(lo[x]>hi[x])throw Error('转角余量不足 '+n+' '+x)
   }
  }
 }
 envelope();
 for(let x=0;x<=2700;x++){
  const pad=Math.min(13,(hi[x]-lo[x])*.35);
  lo[x]+=pad;hi[x]-=pad
 }
 envelope();
 for(let x=0;x<=2700;x++)line[x]=clamp(line[x],lo[x],hi[x]);
 for(const step of [16,12,8,4,2,1]){
  const prev=line.slice();
  for(let x=step;x<=2700-step;x++){
   const y=(prev[x-step]+2*prev[x]+prev[x+step])*.25;
   line[x]=clamp(y,lo[x],hi[x])
  }
 }
 return line
}
function detourY(n,x,alt=false){
 const key=n*2+(alt&&regions[n].alt?1:0);
 if(!trails.has(key))trails.set(key,buildTrail(n,alt));
 const line=trails.get(key),i=clamp(Math.floor(x),0,2699);
 return line[i]+(line[i+1]-line[i])*clamp(x-i,0,1)
}
function laneY(s,x){return hasRelief(s)?detourY(s.n,x,s.alt):roadY(s.n)}
function laneBounds(s,x){return hasRelief(s)?intervalAt(x,s.n,s.y):limits(x,s.n)}
function matchBranch(s){
 if(!hasRelief(s)||!regions[s.n].alt)return;
 const y=laneY(s,s.x),[lo,hi]=laneBounds(s,s.x);
 if(y<lo||y>hi)s.alt=!s.alt
}

// 一次输入跨过多列时逐列扫过。先沿当前通道移动，再从交集横穿列界，
// 不允许用另一个通道的落点跳过中间岩体。受阻时保留贴墙方向的输入。
function steer(s,dx,dy){
 secureFeet(s);s.blocked='';
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 const land=hasRelief(s),cap=Math.max(1,Math.abs(dx)/5400,Math.abs(dy)/5400);
 dx/=cap;dy/=cap;
 const steps=Math.max(1,Math.ceil(Math.abs(dx)),Math.ceil(Math.abs(dy)));
 const start=s.x,step=dx/steps;
 let blocked=false;
 for(let j=1;j<=steps;j++){
  const [a,b]=laneBounds(s,s.x);
  s.y=clamp(s.y+dy/steps,a,b);
  const x=clamp(blocked?s.x+step:start+dx*(j/steps),65,2635);
  if(!land){s.x=x;s.y=clamp(s.y,...limits(x,s.n));continue}
  if(Math.floor(s.x)===Math.floor(x)){s.x=x;continue}
  const next=spans(x,s.n);
  let cross,dist=Infinity;
  for(const [c,d] of next){
   const u=Math.max(a,c),v=Math.min(b,d);if(u>v)continue;
   const edge=clamp(s.y,u,v),gap=Math.abs(edge-s.y);
   if(gap<dist){cross=edge;dist=gap}
  }
  if(dist>2.3){
   blocked=true;s.blocked=next.length===2?'上下均可绕行':s.y<next[0][0]?'向下绕行 ↓':'向上绕行 ↑';continue
  }
  s.y=cross;s.x=x
 }
 secureFeet(s)
}
function followLane(s,dx){
 secureFeet(s);if(!Number.isFinite(dx)||!dx)return;
 matchBranch(s);
 const y=laneY(s,s.x),sign=Math.sign(dx);
 let left=Math.min(5400,Math.abs(dx));
 const approach=Math.abs(s.y-y);
 if(approach>=left){s.y+=Math.sign(y-s.y)*left;secureFeet(s);return}
 s.y=y;left-=approach;
 // 沿已经验证的折线按弧长走，每段至多跨一列。
 while(left>.00001){
  const x=clamp(sign>0?Math.floor(s.x)+1:Math.ceil(s.x)-1,65,2635);
  if(x===s.x)break;
  const target=laneY(s,x),len=Math.hypot(x-s.x,target-s.y);
  if(len>left){s.x+=(x-s.x)*left/len;s.y=laneY(s,s.x);break}
  s.x=x;s.y=target;left-=len
 }
 secureFeet(s)
}
