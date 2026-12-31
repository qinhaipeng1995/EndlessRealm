'use strict';
(() => {
const $=id=>document.getElementById(id);
const letters="ABC", routes=["ABC","ACB","BAC","BCA","CAB","CBA"];
const phases=["开局","中局","终局"], forms=["神化","魔化","圣化"];
const beasts=["藤蔓飞兔","幽灯灵龟","冰晶水灵","熔芯果冻","龙骨冲锋手","虚空近卫"];
const modes=["本轮路线","同一方向","同一阶段"];
const glyphs={
 crest:'M16 1 20 12 31 16 20 20 16 31 12 20 1 16 12 12Z M16 6 16 26 M6 16 26 16 M16 12 20 16 16 20 12 16Z M7 10A11 11 0 0 1 10 7 M22 7A11 11 0 0 1 25 10 M25 22A11 11 0 0 1 22 25 M10 25A11 11 0 0 1 7 22',
 grove:'M16 29V12M16 23 10 17M16 19 22 13M16 3C13 7 4 9 5 18Q5 25 16 26 28 24 27 16C26 11 21 8 16 3Z M10 29H22',
 tomb:'M4 28h24 M7 28v-4h18v4 M10 24V10a6 6 0 0 1 12 0v14 M13 13h6M16 10v8 M4 15l2 6 M28 15l-2 6',
 ice:'M16 2v28 M4 9 28 23 M4 23 28 9 M12 5l4 4 4-4 M12 27l4-4 4 4 M5 14l5-2-1-6 M23 26l-1-6 5-2 M5 18l5 2-1 6 M23 6l-1 6 5 2',
 basalt:'M17 2C18 9 6 11 6 19A10 10 0 0 0 26 19C26 14 24 11 23 10Q23 15 20 16 22 8 17 2Z M16 29C10 26 12 22 16 18 16 22 21 22 19 27',
 dune:'M10 14Q5 13 2 4 2 16 8 19L10 25 16 29 22 25 24 19Q30 16 30 4 27 13 22 14L19 9H13Z M11 18 14 20 M21 18 18 20 M16 24v3 M13 9 11 4 M19 9 21 4',
 rift:'M16 2 25 14 16 30 7 14Z M16 8 20 15 16 22 12 15Z M7 7 2 14 8 24 M25 7 30 14 24 24',
 god:'M16 29V14 M16 23 8 17 4 9 M8 17 9 10 M16 23 24 17 28 9 M24 17 23 10 M16 16 12 9 16 3 20 9Z M10 28Q16 22 22 28',
 demon:'M10 16C5 15 4 9 4 4 1 12 2 20 9 22L16 29 23 22C30 20 31 12 28 4 28 9 27 15 22 16L16 7Z M12 18 16 23 20 18 M16 12v6',
 holy:'M16 10 12 16 16 28 20 16Z M12 16 2 7Q2 16 10 18L6 18Q7 22 12 23 M20 16 30 7Q30 16 22 18L26 18Q25 22 20 23 M10 7Q16 1 22 7',
 zoom:'M20 4h8v8 M4 12V4h8 M4 20v8h8 M20 28h8v-8',
 grid:'M4 4h10v10H4z M18 4h10v10H18z M4 18h10v10H4z M18 18h10v10H18z',
 arrow:'M5 16h21 M18 8 26 16 18 24',
 route:'M9 27V19Q9 14 15 14H18Q23 14 23 9V4 M17 10l6-6 6 6 M9 20Q9 10 3 8 M6 27h6'
};
const icon=k=>'<svg class="ic" viewBox="0 0 32 32" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>';
const seal=s=>icon(["god","demon","holy"][s]);
const speaker=(d,s)=>forms[s]+dirs[d];
const label=(r,s)=>speaker(letters.indexOf(r[s]),s);
const sights=[
 ['斜断巨杉','层叠岩台','缠根山石'],
 ['斜立古碑','阶状墓墙','藤绕石碑'],
 ['斜切冰崖','层叠冰台','弯流冰瀑'],
 ['斜流熔岩','玄武岩柱','绕山火河'],
 ['断角沙丘','巨肋骨墙','盘曲龙脊'],
 ['斜断浮岛','双层悬岛','锁链环岛']
];
const variants=[
 ['胸叶与绒尾','双叶与折耳','额叶与叶尾'],
 ['叶脉甲纹','双弧与颊斑','螺纹与翘尾'],
 ['水滴与尖鳍','水珠与瓣鳍','波纹与卷鳍'],
 ['双菱晶纹','双棱与晶点','弯晶与光纹'],
 ['额纹与单纹','双脊与双纹','旋纹与卷尾'],
 ['菱印与拳纹','双菱与分尾','月纹与卷尾']
];
const traits=[
 ['青芽叶耳','暗红叶脉','白叶金边'],
 ['青玉龟甲','细裂龟甲','象牙白甲'],
 ['青玉冰芽','赤红冰芽','白金冰芽'],
 ['青绿晶石','黑岩裂纹','白金顶饰'],
 ['翠色额甲','暗纹额甲','白金额甲'],
 ['青边兜帽','赤纹兜帽','金边兜帽']
];
// 每张原画的行按地图方位排列，列按实际到达顺序排列。
// 边界采用原画像素，允许不同画稿的分格略有偏差。
const cuts={
  0:[[0,418,836,1254],[0,417,835,1254]],
  1:[[0,418,836,1254],[0,418,836,1254]],
  2:[[0,417,836,1254],[0,417,835,1254]],
  3:[[0,418,836,1254],[0,418,836,1254]],
  4:[[0,418,836,1254],[0,418,835,1254]],
  5:[[0,417,835,1254],[0,416,835,1254]]
};
function piece(v,d,s) {
 const [x,y]=cuts[v].map(a=>a.map(px=>px/1254));
 const pad=0.0028, w=x[s+1]-x[s]-pad*2,h=y[d+1]-y[d]-pad*2;
 const style='width:'+100/w+'%;left:'+(-100*(x[s]+pad)/w)+'%;top:'+(-100*(y[d]+pad)/h)+'%';
 return '<span class="crop" style="aspect-ratio:'+w+'/'+h+'"><img style="'+style+'" src="fauna/'+terrainGroups[v]+'.png" alt="'+speaker(d,s)+' · '+names[v]+' · '+beasts[v]+'"></span>';
}
const ground=n=>'../world_atlas/thumb/land'+num(n)+'.jpg';
const slab=(v,d,s)=>({v,d,s,n:matrix[v][d]});
const valid=(v,end)=>Number.isInteger(+v)&&+v>=0&&+v<end?+v:0;
function readHash(){
 const [r,v,m,f]=location.hash.slice(1).split('/');
 return {r:routes.includes(r)?r:'ABC',v:valid(v,6),m:valid(m,3),f:valid(f,3)};
}
let state=readHash(), effects=true;
function addImpact(host,{v,d,s}){
 if(effects&&(v===2||v===3))Impact.attach(host,terrainGroups[v],d,s);
}
$('effect').onclick=()=>{effects=!effects;redraw()};
function series({r,v,m,f}){
 return Array.from(r,(letter,j)=>slab(v,m===1?f:m===2?j:letters.indexOf(letter),m===2?f:j));
}
const buttons=(arr,selected,data)=>arr.map((a,i)=>'<button data-'+data+'="'+i+'" aria-pressed="'+(i===selected)+'">'+a+'</button>').join('');
function card({v,d,s,n},j) {
 return '<article class="s'+s+'" data-dir="'+letters[d]+'" data-stage="'+s+'" data-map="'+n+'">'+
 '<div class="stage">'+seal(s)+'<small>'+phases[s]+'</small><h3>'+speaker(d,s)+'</h3><span>'+letters[d]+'</span></div>'+
 '<button class="scene" data-show="'+j+'" aria-label="放大'+speaker(d,s)+names[v]+'">'+piece(v,d,s)+'<span class="expand">'+icon('zoom')+'</span></button>'+
 '<div class="description"><span>'+sights[v][d]+'　·　'+traits[v][s]+'</span><button class="viewLand" data-land="'+j+'" aria-label="查看'+dirs[d]+names[v]+'地形">查看地形 '+icon('arrow')+'</button></div></article>';
}
function redraw(change={}){
 state={...state,...change};
 const {r,v,m,f}=state;
 history.replaceState(null,'','#'+[r,v,m,f].join('/'));
 $('orders').innerHTML=buttons(routes,routes.indexOf(r),'order');
 $('orders').querySelectorAll('button').forEach((b,i)=>b.title=phases.map((_,s)=>label(routes[i],s)).join(' → '));
 $('villages').innerHTML=buttons(names.map((n,i)=>icon(terrainGroups[i])+n),v,'village');
 $('views').innerHTML=buttons(modes,m,'mode');
 $('filters').innerHTML=m===0?'':buttons(m===1?dirs:forms,f,'filter');
 $('lead').innerHTML='<h2>'+beasts[v]+'</h2><i></i><span>'+(m===0?'第 '+(v+1)+' 村　·　'+Array.from(r,c=>dirs[letters.indexOf(c)]).join(' → '):m===1?dirs[f]+' · '+regions[matrix[v][f]].name+' · 三阶段':phases[f]+' · '+forms[f]+' · 三方向')+'</span>';
 const row=series(state);
 $('gallery').innerHTML=row.map(card).join('');
 $('portraits').href='villages/index.html#'+[v,[2,0,1][m],m===0?routes.indexOf(r):f,0].join('/');
 $('effect').hidden=v!==2&&v!==3;
 $('effect').textContent=effects?'隐藏攻击物':'显示攻击物';
 $('attacks').href='attacks.html#'+(m===0?r:(m===1?1:0)+'/'+f);
 $('gallery').querySelectorAll('.crop').forEach((el,j)=>addImpact(el,row[j]));
}
const dialog=$('popup');
function show(type,heading,body){
 dialog.className=type;
 $('ptitle').textContent=heading;
 $('inside').innerHTML=body;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 $('close').focus({preventScroll:true});
}
function plan(prefix=''){
 const next=s=>s<2?s===0?'先选一个方向':'再选一个方向':'最后一个方向自动确定';
 const todo=letters.split('').filter(c=>!prefix.includes(c));
 const route=prefix.length===2?prefix+todo[0]:prefix;
 const rows=phases.map((p,s)=>{
  const choices=route[s]?[route[s]]:todo;
  return '<section class="pick s'+s+'"><h3>'+seal(s)+p+' · '+forms[s]+'</h3><div>'+
   (s>prefix.length?'<span class="muted">'+next(s)+'</span>':
    choices.map(c=>'<button data-pick="'+(route[s]?route.slice(0,s):prefix+c)+'" '+(s===2?'disabled':'')+'>'+c+'　'+dirs[letters.indexOf(c)]+'<span>'+(route[s]?s===2?'已确定':'重选':icon('arrow'))+'</span></button>').join(''))+'</div></section>';
 }).join('');
 show('plan','自选路线','<p>每站走完六村，再去下一个方向。已走过的方向本轮不再出现。</p>'+rows+
  (route.length===3?'<button class="primary" data-apply="'+route+'">查看 '+route+' 的十八村 '+icon('arrow')+'</button>':''));
}
function all(){
 const {r}=state;
 show('all','本轮十八村 · '+r,'<div class="matrix">'+
 Array.from(r,(_,s)=>'<section class="s'+s+'"><h3>'+seal(s)+phases[s]+' · '+label(r,s)+'</h3>'+
 names.map((name,v)=>{
  const d=letters.indexOf(r[s]);
  return '<button data-jump="'+v+'">'+piece(v,d,s)+'<span>'+num(6*s+v+1)+' '+name+'</span></button>';
 }).join('')+'</section>').join('')+'</div>');
}
function original(){
 const {v}=state;
 show('board',names[v]+' · 九格原画','<p>从左到右为神化、魔化、圣化。由上至下为西南、东北、西北。</p>'+
 '<a target="_blank" rel="noopener" href="fauna/'+terrainGroups[v]+'.png"><img alt="'+names[v]+'九格原画" src="fauna/'+terrainGroups[v]+'.png"></a>');
}
let current=0;
function expand(j,landscape=false){
 current=(j+3)%3;
 const {v,d,s,n}=series(state)[current];
 const heading=names[v]+' · '+speaker(d,s)+' · '+(landscape?regions[n].name:sights[v][d]);
 show(landscape?'land':'art',heading,
 '<div class="s'+s+'">'+(landscape?'<img alt="'+regions[n].name+'" src="'+ground(n)+'"><p>'+regions[n].note+'</p>':
 piece(v,d,s)+'<p>'+beasts[v]+' · '+traits[v][s]+' · '+variants[v][d]+'　<a href="villages/index.html#'+[v,0,d,0,s].join('/')+'">查看竖屏村景 ↗</a>'+'</p>')+
 '<div class="arrows"><button data-move="-1" aria-label="上一张">←</button><button data-toggle="1">'+(landscape?'回看村庄':'查看五屏战场　'+num(n)+' '+regions[n].name)+'</button><button data-move="1" aria-label="下一张">→</button></div></div>');
 if(!landscape)addImpact($('inside').querySelector('.crop'),{v,d,s});
}
$('crest').innerHTML=icon('crest');
$('choose').insertAdjacentHTML('afterbegin',icon('route'));
$('whole').insertAdjacentHTML('afterbegin',icon('grid'));
$('grid').insertAdjacentHTML('beforeend',icon('arrow'));
$('choose').onclick=()=>plan();
$('whole').onclick=all;
$('grid').onclick=original;
$('close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
document.addEventListener('click',e=>{
 const el=e.target.closest('button');
 if(!el)return;
 const t=el.dataset;
 if('order' in t)redraw({r:routes[t.order],m:0});
 if('village' in t)redraw({v:+t.village});
 if('mode' in t)redraw({m:+t.mode,f:+t.mode===1?letters.indexOf(state.r[0]):0});
 if('filter' in t)redraw({f:+t.filter});
 if('show' in t)expand(+t.show);
 if('land' in t)expand(+t.land,true);
 if('move' in t)expand(current+(+t.move),dialog.className==='land');
 if('toggle' in t)expand(current,dialog.className==='art');
 if('pick' in t)plan(t.pick);
 if('apply' in t){dialog.close();redraw({r:t.apply,m:0})}
 if('jump' in t){dialog.close();redraw({v:+t.jump,m:0})}
 if(!dialog.open&&el.matches('[aria-pressed]')) {
  const k=Object.keys(t)[0];
  document.querySelector('[data-'+k+'="'+t[k]+'"]')?.focus({preventScroll:true});
 }
});
document.addEventListener('keydown',e=>{
 if(dialog.open&&['land','art'].includes(dialog.className)&&['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault();expand(current+(e.key==='ArrowRight'?1:-1),dialog.className==='land');
 }
});
window.addEventListener('hashchange',()=>{dialog.close();redraw(readHash())});
redraw();
})();
