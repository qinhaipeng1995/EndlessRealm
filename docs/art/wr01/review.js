// 手机审稿用静态场景。只引用项目图集，不连接游戏或存档。
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const rect = (x,y,w,h) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
function box(cls,x,y,w,h,html='',css='') {
    return `<div class="${cls}" style="${rect(x,y,w,h)}${css}">${html}</div>`;
}
function sprite(name,n,cols,rows,x,y,w,h=w,css='') {
    return box('sprite',x,y,w,h,'',`background-image:url(../client/assets/${name}.webp);background-size:${w*cols}px ${h*rows}px;background-position:${-(n%cols)*w}px ${-Math.floor(n/cols)*h}px;${css}`);
}
const site = (i,x,y,s,css='') => sprite('camp',i,2,2,x-s/2,y-.89*s,s,s,css);
const shade = (x,y,w) => box('shade',x-w*.5,y-w*.13,w,w*.26);
const health = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40"><path d="M20 3 35 9Q36 27 20 37 4 27 5 9Z" stroke="#fff9e4" stroke-width="2.6" fill="#008479"/><path d="M13 18H27M20 11V25" fill="none" stroke="#fffefa" stroke-width="4.8"/></svg>`;
const chest = (x,y,s) => sprite('waymarks',1,6,3,x,y,s);
function hud(title,sub,dead=false) {
    return `<div class="hud hero" style="--life:${dead?0:100}%"><div class="round" style="${rect(-2,-1,47,47)}overflow:hidden;border:2px solid #fff;background:#8adad8">${sprite('hero_states',0,3,2,-27,-9,90)}</div>
        <div class="hp">Lv.12<i></i><i></i></div></div>
        <div class="hud place">${title}<em>${sub}</em></div>`+
        box('hud round',336,12,43,43,'Ⅱ','font-size:20px')+
        box('hud round map',10,72,94,94,`<svg viewBox="0 0 90 90" width="90" height="90"><path d="M42 0Q82 25 96 48" stroke="#ffffef" stroke-width="13" fill="none"/><path d="M42 0Q82 25 96 48" stroke="#52bccc" stroke-width="10" fill="none"/><circle cx="45" cy="46" r="18" stroke="#fff" stroke-width="2" fill="#5dc09b"/><path d="M45 33 55 55 45 50 35 55Z" stroke="#fff" stroke-width="2" fill="#199fc3"/><path d="M49 53 63 74" stroke="#086658" stroke-width="3"/><g stroke="#fff" fill="#eb584a"><circle cx="42" cy="62" r="3"/><circle cx="37" cy="77" r="3"/><circle cx="73" cy="61" r="3"/></g></svg>`)+
        box('round hud compass',47,63,20,20,'北')+box('hud',15,152,85,24,'▧ 地图','font-size:13px')+
        box('hud',317,72,59,62,'<img class="bag" alt="" src="../client/assets/icons/bag.svg">9/40','font-size:13px;padding-top:31px');
}
function jelly(x,y,size,face=0) {
    return shade(x,y+size*.29,size*.80)+sprite('jelly_faces',face,3,1,x-size/2,y-size*.4,size,size*.91);
}
function hero(x,y,dead=false) {
    return shade(x,y,72)+sprite('hero_states',dead?2:0,3,2,x-44,y-84,88);
}
function siteScene(large=false,mode='home',notice='',returnable=false) {
    const walk = mode==='walk', debug=mode==='safe', r=large?112:86;
    const sy = walk?458:373, tx=large?178:179, ty=sy-72;
    const size=large?154:132, pet=large?62:54, portal=large?78:66;
    const lx=large?113:133, rx=large?276:257;
    const hint=walk?'营地内安全':'出营后保护 <strong>8 秒</strong>';
    const plants = [[0,-19,172,88],[1,43,214,44],[1,4,293,64],[0,321,564,36],[1,288,236,36],[4,319,309,58],[1,14,402,33],[0,329,412,46],[1,135,459,31],[0,99,492,41],[1,302,630,42]]
        .map(([n,x,y,w])=>sprite('flora',n,3,3,x,y,w,w,'filter:none')).join('');
    const carpet=[[-2,17,30],[-13,32,23],[9,42,22],[-2,56,28],[-35,-6,22],[31,-2,20]]
        .map(([x,y,w],i)=>sprite('flora',2,3,3,195+x-w/2,sy+y-w*.4,w,w*.72,'filter:none;opacity:.76;transform:rotate('+(i%2?12:-8)+'deg)')).join('');
    const garden= [[1,lx+10,sy+12,28],[0,rx+12,sy+4,26],[1,rx-10,sy+8,21]]
        .map(([n,x,y,w])=>sprite('flora',n,3,3,x-w*.5,y-w*.7,w,w,'filter:none')).join('');
    const person=hero(195,373);
    const footmarks=debug?`<svg width="390" height="693" style="position:absolute;inset:0"><circle cx="195" cy="373" r="${r}" fill="none" stroke="#004736" stroke-width="3" stroke-dasharray="6 4"/>${[[195,373],[tx,ty],[lx,sy+3],[rx,sy-6]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#ffb325" stroke="#fff" stroke-width="2"/>`).join('')}</svg>`+box('label tag',131,sy+r+6,128,26,'脚底判定 · '+r):'';
    const walkNote=walk?box('label tag',115,246,160,29,'走到后方 · 帐篷淡出'):'';
    const route = !debug&&!walk ? `<svg width="390" height="693" style="position:absolute;inset:0">
        <path d="M214 388Q238 431 307 490" fill="none" stroke="#35645b85" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 15"/>
        <path d="M214 388Q238 431 307 490" fill="none" stroke="#f6ffe4" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 15"/>
        <path d="M265 458l14 3 1-15" stroke="#315647" stroke-width="9" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
        <path d="M265 458l14 3 1-15" stroke="#ffffb4" stroke-width="4.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>`+chest(298,483,53)+box('label tag',288,454,75,21,'遗失宝箱','font-size:12px'):'';
    return plants+hud('晨曦营地','◇ 安全区')+
        box('spot',195,sy,r*2,r*2)+box('carpet',195,sy-21,r*1.72,r*1.05)+carpet+
        shade(tx,ty,size)+shade(lx,sy+3,pet)+shade(rx,sy-6,portal)+
        (walk?person:'')+site(0,tx,ty,size,walk?'opacity:.26':'')+
        (mode==='quest'?site(2,lx-3,sy-39,large?48:39):'')+
        site(1,rx,sy-6,portal)+site(3,lx,sy+3,pet)+garden+(!walk?person:'')+
        (mode==='home'?box('label hint',104,88,182,35,health(22)+hint):walkNote)+route+
        (!notice&&!debug?jelly(189,walk?602:sy+r+24,51)+jelly(348,666,57,2):'')+
        footmarks+'<div class="joy"></div>'+
        (notice?`<div class="arrive">${notice}</div>`:'')+
        (returnable?'<button class="go" data-action="again">返回倒地预览　›</button>':'<div class="go">进入营地　›</div>');
}

