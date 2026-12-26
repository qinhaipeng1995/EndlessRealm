// 手机比例的分步审稿，仅在本页替换示例场景。
const zones = [
    ['晨曦谷', 1, 9, '#a9d855'], ['幽暗森林', 10, 19, '#449f79'],
    ['遗忘墓地', 20, 29, '#9d96bd'], ['冰封峡谷', 30, 44, '#91dce9'],
    ['熔岩山脉', 45, 59, '#bc7058'], ['龙骨荒原', 60, 79, '#d8ad69'],
    ['无尽深渊', 80, 100, '#6c5798'],
];
const get = id => document.getElementById(id);
const at = (x,y) => `left:${x}px;top:${y}px;`;
const box = (cls,x,y,text='',style='') => `<div class="${cls}" style="${at(x,y)}${style}">${text}</div>`;
function sprite(file,x,y,w,index,cols,rows,h=w,extra='') {
    const style = `width:${w}px;height:${h}px;background-image:url(../client/assets/${file}.webp);
        background-size:${w*cols}px ${h*rows}px;background-position:${-w*(index%cols)}px ${-h*Math.floor(index/cols)}px;`;
    return box('sprite',x,y,'',style+extra);
}
const shadow = (x,y,w) => box('shade',x-w/2,y-w/7,'',`width:${w}px;height:${w/3.5}px`);
const hero = (x,y,step=0) => shadow(x,y,81)+sprite('vanguard',x-78,y-109,156,step,4,7.4,117);
const camp = (x,y,w,part=0) => sprite('camp',x-w/2,y-w*.89,w,part,2,2);
const jelly = (x,y,w=65) => shadow(x,y,w*.85)+sprite('jelly_faces',x-w/2,y-w*.84,w,0,4,1,w*.91);
// 与 client/biomeArt.ts 一致。图集中的树和石块没有等距排列。
const crops = [
    [[20,14,276,275],[288,46,510,264],[536,14,750,274],[768,31,1024,266],[1045,43,1288,265],[1311,14,1517,278]],
    [[13,308,259,544],[272,302,514,539],[528,299,750,539],[774,304,1014,538],[1034,326,1285,535],[1296,300,1516,536]],
    [[15,581,266,786],[297,574,491,794],[527,586,753,784],[783,582,1010,785],[1042,576,1272,783],[1300,578,1521,785]],
    [[15,844,253,1001],[281,839,503,1003],[531,856,744,991],[781,858,1008,992],[1042,833,1269,993],[1297,855,1524,991]],
];
function scenery(i,row,x,y,width) {
    if (!i) return '';
    const [u,v,r,b]=crops[row][i-1];
    const k=width/(r-u+8);
    return box('sprite',x,y,'',`width:${width}px;height:${(b-v+8)*k}px;background-image:url(../client/assets/biomes.webp);background-size:${1536*k}px ${1024*k}px;background-position:${(4-u)*k}px ${(4-v)*k}px`);
}
function land(i) {
    if (!i) return [[0,-35,205,106],[1,12,284,46],[1,320,268,56],[1,277,204,35],
        [0,-30,441,100],[1,70,505,40],[1,119,404,32],[0,315,420,108],[1,88,212,31]]
        .map(([n,x,y,s])=>sprite('flora',x,y,s,n,3,3)).join('');
    return `<div class="land" style="--tone:${zones[i][3]}"></div>`+
        [[0,-22,120,139],[1,255,68,151],[0,88,-60,160],[1,-62,350,148],
        [0,309,334,113],[2,244,437,67],[3,38,276,53],[2,273,189,54],[3,192,494,45],
        [0,269,567,140],[1,32,542,147],[2,53,493,66],[3,147,156,49],[2,353,465,54]]
        .map(([r,x,y,s])=>scenery(i,r,x,y,s)).join('');
}
function hud(level,title,hint,dead=false) {
    const portrait = sprite('hero_states',-27,-9,90,0,3,2);
    return `<div class="hud hero" style="--life:${dead?0:100}%">
        <div class="round" style="left:-2px;top:-1px;width:47px;height:47px;overflow:hidden;border:2px solid white;background:#8adad8">${portrait}</div>
        <div class="hp">Lv.${level}<i></i><i></i></div></div>
        <div class="hud place">${title}<em>${hint}</em></div>
        <div class="hud round" style="top:11px;right:12px;width:43px;height:43px;font-size:21px">Ⅱ</div>
        <div class="hud round map" style="top:72px;left:10px;width:94px;height:94px"><svg viewBox="0 0 90 90">
        <path d="M54 -8Q73 26 97 44" fill="none" stroke="#fff8cd" stroke-width="14"/>
        <path d="M54 -8Q73 26 97 44" fill="none" stroke="#4ebad1" stroke-width="9"/>
        <g fill="#f06346" stroke="white"><circle cx="23" cy="34" r="4"/><circle cx="53" cy="63" r="4"/><circle cx="66" cy="35" r="4"/></g>
        <path d="M35 35L58 45 35 55 40 45Z" stroke="white" stroke-width="3" fill="#1290b1"/></svg></div>
        ${box('round hud compass',47,63,'北','width:20px;height:20px')}
        ${box('hud',15,152,'▧　地图','width:85px;height:24px;font-size:13px')}
        ${box('hud',317,72,'<img class="bag" alt="" src="../client/assets/icons/bag.svg">9 / 40','width:59px;height:62px;font-size:13px;padding-top:31px')}
        <div class="joy"></div>`;
}
const btn = (label,mode,css='') => `<button class="${css}" data-mode="${mode}">${label}</button>`;
function options(id,labels,active) {
    get(id).innerHTML=labels.map((s,i)=>`<button data-mode="${i}" aria-pressed="${i===active}">${s}</button>`).join('');
}
let chosen=2;
const level = () => zones[chosen][1];
const campName = i => i ? zones[i][0]+'营地' : '晨曦营地';
function arrival(i,revive=false) {
    return land(i)+hud(level(),campName(i),'安全区')+
        box('spot',196,371,'','width:224px;height:224px')+
        box('carpet',196,350,'','width:196px;height:126px')+
        camp(180,301,154)+camp(279,373,83,1)+camp(113,377,67,3)+hero(195,377)+
        `<div class="ribbon">${revive?'已满血复活':'已到达营地'}<small>${revive?'出营后保护 8 秒':'进入野外继续战斗'}</small></div>`+
        `<div class="arrive">${campName(i)}<em>${revive?'遗失箱仍在晨曦谷，可追踪找回':'仅点亮落脚处，沿途仍可探索'}</em></div>`+
        btn(revive?'返回倒地预览':'返回升级预览',0,'go arrival');
}
const meadow = () => land(0)+jelly(90,327)+jelly(303,290,58)+jelly(280,452)+jelly(104,482,52)+hero(195,373);
function move(mode=0) {
    const [name,min,max] = zones[chosen];
    options('moveActions',['波尾','顺延','到达','首领战'],mode);
    const suppress=!chosen || mode===1 || mode===3;
    const label=!chosen?'当前地图适合你':mode===1?'已推迟一波':mode===3?'首领战中':'本波结束后出发';
    const tip=!chosen?'继续在晨曦谷探索':mode===1?'下波结束再前往'+name:mode===3?'击败首领后再出发':'已升至 '+level()+' 级';
    const card=`<div class="travel">${scenery(chosen,0,10,7,54)}
        <div class="title">${name}<span>推荐 ${min}–${max} 级</span></div>
        <div class="timer"><b>5 秒</b> 后自动前往营地</div>${btn('再留一波',1,'alt')}</div>`;
    get('move').innerHTML=mode===2?arrival(chosen):meadow()+
        hud(level(),mode===3?'晨曦谷 · 第 5 波':'晨曦谷 · 第 6 波',mode===3?'首领战':'狩猎区　·　危险 1')+
        `<div class="ribbon">${tip}<small>${label}</small></div>`+(suppress?'':card);
}
function revive(mode=0) {
    options('reviveActions',['普通复活','手动营地','队友救援'],mode===4?1:mode===3?0:mode);
    if(mode>=3) { get('revive').innerHTML=arrival(mode===4?0:chosen,true); return; }
    const i=mode===1?0:chosen;
    const dest=campName(i);
    const waiting=mode===2;
    const plan=i>1?'原战区保留第 6 波':'同一战区 · 重打第 6 波';
    const detail=i>1?'目标战区从已有进度继续，首次为第 1 波':'出营后重新计时，未结算的攻击清除';
    const shield=`<div class="medal"><svg viewBox="0 0 40 40" width="47"><path d="M20 3 35 9Q36 27 20 37 4 27 5 9Z" stroke="white" fill="#058478" stroke-width="2"/><path d="M13 18H27M20 11V25" stroke="white" stroke-width="5"/></svg></div>`;
    const card=`<div class="campcard">${camp(39,70,70)}<div><strong>${dest}</strong>满血复活　·　出营后保护 8 秒</div><span class="home">${mode===1?'已绑定':'按等级'}</span></div>`;
    const body=waiting?`<h3>等待救援 · 15 秒</h3><div class="reason">队友靠近后，持续救援 3 秒</div><div class="plan"><strong>救起后原地继续战斗</strong><p>恢复一半生命，保护 3 秒<br>救援超时后再选择回营地点</p></div>`:
        `<h3>第 6 波 · 回营再战</h3><div class="reason">倒地原因　·　果冻怪近击</div>${card}
        <div class="loss">${sprite('waymarks',0,0,26,1,6,3)}遗失箱留在晨曦谷，复活后可追踪</div>
        <div class="plan"><strong>${plan}</strong><p>${detail}</p></div>
        ${btn('复活 · 前往'+dest,mode===1?4:3,'main')}
        ${chosen?btn(mode===1?'改回同级营地　›':'改去已绑定的晨曦营地　›',mode===1?0:1,'link'):'<p>已在出生营地</p>'}`;
    get('revive').innerHTML=meadow()+hud(level(),'晨曦谷 · 第 6 波','已倒地',true)+
        `<div class="dark"></div><div class="panel">${shield}${body}</div>`;
}
function pursuit(mode=2) {
    options('pursuitActions',['现版','过线前','过线后','进营'],mode);
    const before=mode===1, old=mode===0, safe=mode===3;
    const x=before?106:safe?245:267, ex=before?42:old?78:safe?107:182;
    const text=[
        ['现版 · 过线即脱战','原区无人，追兵停在原区'],
        ['过线前 · 飞兔已锁定','脚底还在原战区'],
        ['过线后 · 飞兔继续追','双方仍可命中，不重复刷怪'],
        ['进入安全圈 · 停止追击','圈内外不能互相攻击'],
    ][mode];
    const path=mode===2?`<svg viewBox="0 0 390 693" class="arrow"><path d="M62 354 Q90 339 146 342 M136 332 L146 342 134 350" stroke="#fff4af" stroke-width="3" stroke-linecap="round" fill="none" stroke-dasharray="5 5"/></svg>`:'';
    const enemy=shadow(ex,378,60)+sprite('region_forms',ex-39,309,78,1,4,7,78,safe?'transform:scaleX(-1)':'')+box('hpbar',ex-22,304);
    get('pursuit').innerHTML=land(1)+hud(12,safe?'幽暗森林营地':'幽暗森林 · 第 7 波',safe?'安全区':before?'原战区':'相邻战区')+
        (safe?'<div class="spot circle"></div>'+camp(240,305,149)+camp(320,379,76,1):
            '<div class="boundary"></div>'+box('pill',95,194,'战区边界'))+path+
        (old?box('pill',36,327,'追兵留在原区'):enemy)+hero(x,375,safe?0:2)+
        `<div class="explain">${text[0]}<span>${text[1]}</span></div>`;
}
for(const [key,paint] of Object.entries({move,revive,pursuit})) {
    for(const id of [key,key+'Actions']) get(id).onclick=event=>{
        const button=event.target.closest('[data-mode]');
        if(button) paint(+button.dataset.mode);
    };
}
function select(i) {
    chosen=i;
    options('levels',zones.map(([name,lo,hi])=>`${name}<span>${lo}–${hi} 级</span>`),chosen);
    move();
    revive();
}
get('levels').onclick=event=>{
    const button=event.target.closest('[data-mode]');
    if(button) select(+button.dataset.mode);
};
select(chosen);
pursuit();
const resize=new ResizeObserver(entries=>{
    for(const entry of entries) entry.target.firstElementChild.style.transform=`scale(${entry.contentRect.width/390})`;
});
for(const box of document.querySelectorAll('.box')) resize.observe(box);
