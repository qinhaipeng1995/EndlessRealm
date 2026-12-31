'use strict';
(()=>{
const $=id=>document.getElementById(id),orders=['ABC','ACB','BAC','BCA','CAB','CBA'];
const forms=['神化','魔化','圣化'],keys=['god','demon','holy'],phases=['开局','中局','终局'];
const animals=['藤蔓飞兔','幽灯灵龟','冰晶水灵','熔芯果冻','龙骨冲锋手','虚空近卫'];
const motifs=['斜断','层叠','缠绕'];
const labels=[['斜断巨杉','层岩古树','缠根残柱'],['斜插断碑','层叠墓墙','藤绕石棺'],['斜断冰崖','层叠冰台','双股冰瀑'],['裂峰飞火','玄武岩柱墙','绕岩熔流'],['断角风棚','巨肋骨墙','盘峰龙脊'],['错断浮岛','层悬塔基','断链环岛']];
const number=(x,len)=>Number.isInteger(+x)&&+x>=0&&+x<len?+x:0;
const src=(n,s)=>n===2?'../forest/'+keys[s]+'.png':num(n)+'-'+keys[s]+'.png';
const card=(v,d,s)=>({v,d,s,n:matrix[v][d],name:labels[v][d]});
let v=0,m=0,f=1,part=0,focus=0,row=[],wallLoaded=false;
function read(){
 const [a,b,c,q,j]=location.hash.slice(1).split('/');
 v=number(a,6);m=number(b,3);f=c===undefined?1:number(c,m===2?6:3);part=number(q,4);
 render();if(j!==undefined)zoom(number(j,3));
}
function buttons(id,values,selected,fn){
 const el=$(id);
 if(el.children.length!==values.length)el.replaceChildren(...values.map(()=>document.createElement('button')));
 [...el.children].forEach((b,i)=>{
  b.textContent=values[i];b.setAttribute('aria-pressed',selected===i);
  b.onclick=()=>fn(i);
 });
}
function render(){
 history.replaceState(null,'','#'+[v,m,f,part].join('/'));
 buttons('biomes',names,v,i=>{v=i;render()});
 buttons('modes',['比阶段','比方向','按路线'],m,i=>{
  if(m!==i){f=i===0?row[0].d:0;m=i;render()}
 });
 buttons('fixed',[dirs,forms,orders][m],f,i=>{f=i;render()});
 buttons('part',['全景','村屋','路口','怪物'],part,i=>{part=i;render()});
 const route=m===2?orders[f]:'ABC';
 const gallery=$('gallery');gallery.dataset.part=part;
 $('attacks').href='../attacks.html#'+(m===2?route:(1-m)+'/'+f);
 $('routes').href='../index.html#'+[route,v,[1,2,0][m],m===2?0:f].join('/');
 row=[0,1,2].map(j=>card(v,m===0?f:m===1?j:'ABC'.indexOf(route[j]),m===1?f:j));
 gallery.innerHTML=row.map(({n,d,s,name})=>
  '<section class="s'+s+'" data-n="'+num(n)+'" data-s="'+s+'"><h2><small>'+(m===0?phases[s]:dirs[d])+'</small>'+forms[s]+'</h2>'+
  '<button class="frame"><img src="'+src(n,s)+'" alt="'+dirs[d]+names[v]+' · '+forms[s]+' · '+name+'"></button>'+
  '<div class="note"><span>'+num(n)+' · '+name+'</span><a href="'+src(n,s)+'" target="_blank" rel="noopener">原图 ↗</a></div></section>').join('');
 [...gallery.querySelectorAll('.frame')].forEach((b,i)=>b.onclick=()=>zoom(i));
 $('caption').textContent=names[v]+'　·　'+animals[v]+'　·　'+(m===0?dirs[f]+' / '+motifs[f]:m===1?phases[f]+' / '+forms[f]:Array.from(route,c=>dirs['ABC'.indexOf(c)]).join(' → '));
}
function zoom(j){
 focus=(j+3)%3;const {n,d,s}=row[focus],dlg=$('zoom');
 $('large').src=src(n,s);$('original').href=src(n,s);
 $('large').alt=$('title').textContent=dirs[d]+' · '+labels[v][d]+' · '+forms[s];
 buttons('choices',row.map(r=>m===1?dirs[r.d]:m===2?forms[r.s]+dirs[r.d]:forms[r.s]),focus,zoom);
 if(!dlg.open){dlg.showModal();$('close').focus()}
}
function board(){
 if(!wallLoaded){
  const wall=$('wall');
  names.forEach((name,i)=>{
   const h=document.createElement('h3');h.textContent=name;wall.append(h);
   dirs.forEach((dir,d)=>{
    const n=matrix[i][d],block=document.createElement('section');
    block.innerHTML='<p>'+dir+' · '+labels[i][d]+'</p>'+forms.map((form,s)=>'<button class="mini"><img loading="lazy" alt="'+form+dir+name+'" src="'+src(n,s)+'"></button>').join('');
    [...block.querySelectorAll('button')].forEach((el,s)=>el.onclick=()=>{
     $('board').close();v=i;f=d;m=0;part=0;render();zoom(s);
    });
    wall.append(block);
   });
  });
  wallLoaded=true;
 }
 $('board').showModal();
}
$('next').onclick=()=>zoom(focus+1);
$('zoom').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();zoom(focus+(e.key==='ArrowLeft'?-1:1))}
};
for(const [id,close] of [['zoom','close'],['board','done']]){
 const dlg=$(id);$(close).onclick=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
}
$('all').onclick=board;
window.addEventListener('hashchange',()=>{$('zoom').close();$('board').close();read()});
read();
})();