function updateSite(mode) {
    $('#campA').innerHTML=siteScene(false,mode);
    $('#campB').innerHTML=siteScene(true,mode);
    $$('[data-site]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.site===mode)));
}
const states = {
    first:{wave:14, title:'第 14 波 · 再战', detail:'本波重新计时 30 秒', tip:'回到野外开始，旧怪已撤离'},
    retry:{wave:14, title:'第 14 波 · 再战', back:12},
    near:{wave:12, title:'第 12 波 · 再战', back:11},
    limit:{wave:11, title:'第 11 波 · 再战',detail:'已守住第 10 波首领进度',tip:'本波是回退起点，可先在营地强化'},
    boss:{wave:15, title:'继续挑战首领',boss:true},
    away:{wave:18, title:'外圈 · 第 18 波',back:16,away:true},
    rest:{wave:14, title:'第 14 波 · 已完成',detail:'本波已通过',tip:'回到野外继续休整，接下来是第 15 波',rest:true}
};
function paint(el,key,home=false,confirm=false) {
    const s=states[key], wave=s.wave, back=s.back;
    el.dataset.state=key;
    const camp=home?'晨曦营地':s.away?'晨曦营地':'晨曦谷营地';
    const cause=s.boss?'星芒女王 · 星落':s.away?'毒菇投手 · 毒池':'琥珀近卫 · 弧光横扫';
    const title=s.away?'外圈':'晨曦谷';
    const field=hud(title+' · 第 '+wave+' 波',s.boss?'首领战':'已倒地',true)+
        jelly(75,184,54)+jelly(315,293,51)+hero(195,373,true)+jelly(208,587,49)+
        (s.boss?sprite('bosses',1,2,1,231,195,112):'')+'<div class="joy"></div><div class="dark"></div>';
    const button=(action,type,label)=>`<button data-action="${action}" class="${type}">${label}</button>`;
    const card=`<div class="campcard">${site(0,45,72,71)}<div><strong>${camp}</strong>满血复活　·　出营后保护 8 秒</div><span class="home">${home?'出生地':'已绑定'}</span></div>`;
    const detail=s.boss?`<div class="bossline">${sprite('bosses',1,2,1,0,0,64)}<strong>星芒女王 <em>20%</em></strong><span></span></div><p>首领保留剩余生命，回到战场接着打</p>`:
        s.away?'<strong>晨曦谷仍为第 14 波</strong><p>返回外圈才会重开所选波次</p>':
        back?`<strong>这一波已倒地 2 次</strong><p>${key==='near'?'已击败第 10 波首领，最远可回第 11 波':'可以重打本波，也可以回到较早的波次'}</p>`:
        `<strong>${s.detail}</strong><p>${s.tip}</p>`;
    const normal=`<h3>${s.title}</h3><div class="reason">倒地原因　${cause}</div>${card}
        <div class="loss">${chest(0,0,26)}遗失箱距营地 ${s.away?'260':home?'86':'20'} 米　·　复活后可寻回</div>
        <div class="plan">${detail}</div>`+
        button('retry','main',s.boss?'复活 · 续战第 15 波':s.rest?'满血复活 · 返回营地':'复活 · 重打第 '+wave+' 波')+
        (back?button('ask','alt','退回第 '+back+' 波练级　›'):'')+
        (s.away?'<p>已绑定出生营地</p>':button('home','link',home?'返回绑定营地 ›':'改回出生营地 ›'));
    const prompt=`<h3>回到第 ${back} 波练级？</h3>
        <div class="steps"><b>第 ${wave} 波</b> → <b>第 ${back} 波</b></div>
        <strong>${s.away?'只回退外圈，晨曦谷进度不变':'保留等级、技能和已穿装备'}</strong>
        <p>需再通过 ${wave-back} 波，1 倍速最快 ${(wave-back)*32} 秒回到第 ${wave} 波。<br>已击败的首领不会再出现。</p>
        <div class="plan">${card}</div>`+
        button('back','main','确认复活 · 第 '+back+' 波')+button('cancel','link','取消，返回选择');
    el.innerHTML=field+`<div class="panel ${confirm?'confirm':s.boss?'leader':'normal'}"><div class="medal">${health(43)}</div>${confirm?prompt:normal}</div>`;
    el.onclick=(event)=>{
        const action=event.target.closest('button')?.dataset.action;
        if(!action)return;
        if(action==='home')return paint(el,key,!home);
        if(action==='ask'||action==='cancel')return paint(el,key,home,action==='ask');
        if(action==='again')return paint(el,key);
        const picked=action==='back'?back:wave;
        const note=s.away?'晨曦谷 · 第 14 波<em>返回外圈再从第 '+picked+' 波开始</em>':
            s.boss?'星芒女王 · 剩余 20%<em>返回战场继续挑战</em>':
            s.rest?'第 14 波已通过<em>休整结束后迎战首领</em>':'第 '+picked+' 波 · 等待出营<em>离开安全区后重新计时 30 秒</em>';
        el.innerHTML=siteScene(false,'home',note,true).replace('晨曦营地',camp);
    };
}
function select(mode) {
    if(mode==='reset'){
        paint($('#first'),'first');
        paint($('#boss'),'boss');
        updateSite('home');
        mode='retry';
    }
    paint($('#retry'),mode);
    $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.mode===mode)));
}
function resize(){
    $$('.phone').forEach(el=>el.style.transform='scale('+el.parentElement.getBoundingClientRect().width/390+')');
}
$$('[data-site]').forEach(b=>b.onclick=()=>updateSite(b.dataset.site));
$$('[data-mode]').forEach(b=>b.onclick=()=>{
    select(b.dataset.mode);
    if(innerWidth<=960)$('#retry').parentElement.scrollIntoView({block:'center'});
});
select('reset');
resize();
window.addEventListener('resize',resize);
