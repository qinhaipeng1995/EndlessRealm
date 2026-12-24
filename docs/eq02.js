const get = id => document.getElementById(id);
const svg = (name, cls='') => '<svg class="'+cls+'" aria-hidden="true"><use href="#'+name+'"/></svg>';
const item = name => {
    const base = name.split('_').at(-1);
    const cell = ['sword','staff','helmet','armor','pants','boots','necklace','ring','bracelet'].indexOf(base);
    if(cell>=0) {
        const n=cell+(name.startsWith('star_')?10:name.startsWith('jade_')?20:0);
        return '<span class="item atlas" style="background-position:'+((n%5)*25)+'% '+(Math.floor(n/5)*20)+'%"></span>';
    }
    return '<img class="item" src="../client/assets/icons/'+name+'.svg" alt="">';
};
const shield = svg('ward');
const old = 'star_ring', current = 'ring';
const tag = '<span class="tag">'+shield+'刚换下</span>';
const check = '<span class="tick">'+svg('ok')+'</span>';
const lock = '<span class="dimmed">'+svg('padlock')+'</span>';
const safe = '<span class="dimmed">保</span>';
const both = (kind, label, state, extra='') => '<button class="'+kind+'" data-to="'+state+'" '+extra+'>'+label+'</button>';
const act = (label,state,style='') => both('act '+style,label,state);
const tile = (icon,quality,annotation='') => '<div class="tile '+quality+'">'+item(icon)+annotation+'</div>';
const actions = (left,right) => '<div class="actions">'+left+right+'</div>';
const message = (text,sub,extra='') => '<div class="notice '+extra+'">'+text+'<small>'+sub+'</small></div>';
const list = [
    [old,'plain'], ['jade_helmet','plain'], ['jade_boots','fine'], ['jade_bracelet','fine','locked'],
    ['jade_pants','plain','keep'],['jade_armor','plain','locked'],['star_boots','rare','keep'],['jade_sword','epic','keep'],
    ['star_armor','rare','keep'],['star_necklace','orange','keep'],['jade_boots','epic','keep'],['jade_armor','orange','keep'],
];
function grid(mode, extra=false) {
    const batch=mode==='batch', done=mode==='done';
    const pieces = batch ? list.concat([['jade_sword','epic','locked'],['jade_helmet','epic','keep'],['jade_pants','epic','keep']]) : list;
    return '<div class="grid">'+pieces.map(([icon,q,status],i)=>{
        const guarded=i===0&&!done, selected=batch&&(!i?extra:i===1||i===2);
        const stamp=selected?check:guarded?tag:status==='locked'?lock:batch?safe:'';
        const css='slot '+(done&&i===0?'rare':q)+(guarded&&!selected?' recent':'');
        const inside=item(done&&i===0?current:icon)+stamp;
        if (i===0&&!done) return both(css,inside,batch?(extra?'batch':'reason'):'compare','aria-label="星砂戒指，'+(batch?'查看保护':'换回对比')+'"');
        return '<div class="'+css+'">'+inside+'</div>';
    }).join('')+(batch?'':'<div class="slot empty"></div>'.repeat(3))+'</div>';
}
function bag(state){
    const done=state==='done';
    let toast=state==='bag'?'<div class="tip">'+shield+'刚换下的装备已保护</div>':'';
    if (done) toast='<div class="tip">'+svg('back')+'已换回星砂戒指<small>晨风戒指已放回背包</small></div>';
    return '<div class="slot worn '+(done?'plain':'rare')+'">'+item(done?old:current)+'<span class="spark">✦</span></div>'+toast+
        '<div class="hudstat"><div>'+item('sword')+'攻击 '+(done?54:59)+'</div><div>'+item('shield')+'防御 44</div><div>'+item('heart')+'生命 121</div></div>'+
        '<div class="inventory"><div class="bar"><strong>背包　12/40</strong><span>↻ 自动</span><span>整理</span></div>'+grid(done?'done':'bag')+'</div>'+
        '<div class="under row"><div class="fake">一键穿戴</div>'+both('fake butter','快捷分解',done?'reset':'batch')+'</div>';
}
function panel(cls,title,body,exit='bag'){
    return '<div class="scrim"></div><div class="dialog '+cls+'"><div class="title">'+title+'</div>'+
        (exit?both('close','×',exit,'aria-label="关闭"'):'')+body+'</div>';
}
function batch(extra){
    return panel('batch','快捷分解',
        '<div class="filters"><b class="on">✓ 普通</b><b class="on">✓ 精良</b><b>稀有</b><b>全部部位 ﹀</b></div>'+grid('batch',extra)+
        (extra?'<div class="msg em">已选刚换下的星砂戒指 · 再点可取消</div>':'<div class="msg em">'+shield+'刚换下的旧装已跳过 · 点盾牌查看</div>')+
        '<div class="total"><i>‹</i><span>已选 '+(extra?3:2)+' 件</span><span>'+item('stone')+'晶石 +'+(extra?4:3)+'</span><small>1/2</small><i>›</i></div>'+
        '<div class="hint">分解后无法找回</div>'+
        actions(act('取消','bag'),act('确认分解',extra?'confirm':'skip','main')));
}
function reason(){
    return panel('protect','旧装保护',
        '<div class="jewel"><span class="glint">✦</span><span class="glint right">✦</span>'+tile(old,'plain',shield)+'</div>'+
        '<div class="name"><b>普通</b>星砂戒指</div><div class="desc">Lv.23　 · 　攻击 +10　 · 　戒指</div>'+
        message('这是刚自动换下的戒指','默认保留，仍可在背包中换回。')+
        '<div class="hint">加入本次分解可得晶石 +1，需返回清单确认。</div>'+
        actions(act('继续保护','batch','secondary'),act('仅本次选中','extra','warn')),'batch');
}
function pickup(){
    return '<span class="counter">12/40</span>'+both('pickup',
        tile(current,'rare')+'<span><strong><b>已换上</b>稀有 · 晨风戒指</strong><small>攻击 +5　·　旧装已保护</small></span><span class="peek">对比 ›</span>','compare');
}
function pair(){
    return '<div class="pair"><div class="box"><span class="boxlabel">当前穿戴</span>'+tile(current,'rare')+
        '<div class="name">晨风戒指</div><small>稀有 · Lv.23</small></div><div class="box old"><span class="boxlabel">换回旧装</span>'+
        tile(old,'plain',shield)+'<div class="name">星砂戒指</div><small>普通 · Lv.23</small></div><span class="arrow">'+svg('go')+'</span></div>';
}
function compare(state){
    const row=(icon,k,n,flag='')=>'<div class="col"><span>'+item(icon)+k+'</span><strong class="'+flag+'">'+n+'</strong></div>';
    const head='<div class="msg">戒指 · 本次自动换装</div>'+pair()+
        '<div class="sides"><span>换回后的全身属性</span><span class="loss">攻击 −5</span></div><div class="stat">'+row('sword','攻击','59 → 54','loss')+row('shield','防御','44 不变')+row('heart','生命','121 不变')+'</div>'+
        '<div class="msg">套装奖励不变　·　轻甲精通 3/4 不变</div>';
    let body=message('晨风戒指将放回背包','两件互换，不额外占用背包格。')+
        actions(act('保留当前','bag'),act(svg('back')+'一键换回','sync','secondary'));
    if(state==='sync')body=message('正在同步换装结果…','请稍候，等待服务器确认。')+'<div class="actions"><button disabled class="act stop">正在换回…</button></div>';
    if(state==='changed')body=message('本次换装记录已失效','该部位已变动，请查看当前装备。','caution')+actions(act('返回背包','bag'),'<button disabled class="act stop">无法换回</button>');
    if(state==='error')body=message('换回未完成，原装备已保留','保存失败，请稍后重试。','caution')+actions(act('返回背包','bag'),act('重试','sync','secondary'));
    if(state==='full')body=message('背包已满，仍可直接换回','沿用旧装所在格，不增加占用。')+actions(act('保留当前','bag'),act(svg('back')+'一键换回','sync','secondary'));
    const stale=state==='changed';
    const display=stale ? head.replace('戒指 · 本次自动换装','戒指 · 仅展示上次记录').replace('当前穿戴','当时穿戴').replace('换回旧装','当时旧装').replace('换回后的全身属性','上次对比结果') : head;
    return panel('compare'+(stale?' stale':''),stale?'上次对比':'换回对比',display+body,state==='sync'?'':'bag');
}
function finalCheck(state){
    if (state==='confirm') return panel('protect','含受保护的旧装',
        '<div class="jewel">'+tile(old,'plain',shield)+'</div>'+
        message('星砂戒指也会被分解','分解后无法找回，也不能再换回。','caution')+
        '<div class="desc">共 3 件　 ·　晶石 +4</div>'+
        actions(act('返回清单','extra'),act('仍要分解','discard','warn')),'extra');
    const kept=state==='skip';
    return panel('protect','分解完成',
        '<div class="jewel">'+tile('stone','rare')+'</div>'+
        message(kept?'已分解 2 件 · 晶石 +3':'已分解 3 件 · 晶石 +4',kept?'星砂戒指仍在背包中，保护不变。':'本次已包含星砂戒指，换回记录已清除。')+
        '<div class="actions">'+act('结束演示','reset','secondary')+'</div>','reset');
}
function render(state){
    let inside=state==='field'?pickup():bag(state);
    if (state==='batch'||state==='extra')inside+=batch(state==='extra');
    if (state==='reason')inside+=reason();
    if (['compare','sync','changed','error','full'].includes(state))inside+=compare(state);
    if (['confirm','skip','discard'].includes(state))inside+=finalCheck(state);
    if (state==='full')inside=inside.replace('12/40','40/40');
    if(!['bag','field','done'].includes(state)) inside='<div inert>'+inside.replace('<div class="scrim">','</div><div class="scrim">');
    return '<div class="phone '+(state==='field'?'field':state==='done'?'success':'')+'">'+inside+'</div>';
}
const pages=[
    ['旧装保护','ward','刚换下的装备，默认留在背包',[
        ['bag','旧装有标记','青玉盾标记最近换下的旧装。'],
        ['batch','快捷分解默认跳过','只选中另外两件，预计获得 3 颗晶石。'],
        ['reason','保留，或只选这一次','点盾牌查看原因，选中后仍需确认。'],
    ]],
    ['一键换回','back','看清变化，再决定穿哪件',[
        ['field','战场点「对比」','沿用原拾取卡，战斗中不会直接换回。'],
        ['compare','对比新旧装备','攻击会少 5 点，套装与精通不变。'],
        ['done','换回成功','旧戒指重新穿上，新戒指放回原格。'],
    ]],
    ['特殊情况','ward','手动选中旧装、装备变动与保存失败',[
        ['extra','手动选中旧装','再次点选戒指可撤销，不改变后续保护。'],
        ['changed','装备已经变化','旧对比过期，先回背包查看。'],
        ['error','保存没有成功','维持原穿戴，确认失败后可以重试。'],
    ]],
];
const all={bag:'背包标记',batch:'快捷分解',reason:'保护原因',extra:'手动选中',confirm:'旧装确认',field:'战场入口',compare:'换回对比',full:'满包互换',sync:'等待同步',done:'换回结果',changed:'装备变化',error:'保存失败'};
const notes={bag:'点第一格的星砂戒指查看对比，或点底部「快捷分解」。',batch:'点带青玉盾的旧戒指，查看它为什么没有被勾选。',reason:'选择「仅本次选中」，回到清单后仍需确认。',extra:'旧戒指已加入本次清单。再点第一格可撤销，点「确认分解」看风险提示。',field:'点底部拾取卡进入对比，提示消失后也可以从背包进入。',compare:'点「一键换回」查看成功反馈，或点「保留当前」保持原样。',done:'换回完成，旧记录用完。演示可通过上方按钮重新开始。',sync:'等待确认时禁止重复操作。',changed:'这是上次对比的快照，装备变化后不可直接换回。',error:'演示明确失败后的重试。',full:'背包满时用原来的格子交换，不需要提前清包。',confirm:'这里仅演示再次确认，不会分解任何装备。',skip:'仅演示分解结果，不会分解任何装备。',discard:'仅演示主动选择旧装备后的结果，不会写入存档。'};
const device = state => '<div class="shell"><div class="screen" data-state="'+state+'">'+render(state)+'</div></div>';
function scale(){
    document.querySelectorAll('.screen').forEach(el=>el.firstElementChild.style.transform='scale('+el.getBoundingClientRect().width/390+')');
}
const timers=new WeakMap();
function change(screen,state,advance=true){
    if(state==='reset'){if(screen.closest('footer')){change(screen,'bag');return} change(screen,screen.closest('figure').dataset.initial);return}
    clearTimeout(timers.get(screen));
    screen.innerHTML=render(state);
    screen.dataset.state=state;
    if(screen.closest('footer')) {
        get('description').textContent=notes[state]||'';
        for(const b of get('states').children)b.setAttribute('aria-pressed',b.dataset.scene===state);
    }else{
        const fig=screen.closest('figure');
        if(!fig.dataset.original)fig.dataset.original=fig.querySelector('figcaption').innerHTML;
        fig.querySelector('figcaption').innerHTML=state===fig.dataset.initial?fig.dataset.original:'<div class="caption">'+(all[state]||'预览')+'</div><p><button data-restore>恢复本幅画面 ↻</button></p>';
    }
    scale();
    if(state==='sync'&&advance)timers.set(screen,setTimeout(()=>change(screen,'done'),780));
}
let index=0;
function show(n){
    index=n;
    const [title,symbol,slogan,shots]=pages[n];
    get('sheet').innerHTML='<section class="sheet"><div class="mast">'+svg(symbol,'medal')+'<div class="intro"><small>无尽荒境　/　装备　·　'+title+'</small><h2>'+slogan+'</h2></div><strong class="serial">EQ02-0'+(n+1)+'　R1　·　手机概念稿</strong></div><div class="columns">'+shots.map(([key,name,text],i)=>'<figure data-initial="'+key+'">'+device(key)+'<figcaption><div class="caption"><i>0'+(i+1)+'</i>'+name+'</div><p>'+text+'</p></figcaption></figure>').join('')+'</div></section>';
    [...get('pages').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
    get('trial').innerHTML=device(shots[0][0]);
    change(get('trial').querySelector('.screen'),shots[0][0]);
    scale();
}
get('states').innerHTML=Object.entries(all).map(([key,label])=>'<button data-scene="'+key+'">'+label+'</button>').join('');
get('pages').innerHTML=pages.map(([title],i)=>'<button data-p="'+i+'">'+title+'</button>').join('')+'<button data-reset>重置画面</button>';
document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-p'))show(+b.dataset.p);
    if(b.hasAttribute('data-reset'))show(index);
    if(b.hasAttribute('data-restore')){ const f=b.closest('figure'); change(f.querySelector('.screen'),f.dataset.initial); }
    if(b.dataset.scene)change(get('trial').querySelector('.screen'),b.dataset.scene,false);
    if(b.dataset.to)change(b.closest('.screen'),b.dataset.to);
});
const args=new URLSearchParams(location.search);
if(args.get('capture')==='1')document.body.classList.add('capture');
show(Math.max(0,Math.min(2,Number(args.get('page'))||0)));
window.addEventListener('resize',scale);
document.fonts.ready.then(scale);

