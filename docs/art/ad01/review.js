// AD01 设计稿。全部状态都是固定分镜，不连接广告、账号、游戏或存档。
const A = 'art/ad01/';
const F = 'art/fb01_ab/pub_16_0_11/';
const images = ['', 'art/ux17/boss_rage.png', 'art/ux16/pub_16_0_21/wx_stored.png', F+'wx-b01.png', F+'wx-b06.png', 'art/sc01/pub_16_0_18/fold.png', 'art/wr01/pub_16_0_20/wx-yard.png'];
const designs = [
    null,
    ['单机原地复活','再战首领','生命回满，原地保护 5 秒','每次首领挑战 1 次，每日最多 3 次','首领战倒地时，可选择原地复活或免费回营。首领血量保留，已有遗失箱照常保留。','回营后仍可原波续战，出营保护 8 秒。好友房保留队友救援。','原地复活','免费回营，继续第 5 波',3],
    ['首领额外补给','首领补给箱','金币 ×200 和晶石 ×3','每次有效首领结算 1 箱，每日最多 5 箱','首领奖励照常结算，额外箱在营地查看。画面展示一箱待领。','击败时只提示已寄存，不在战场播放。没领额外箱也不影响装备、材料和精灵服务。','开启一箱','返回营地，稍后再领',5],
    ['营地每日福利','精灵的赠礼','免费金币 ×200。另有晶石 ×5、握芯 ×3、强化精粹 ×3','每天免费 1 份，另有 3 份各可看广告领取 1 次','在晨曦营地找赠礼精灵。三份额外奖励任选顺序，每次只领点选的一份。','免费份始终独立，每日共享次数用尽也能领。握芯是当前版本已有的武器锻造辅料。','','',3],
    ['强化精粹补给','强化师的馈赠','每次强化精粹 ×3','每日最多 2 次，共 6 点精粹','角色达到 10 级后，从营地强化师的材料栏自愿进入。示例用晨风剑 +11 冲 +12 的稳妥方案。','只补材料，不自动强化、不改成功率，强化失败后不弹出。晶石仍用于打磨。','领取 3 点精粹','返回强化师',2],
    ['技能额外刷新','技能三选一','每次更换 1 组候选，仍然只选 1 项','每段单机冒险免费 1 次，额外刷新最多 2 次','画面是免费刷新用完后的状态。先提供一次免费刷新，随后才显示广告按钮。任何时候都能直接选卡。','刷新不消耗升级点，不保证指定技能。取消保留原三张。免费次数随本段冒险结算重置，关面板或回营不重置。','换一组技能','',2],
    ['死亡遗失物找回','精灵寻物','送回选中遗失箱的全部原物','每日最多 1 次，一次只找回 1 箱','回营后在地图选中本世界的个人遗失箱。示例内有 2 件装备和 8 颗晶石，实际以所选箱为准。','原路取回始终免费。背包空间不足时先整理。找回成功后原箱消失，不复制物品。','找回这一箱','免费导航，自己去取',1]
];
const pad = n=>String(n).padStart(2,'0');
const iconUrl = '../client/assets/icons/';
function art(file, i, cols, rows, size, cls='') {
    return '<i aria-hidden="true" class="art '+cls+'" style="width:'+size+'px;height:'+size+'px;background-image:url('+file+');background-size:'+cols*100+'% '+rows*100+'%;background-position:'+i%cols*100/(cols-1)+'% '+Math.floor(i/cols)*100/(rows-1)+'%"></i>';
}
const friend=(i,w)=>art('art/fb01_b/friends.png',i,3,3,w);
const gear=(i,w)=>art('../client/mini/assets/gear.webp',i,8,6,w);
const item=(i,w)=>art('art/fb01_b/wardrobe_items_hd.webp',i,5,6,w);
const artCoin=(w)=>gear(28,w), artStone=(w)=>gear(29,w);
const film='<i class="film" aria-hidden="true"></i>';
const btn=(label,key,cls='plain',disabled=false)=>'<button class="btn '+cls+'" data-screen="'+key+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const ads=(label,key,disabled=false)=>btn((disabled?'':film)+(disabled?label:'看广告'+(label?' · '+label:'')),key,'amber',disabled);
const summary=txt=>'<div class="summary">'+txt+'</div>';
const note=txt=>'<div class="subtext">'+txt+'</div>';
const rule=txt=>'<div class="rule">'+txt+'</div>';
const tile=(picture,label,qty)=>'<div class="tile">'+picture+'<span>'+label+' <b>'+qty+'</b></span></div>';
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
function quotas(n, used=0, cap=false) {
    const count=designs[n][8];
    const title=['','今日复活','今日开箱','今日广告赠礼','今日补给','本段额外刷新','今日委托'][n];
    return '<div class="limits"><span>'+title+'余 <b>'+(count-used)+'/'+count+'</b></span><span>今日共享余 <b>'+(cap?0:8-used)+'/8</b></span></div>';
}
function award(n, kind) {
    if(n===1)return pair(tile('<img src="'+iconUrl+'heart.svg" width="44" height="44" alt="">','生命','回满'),tile('<img src="'+iconUrl+'shield.svg" width="44" height="44" alt="">','原地保护','5 秒'));
    if(n===2)return pair(tile(artCoin(55),'金币','×200'),tile(artStone(55),'晶石','×3'));
    if(n===6)return pair(tile(item(0,50),'装备','×2'),tile(artStone(50),'晶石','×8'));
    return '';
}
function skills(change=false) {
    const set=change?[['moon','飞剑轮','物理','#ebedff','#5058ae'],['frost','冰剑阵','元素','#e1f6fe','#056e93'],['fire','焰刃环','元素','#ffebcc','#9d3c12']]:[['fire','焰刃环','元素','#ffebcc','#9d3c12'],['bolt','引雷剑','元素','#f3dfff','#7b33a4'],['wind','流风斩','物理','#def7ec','#047560']];
    return '<div class="trio">'+set.map(([ico,name,type,t,x])=>'<button class="skill" data-pick="'+name+'" style="--t:'+t+';--x:'+x+'"><img alt="" src="'+iconUrl+ico+'.webp"><span>'+name+'</span><strong>'+type+' · 新技能</strong></button>').join('')+'</div>';
}
function freeLine(n){
    return btn(designs[n][7],'free',n===1||n===6?'green':'plain');
}
const gifts=['金币 ×200','晶石 ×5','握芯 ×3','强化精粹 ×3'];
function giftList(state) {
    let choices=state==='cap0'?[0]:/^got[0-3]{1,4}$/.test(state)?state.slice(3).split('').map(Number):[];
    const cap=state==='cap'||state==='cap0';
    const used=choices.filter(v=>v!==0).length;
    const last=choices.at(-1);
    const show=gifts.map((g,i)=>{
        const picture=[artCoin(38),artStone(38),friend(8,38),friend(5,38)][i];
        let next=cap?'cap0':'got'+choices.join('')+i;
        return '<div class="claim">'+picture+'<strong>'+g+'</strong>'+(choices.includes(i)?btn('已领取','','green',true):i===0?btn('免费领取',next,'green'):cap?btn('明日再来','','plain',true):ads('',next))+'</div>';
    }).join('');
    return summary(last!==undefined?'<strong>'+gifts[last]+' 已领取</strong>':cap?'共享次数已用完，免费金币仍可领取':'每份每天限领 1 次，可按任意顺序领取')+'<div class="gifts">'+show+'</div>'+quotas(3,used,cap)+'<div class="micro">每看 1 次广告，只领取所选的 1 份</div>';
}
function content(n,state) {
    const cap=state==='cap', stop=state==='stop', disabled=cap||state==='full';
    const d=designs[n];
    const action=ads(cap?'今日共享次数已用完':state==='full'?'请先腾出 2 格位置':d[6],'done',disabled);
    const quota=quotas(n,0,cap);
    const notice=stop?'<div class="notice">未看完广告，未扣次数，可重新选择</div>':'';
    const actions='<div class="actions">'+action+(n!==5?freeLine(n):'')+'</div>';
    let inside='';
    if(n===1)inside=summary('第 5 波 · 果冻王剩余生命 <strong>42%</strong>')+award(n)+rule('本次首领挑战可原地复活 1 次')+note('免费回营也会保留首领血量，出营保护 8 秒');
    if(n===2)inside=summary('第 5 波 · 果冻王　|　营地暂存 <strong>1 箱</strong>')+award(n)+rule('每击败一次首领，最多加领 1 箱')+note('原有奖励已结算，开箱不会重复掉落装备');
    if(n===3)return giftList(state)+notice;
    if(n===4)inside=summary('每天最多 2 次，共 <strong>6 点强化精粹</strong>')+
        '<div class="callout">'+friend(5,66)+'<div><div class="big">强化精粹 ×3</div><div class="small">持有 3 点　→　领取后 6 点</div></div></div>'+
        '<div class="row">'+item(0,47)+'<div class="left"><strong>晨风剑 +11 → +12</strong><small>稳妥消耗 6 精粹、600 金币</small></div><span class="tag" style="flex-direction:column">成功率<b>15%</b></span></div>'+
        note('只领取材料，不自动强化，成功率不变');
    if(n===5){
        const first=state==='first';
        const after=state==='done', twice=state==='twice';
        return summary(twice?'<strong>两次刷新已用完</strong> · 请选择一项技能':after?'<strong>已额外刷新 1 次</strong> · 请选择一项技能':first?'点选一张技能卡，或先免费换一组':'免费刷新已用 <strong>1/1</strong> · 点技能卡即可选择')+skills(after||first)+
        rule('每次换 1 组，共 3 张，保留升级点')+quotas(n,twice?2:after?1:0,cap)+
        (first?btn('免费换一组 · 余 1/1','offer','green'):twice?btn('收起，保留这组','free2','plain'):after?ads('再换一组技能','twice'):action)+notice+'<div class="micro">本段免费 1 次 · 看广告最多再换 2 次</div>';
    }
    if(n===6)inside='<div class="info">晨曦谷 · 遗失箱 01 <span class="tag">距营地 26 米</span></div>'+award(n)+
        rule('1 次送回整箱原物，找回后原箱消失')+note(state==='full'?'背包已满，先整理再委托，不扣次数':'背包剩余 <b>31 格</b>，本次需 2 格');
    return inside+quota+actions+notice;
}
const messages=[
    null,
    ['原地复活成功','生命已回满 · 保护 5 秒','本次首领挑战的复活机会已使用','满血回到晨曦营地','出营后保护 8 秒，可续战第 5 波'],
    ['额外补给已到账','金币 +200　晶石 +3','这箱补给已领完，待领 0 箱','补给已留在营地','原有战利品不受影响，今天可回来开箱'],
    ['','','','已离开赠礼页','未领的赠礼今天仍可领取'],
    ['精粹已到账','强化精粹 3 → 6','晨风剑仍为 +11，强化成功率保持 15%','返回强化师','保留原装备和强化方式，未消耗材料'],
    ['','','','已收起选卡','保留原三张卡和升级点'],
    ['整箱已送回','装备 +2 件　晶石 +8','原遗失箱已移除，背包剩余 29 格','已标记遗失箱','沿地图指引走近拾取，不消耗广告次数']
];
function receipt(n,free,pick,state) {
    const m=messages[n], label=pick?'已选择 '+pick:free?m[3]:m[0], desc=pick?'本次选卡完成，已消耗 1 个升级点':free?m[4]:m[1];
    return '<div class="success"><div class="callout"><div class="big">'+label+'</div>'+note(desc)+'</div>'+(!free&&!pick?rule(m[2]):'')+quotas(n,free||pick?Number(state.match(/[0-3]$/)?.[0]||0):1,state.endsWith('Cap'))+btn('回看效果图','offer','green')+'</div>';
}
function phone(n,state='offer',pick='') {
    const d=designs[n];
    const entry=n===2&&state==='entry';
    const bg=entry?images[2]:n===2?'art/wr01/camp_safe.png':images[n];
    let title=d[1];
    const free=state.startsWith('free');
    const finished=free||pick||state==='done'&&n!==5;
    if(finished)title=free||pick?'继续冒险':'领取成功';
    if(n===1&&state==='done')title='重返战场';
    if(n===6&&state==='done')title='寻物完成';
    const panel='<section class="panel"><div class="crown">'+art(A+'crests_r1.png',n-1,3,2,148,'crest')+
        '<h2>'+title+'</h2>'+(n!==1&&!finished?'<button class="close" data-screen="free'+(state==='cap'?'Cap':n===5&&state==='twice'?2:n===5&&state==='done'?1:n===3&&state.startsWith('got')?state.slice(3).replace('0','').length:'')+'" aria-label="关闭"></button>':'')+'</div>'+
        '<div class="body">'+(finished?receipt(n,free,pick,state):content(n,state))+'</div></section>';
    return '<div class="phone s'+n+(entry?' showentry':'')+'"><img class="bg" alt="" src="'+bg+'">'+(n===6&&state==='full'?'<span class="fullbag">40 / 40</span>':'')+'<div class="veil"></div>'+
        (entry?'<div class="entry">'+btn('额外补给已寄存营地　›','offer','green')+'</div>':panel)+'</div>';
}

