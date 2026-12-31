'use strict';
(()=>{
const rects={"hero":[[8,91,1237,943]],"forms":[[24,31,391,354],[429,31,389,355],[836,31,395,356],[23,427,392,350],[429,427,389,350],[836,427,394,352],[24,819,390,350],[429,818,389,351],[836,819,395,351]],"poses":[[21,23,554,592],[580,121,655,482],[12,669,592,514],[610,672,632,533]],"bolts":[[25,138,369,171],[431,137,378,171],[849,136,370,174],[23,543,371,168],[433,543,376,168],[842,543,377,168],[28,924,365,173],[440,925,366,173],[846,926,373,171]],"flame":[[105,29,238,352],[497,28,243,354],[916,28,242,354],[82,448,274,344],[476,448,275,344],[894,448,275,345],[77,878,265,323],[470,877,266,324],[888,876,265,325]]};
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const src=k=>k==='old'?'../../../../client/assets/bosses.webp':k==='flame'?'../impact/basalt.png':k+'.png'+(k==='bolts'?'':'?v=2');
function sprite(k,i=0,label=''){
    const box=k==='old'?[i*320,0,320,320]:rects[k][i], [x,y,w,h]=box;
    const sw=k==='old'?960:1254;
    return '<span class="sprite"><span style="width:min(100cqw,'+100*w/h+'cqh);aspect-ratio:'+w+'/'+h+'"><img alt="'+label+'" src="'+src(k)+'" style="width:'+100*sw/w+'%;left:'+-100*x/w+'%;top:'+-100*y/h+'%"></span></span>';
}
const roster=[
 ['果冻王','压低身体，弹起震地','old',0],['石壳长老','前爪落地，三点齐震','old',1],
 ['星芒女王','举杖点星，星落散开','old',2],['琥珀统领','盾前锤后，冲锋爆裂','hero',0]
];
const poses=[
 ['抬锤蓄力','锤头举到冠侧','poses',0],['砸地命中','锤面贴地，身体压扁','poses',1],
 ['举盾冲锋','盾尖前探，披风向后','poses',2],['半血狂暴','双眼转金，披风扬起','poses',3]
];
function tiles(id,data){
    $(id).innerHTML=data.map(([name,note,key,index])=>'<button class="tile">'+sprite(key,index)+'<strong>'+name+'</strong><em>'+note+'</em></button>').join('');
    [...$(id).children].forEach((button,i)=>button.onclick=()=>open(data,i));
}
tiles('lineup',roster);tiles('states',poses);
$('scale').onclick=()=>{
    const on=$('lineup').classList.toggle('actual');
    $('scale').setAttribute('aria-pressed',on);$('scale').textContent=on?'恢复对照尺寸':'切换到 111 像素';
};
const dir=['西南','东北','西北'],motif=['斜裂方锤','双柱锤','回纹圆锤'],shot=['单尖','双尖','卷尾'],phase=['神化','魔化','圣化'],phaseNote=['开局 · 青玉','中局 · 赤红','终局 · 白金'];
let effect='bolts';
function matrix(j){
    effect=j?'flame':'bolts';
    const data=[];
    let html='<div></div>'+phase.map((f,s)=>'<div class="phase'+s+'"><strong>'+f+'</strong><small>'+phaseNote[s]+'</small></div>').join('');
    for(let d=0;d<3;d++){
        html+='<div><strong>'+dir[d]+'</strong><small>'+motif[d]+'</small></div>';
        for(let s=0;s<3;s++){
            const i=d*3+s,name=dir[d]+' · '+phase[s],note=motif[d]+'　/　'+(j?['菱心火焰','双晶火焰','卷尖火焰'][d]:shot[d]+'穿透弹');
            html+='<button class="cell" data-phase="'+s+'" aria-label="'+name+' '+note+'">'+sprite('forms',i)+sprite(effect,i)+'</button>';
            data.push([name,note,'forms',i]);
        }
    }
    $('matrix').innerHTML=html;
    all('.cell').forEach((b,i)=>b.onclick=()=>open(data,i));
}
const dialog=document.querySelector('dialog');
let list,index;
function open(items,i){
    list=items;index=(i+list.length)%list.length;
    const [name,note,key,n]=items[index];
    dialog.querySelector('h2').textContent=name;
    $('description').textContent=note;
    $('large').className=key==='forms'?'pair':'';
    $('large').innerHTML=sprite(key,n,name)+(key==='forms'?sprite(effect,n):'');
    $('source').href=src(key);
    $('fxfile').hidden=key!=='forms';$('fxfile').href=src(effect);
    if(!dialog.open)dialog.showModal();
}
$('inspect').onclick=()=>open(roster,3);
$('close').onclick=()=>dialog.close();
$('prev').onclick=()=>open(list,index-1);
$('next').onclick=()=>open(list,index+1);
dialog.onkeydown=e=>{if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click()};
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dialog.close()}};
const skills=[
 ['重劈','0.60','前方 120° · 半径 130 像素','锤头举到冠侧，落锤扫过正前方。贴近时绕到统领身后，站在外沿时后撤。',210,0,
 '<path d="M210 198L275 85.4A130 130 0 0 1 275 310.6Z"/>','M303 154l-55 -74'],
 ['穿透弹','0.50','直线穿透 · 速度 285 像素/秒','盾心闪亮，琥珀碎片沿直线射出。朝弹道两侧躲，别跟队友站成一列。',124,-1,
 '<path d="M124 178H574V218H124Z"/>','M422 194v-93'],
 ['地裂','1.15','自身圆形 · 半径 150 像素','统领压低身体，锤面朝下。脚下红圈亮起时朝最近的边缘跑，落锤后再回身。',300,1,
 '<circle cx="300" cy="198" r="150"/><circle cx="300" cy="198" r="141" fill="none" stroke="#fff1db" stroke-width="1.6"/>','M407 239l89 34'],
 ['自爆冲锋','1.40','追踪冲锋 · 终点爆裂半径 160 像素','盾尖前探时先拉开。方向锁定后横移，离开终点红圈。爆开的是盾内蓄积的火焰，统领随后收盾。',111,2,
 '<path d="M111 178H245M111 218H245" fill="none" stroke-dasharray="9 6"/><circle cx="404" cy="198" r="160"/><circle cx="404" cy="198" r="151" fill="none" stroke="#fff1db" stroke-width="1.6"/>','M324 144l-76 -87']
];
function paint(i){
    const [name,t,meta,note,x,pose,zone,escape]=skills[i];
    const svg='<svg viewBox="0 0 600 396" aria-hidden="true"><defs><marker id="tip" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="4" markerHeight="4" orient="auto"><path d="M1 1L11 6L1 11L3 6Z" fill="#85ffef"/></marker></defs><g fill="#ae1f2259" stroke="#682127" stroke-width="8">'+zone+'</g><g fill="#db412e33" stroke="#ff846b" stroke-width="4">'+zone+'</g><path d="'+escape+'" fill="none" stroke="#14494b" stroke-width="11"/><path d="'+escape+'" fill="none" stroke="#85ffef" stroke-width="7" marker-end="url(#tip)"/></svg>';
    $('arena').innerHTML=svg+'<div class="foe" style="left:'+x/6+'%">'+(pose<0?sprite('hero'):sprite('poses',pose))+'</div>'+(i===1?'<div class="bolt">'+sprite('bolts',0)+'</div>':'');
    $('arena').setAttribute('aria-label',name+'范围示意，'+meta);
    $('skillinfo').innerHTML='<h3>'+name+'<small>前摇 '+t+' 秒</small></h3><b>'+meta+'</b><p>'+note+'</p>';
}
function group(selector,fn,start){
    const nodes=all(selector);
    nodes.forEach((b,i)=>b.onclick=()=>{nodes.forEach((n,k)=>n.setAttribute('aria-pressed',String(k===i)));fn(i)});
    nodes[start].click();
}
group('#forms .tog button',matrix,0);group('#skills button',paint,3);
const sections=all('main section'),nav=all('nav button');
function show(idx){
    nav.forEach((b,i)=>{b.setAttribute('aria-current',idx===i?'page':'false');sections[i].hidden=i!==idx});
    history.replaceState(null,'','#'+sections[idx].id);
}
nav.forEach((b,i)=>b.onclick=()=>show(i));
$('go').onclick=()=>{show(2);window.scrollTo(0,0)};
function read(){show(Math.max(0,sections.findIndex(s=>location.hash==='#'+s.id)))}
window.addEventListener('hashchange',read);read();
})();
