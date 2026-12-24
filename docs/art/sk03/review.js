// SK03 交互分镜，固定 9 级样例，仅在页面内存中展示。
const get=id=>document.getElementById(id);
const screenEl=get('screen');
const params=new URLSearchParams(location.search);
const shot=params.has('shot');
if(shot)document.body.className='capture';
const flow=[
    ['追踪合招','技能图鉴','选择一组，点「追踪目标」','样例已启用冰火双生。默认目标焚月剑轮差一级月轮，也可以选寒霜剑域试试。'],
    ['升级选卡','飞剑轮 1 → 2','选中间的飞剑轮，观察右下角','追踪只标记原有卡牌。点不相关的卡也能升级，目标继续保留。'],
    ['搭配提醒','两组可换','点暂停，再进技能图鉴','提示不会接管触摸。两条新配方只提示一次，先展示正在追踪的那组。'],
    ['预警让位','保留未读','有冲锋预警时只留小圆点','先避开危险。暂停菜单和图鉴保留未读标记，重连不会重弹提醒。'],
    ['确认替换','停用与启用','对照两组名称，再确认或取消','取消保留冰火双生。确认后等级和冷却不变，目标继续追踪到下一阶。'],
    ['场景试招','首领与群怪','切换靶位、技能或阶数','使用同一阶技能各试一轮。数值取自固定位置的独立模拟，图片展示出招关键帧。']
];
const names=['焚月剑轮','霜雷莲华','寒霜剑域','御雷飞剑','天火雷暴','冰火双生'];
const icons=['ember','lotus','glacier','volta','blaze','twin'];
const parts=[['fire','moon'],['frost','bolt'],['frost','moon'],['bolt','moon'],['fire','bolt'],['frost','fire']];
const labels={fire:'火环',frost:'冰阵',moon:'月轮',bolt:'雷链'};
const full={fire:'焰刃环',frost:'冰剑阵',moon:'飞剑轮',bolt:'引雷剑'};
const tips=['火环命中，下次月轮附火','冰阵末段落雷，最多 3 个目标','冰阵末段后，下次月轮减速','月轮首击向附近其他目标导雷','雷链引爆火种，最多 3 个目标','冰火相遇，每阵爆裂一轮'];
const rows=[[0,2,3],[1,4,5]];
const img=k=>'<img src="../client/assets/icons/'+k+(k==='shield'?'.svg':'.webp')+'" alt="">';
const pic=i=>img(icons[i]);
const icon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 0v5m0 14v5M0 12h5m14 0h5"/></svg>';
const dot='<i class="dot"></i>';
const btn=(action,text,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+action+'" '+attrs+'>'+text+'</button>';
const mark=(on)=>'aria-pressed="'+on+'"';
const menu=(items,act,selected,cls='seg')=>'<div class="'+cls+'">'+items.map((s,i)=>btn(act+i,s,i===selected?'sel':'',mark(i===selected))).join('')+'</div>';
const box=(text,btns)=>'<div class="slab"><div class="dialog">'+text+btns+'</div></div>';
let s;
function jump(step,mode){
    s={step,mode:mode||['book','choose','notice','risk','confirm','trial'][step],tracked:step===0?-1:0,selected:0,applied:5,
        card:step>=2?1:-1,unread:step===2||step===3,page:0,trial:3,tier:2,boss:0,note:'',overlay:'',from:'book'};
    render();
}
function pageOf(i){return rows[1].includes(i)?1:0}
function rank(k){return k==='moon'?(s.card===1?2:1):k==='bolt'?1:2}
function available(i){return parts[i].every(k=>rank(k)>=2)}
function goal(i){
    const need=available(i)?4:2;
    const missing=parts[i].filter(k=>rank(k)<need);
    if(missing.length===1)return full[missing[0]]+'再升 '+(need-rank(missing[0]))+' 级'+(available(i)?'可升二阶':'可解锁');
    return available(i)?'两招都到 4 级，可升二阶':'两招都到 2 级，可解锁';
}
function select(i){s.selected=i;s.page=pageOf(i);s.note=''}
function go(mode){s.mode=mode;s.overlay='';s.note='';render()}
function book(){
    const i=s.selected, preview=s.mode==='confirm';
    const head='<div class="head"><strong>技能图鉴</strong><span>剑士 Lv.9</span>'+(preview?'':btn('demo','演示','demo'))+btn(preview?'cancel':'close','×','','aria-label="关闭"')+'</div>';
    const top='<div class="seg major">'+btn('base','技能与进化','muted')+btn('book','合并升级','sel')+'</div>';
    const tabs=menu(['月轮系','元素系'].map((t,n)=>t+(s.tracked>=0&&n===pageOf(s.tracked)?' '+icon:'')),'tab',s.page);
    const list=rows[s.page].map(id=>{
        const sel=id===i,live=id===s.applied;
        const status=available(id)?'一阶 · '+(live?(preview?'将停用':'使用中'):preview&&sel?'将启用':'可替换'):
            parts[id].every(k=>rank(k)<2)?'两招需 2 级':'还差'+labels[parts[id].find(k=>rank(k)<2)]+' 1 级';
        const title='<div class="title">'+pic(id)+'<b>'+names[id]+'</b>'+(s.tracked===id?'<span class="tracked">'+icon+'</span>':'')+'<small>'+status+'</small></div>';
        const pair=parts[id].map(k=>'<span class="item">'+img(k)+labels[k]+' '+rank(k)+(rank(k)<2?'<em>缺 1 级</em>':'')+'</span>').join('<b>＋</b>');
        return btn('row'+id,title+'<div class="parts">'+pair+'</div>','recipe'+(sel?' active':''),mark(sel)+(preview?' disabled':''));
    }).join('');
    const tracked=s.tracked===i;
    const can=available(i)&&s.applied!==i;
    const info=preview?'<div class="line">停用 '+pic(s.applied)+names[s.applied]+'　→　<strong>启用 '+names[i]+'</strong></div><p>技能等级与冷却保留</p>':
        '<b>'+tips[i]+'</b><p>'+(s.note||((tracked?'追踪中 · ':'')+goal(i)))+'</p>';
    const actions=preview?btn('cancel','取消')+btn('apply','确认替换','primary'):
        btn('track',icon+(tracked?'取消追踪':s.tracked>=0?'改追这招':'追踪目标'),tracked?'pinned':'gold',mark(tracked))+
        (can?btn('swap','预览替换','primary'):s.card<0?btn('choose','返回选卡','primary'):btn('demo','演示合招','primary'));
    return '<section class="panel">'+head+top+tabs+'<div class="rows">'+list+'</div><div class="readout">'+info+'</div><div class="foot">'+actions+'</div></section>';
}
function field(){
    const chosen=s.mode==='choose',risk=s.mode==='risk';
    const focus=[0,2].includes(s.tracked)?s.tracked:0;
    let body=btn('pause',(s.unread?dot:'')+'<span class="sr"></span>','action','aria-label="暂停"');
    if(chosen){
        const relevant=s.tracked>=0&&parts[s.tracked].includes('moon');
        const flag=relevant?'<div class="flag">'+pic(s.tracked)+names[s.tracked]+'</div>':'';
        body+=btn('collapse','收起 ×1','fold');
        body+='<div class="cards">'+[['wind','流风斩 2','基础攻击 +6','5级进化'],['moon','飞剑轮 2','贯穿伤害 62',relevant?(s.tracked===3?'还差雷链 1 级':'解锁 · 可换组'):'可换 2 组'],['shield','坚甲 1','物防、元素防 +12','冰剑阵5＋坚甲']].map(([k,t,d,v],j)=>
            btn('card'+j,(j===1?flag:'')+'<div class="tray">'+img(k)+t+'</div><span>'+d+'</span><small>'+v+'</small>','card'+(j===1&&relevant?' pick':''))).join('')+'</div>';
    }else if(s.mode==='folded')body+=btn('choose','升级 ×1','fold');
    else if(s.mode==='notice'&&s.unread){
        body+='<div class="alert">'+pic(focus)+'<div><strong>'+names[focus]+'等 2 组可换</strong><small class="quiet">仍在用冰火双生</small></div></div>';
    }else if(s.mode==='other'){
        body+='<div class="alert">'+img(s.card===2?'shield':'wind')+'<div><strong>'+(s.card===2?'坚甲升至 1 级':'流风斩升至 2 级')+'</strong><small>冰火双生仍在使用</small></div></div>';
    }
    return body;
}
function trial(){
    const i=s.trial;
    const key=['trial',i,s.boss,s.tier].join('_');
    const score=scores[key];
    const msg=i===3?s.boss?'没有其他目标，月轮命中但不导雷':'向附近目标传导 '+score.extra+' 次':i===2?s.boss?'首领免疫减速，保留原技能伤害':'下次月轮命中时减速':tips[i];
    return '<section class="panel trial"><div class="head"><strong>技能演示</strong><span>独立试炼 · 不消耗技能点</span>'+btn('return','×','','aria-label="返回图鉴"')+'</div>'+
        menu(names.map((v,n)=>pic(n)+v),'demo',i,'tabs')+menu(['密集小怪','单个首领'],'boss',s.boss,'hdr')+
        '<div class="target"><img alt="试招关键帧" src="art/sk03/'+key+'.webp"><p>本轮命中 '+score.hits+' 次　　总伤害 '+score.damage+'</p></div>'+
        menu(['一阶','二阶','三阶'],'tier',s.tier,'ctl')+'<div class="readout"><b>'+names[i]+' · '+['一阶','二阶','三阶'][s.tier]+'</b><p>'+msg+'</p></div>'+
        '<div class="ctl">'+btn('still','重播')+btn('still','0.5 倍速')+btn('still','暂停')+'</div><div class="subline">'+parts[i].map(k=>full[k]+' '+[2,4,5][s.tier]+' 级').join(' ＋ ')+'</div></section>';
}
function overlay(){
    if(!s.overlay)return '';
    if(s.overlay==='pause')return box('<h2>冒险暂停</h2><p>剑士 Lv.9　·　晨曦谷第三波</p>',btn('open','技能图鉴'+(s.unread?dot:''),'solid')+btn('dismiss','继续冒险','solid back'));
    if(s.overlay==='change')return box('<h2>更换追踪目标？</h2><div class="prize">'+pic(s.selected)+'<div>'+names[s.selected]+'<p>'+goal(s.selected)+'</p></div></div><p>将停止追踪'+names[s.tracked]+'，当前战斗搭配不变。</p>',btn('pin','确认改追','solid')+btn('dismiss','取消','solid back'));
    return box('<h2>交互稿说明</h2><p>'+s.overlay+'</p>',btn('dismiss','知道了','solid'));
}
function render(){
    const step=s.step,entry=flow[step];
    get('steps').innerHTML=flow.map(([name,tag],j)=>btn('jump'+j,'<span>0'+(j+1)+'</span>'+name+'<small>'+tag+'</small>',step===j?'on':'',mark(step===j))).join('');
    get('pick').value=step;
    get('next').innerText=step===5?'从头体验':'下一步 →';
    get('hint').textContent=entry[2];get('details').textContent=entry[3];
    get('tip').textContent='SK03 R1 交互稿 · '+entry[2];
    const scene=s.mode==='risk'?'risk':s.card<0?'choose':'field';
    screenEl.style.backgroundImage='url(art/sk03/'+scene+'.webp)';
    screenEl.innerHTML=(s.mode==='trial'?trial():['book','confirm'].includes(s.mode)?book():field())+overlay();
    if(s.mode==='confirm')screenEl.querySelectorAll('.seg button').forEach(b=>b.disabled=true);
    if(s.overlay)screenEl.querySelectorAll('button').forEach(b=>b.disabled=!b.closest('.dialog'));
}
function action(a){
    const m=a.match(/^([a-z]+)(\d+)$/);
    if(m){
        const n=+m[2];
        switch(m[1]){
            case 'jump': return jump(n);
            case 'row':select(n);break;
            case 'tab':select(rows[n][0]);break;
            case 'card':
                s.card=n;s.unread=n===1;s.step=2;
                return go(n===1?'notice':'other');
            case 'demo':s.trial=n;break;
            case 'tier':s.tier=n;break;
            case 'boss':s.boss=n;break;
        }
    }else switch(a){
        case 'track':
            if(s.selected===s.tracked){s.tracked=-1;s.note='已取消追踪 · 当前搭配不变'}
            else if(s.tracked>=0)s.overlay='change';
            else s.tracked=s.selected;
            break;
        case 'pin':s.tracked=s.selected;s.note='';s.overlay='';break;
        case 'dismiss':s.overlay='';break;
        case 'choose':s.step=1;return go('choose');
        case 'collapse':return go('folded');
        case 'pause':s.overlay='pause';break;
        case 'open':s.step=s.unread?4:0;select(s.unread&&![0,2].includes(s.tracked)?0:s.tracked>=0?s.tracked:s.applied);s.unread=false;return go('book');
        case 'swap':s.step=4;return go('confirm');
        case 'cancel':return go('book');
        case 'apply':s.applied=s.selected;s.unread=false;s.mode='book';s.note='已启用'+names[s.applied]+' · 等级和冷却保留';break;
        case 'close':s.step=s.card<0?1:2;return go(s.card<0?'choose':'field');
        case 'demo':s.step=5;s.trial=s.selected;return go('trial');
        case 'return':s.step=0;return go('book');
        case 'base':s.overlay='「技能与进化」沿用现有图鉴。本稿展示合并升级、追踪和试招。';break;
        case 'still':s.overlay='本页使用固定帧对照。正式试招沿用原有播放控制，审稿时可以切换两种靶位、六招与三阶。';break;
    }
    render();
}
document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');
    if(b&&!b.disabled)action(b.dataset.act);
});
get('pick').innerHTML=flow.map(([name],i)=>'<option value="'+i+'">0'+(i+1)+'　'+name+'</option>').join('');
get('pick').onchange=e=>jump(+e.target.value);
get('next').onclick=()=>jump((s.step+1)%flow.length);
get('reset').onclick=()=>jump(0);
function fit(){
    const scale=shot?1:Math.min(1,innerWidth/390,innerWidth<=805?Math.max(.74,(innerHeight-92)/693):Math.max(.8,(innerHeight-54)/693));
    get('viewport').style.cssText='width:'+390*scale+'px;height:'+693*scale+'px';
    screenEl.style.transform='scale('+scale+')';
}
window.addEventListener('resize',fit);
fit();jump(0);