const main=document.querySelector('main');
const numbers=[1,2,3,4,5,6];
const suffix=n=>A+'ad01_'+pad(n)+'_r1.png';
function screenNames(n) {
    return [...(n===2?[['entry','战后提示']]:n===5?[['first','免费刷新']]:[]),
        ['offer','主画面'],...(n===5?[['twice','两次用完']]:[]),[n===3?'got1':'done',n===5?'看完换卡':'看完领取'],[n===3?'got0':'free',n===5?'收起':'免费 / 返回'],
        ['stop','中途取消'],['cap','共享用尽'],...(n===6?[['full','背包已满']]:[])];
}
function fit(){
    const stage=main.querySelector('.stage');
    if(!stage)return;
    const k=Math.min(1,stage.parentNode.clientWidth/390);
    stage.style.width=390*k+'px';
    stage.style.height=693*k+'px';
    stage.firstElementChild.style.transform='scale('+k+')';
}
function render() {
    const [num,current,which]=location.hash.slice(1).split('/');
    const n=Number(num);
    const state=current||'offer';
    const pick=n===5&&['焰刃环','引雷剑','流风斩','飞剑轮','冰剑阵'].find(x=>encodeURIComponent(x)===which)||'';
    if(!numbers.includes(n)){
        document.body.className='';
        main.innerHTML='<div class="intro"><div><div class="eyebrow">AD01　/　第一阶段　·　R1 待审</div><h1>六处激励视频</h1><p>每人每日共 8 次，单项另有限额。每张图从当天未观看开始演示。</p></div><a href="#01">逐张检查奖励与次数 →</a></div>'+
            '<div class="all">'+numbers.map(i=>'<a class="poster" href="#'+pad(i)+'"><div class="frame-title"><span><em>AD01-'+pad(i)+'</em>'+designs[i][0]+'</span><span>查看分镜 ›</span></div><img width="390" height="693" alt="'+designs[i][0]+'" src="'+suffix(i)+'"></a>').join('')+'</div>';
        return;
    }
    const d=designs[n], code=pad(n);
    document.body.className='detail';
    const link=(key,label)=>'<a class="'+(key===state?'on':'')+'" href="#'+code+'/'+key+'">'+label+'</a>';
    main.innerHTML='<div class="review"><div class="stage">'+phone(n,state,pick)+'</div><section class="side">'+
        '<div class="sidehead"><small>AD01-'+code+'　/　R1 待审</small><a href="'+suffix(n)+'" target="_blank">高清主图 ↗</a></div><h1>'+d[0]+'</h1>'+
        '<div class="tabs">'+screenNames(n).map(t=>link(...t)).join('')+'</div>'+
        '<h2>出现时机</h2><p>'+d[4]+'</p><ul><li><b>奖励</b><span>'+d[2]+'</span></li><li><b>次数</b><span>'+d[3]+'</span></li><li><b>共享上限</b><span>每日 8 次，免费操作不占用次数</span></li></ul><p>'+d[5]+'</p>'+
        '<h2>分镜预览</h2><p>点手机图里的按钮可切换结果。切换分镜会重置示例，不会播放视频。</p><div class="detailnav" style="margin-top:20px"><a href="#'+pad(n===1?6:n-1)+'">‹ 上一张</a><a href="#all">全部</a><a href="#'+pad(n===6?1:n+1)+'">下一张 ›</a></div></section></div>';
    fit();
}
main.addEventListener('click',e=>{
    const el=e.target.closest('button');
    if(!el||el.disabled)return;
    const prior=location.hash.split('/')[1]; const target=el.dataset.pick?'pick'+(prior==='done'?'1':prior==='twice'?'2':prior==='cap'?'Cap':'')+'/'+encodeURIComponent(el.dataset.pick):el.dataset.screen;
    if(target)location.hash=location.hash.split('/')[0]+'/'+target;
});
window.addEventListener('resize',fit);
window.addEventListener('hashchange',render);
render();
