// UX16 手机审稿所用固定分镜。所有操作都只改变当前页面里的示例。
const $=s=>document.querySelector(s);
const root=$('#review');
const art='art/ux16/';
const data={
    boss:['01','首领结算','一眼看清装备去了哪里，核对已到账的材料。','同一张卡展示装备、材料和碎片。左下保留摇杆，右下使用精灵服务。装备在地面时只有一个优先动作。'],
    bag:['02','背包管理','临近满包时提醒，按品质、部位和套装找装备。','保留八槽与负重。筛选只影响显示，分解前先区分晶石和精粹。战场容量提醒在有危险时让位。'],
    goal:['03','冒险目标','战场只留一个目标，展开手册再看成长路线。','玩家学会移动后再出现目标。保留原有技能追踪与地图导航，危险出现时收起，完成后只反馈一次。'],
    stats:['04','战斗统计','查看本次战斗的伤害来源、收获与探索进度。','从暂停页进入。默认看本次冒险，可以切到本次最近一场已击败的首领。联机只记录自己，不暂停房间。']
};
const cases={
    boss:{full:'背包已满',ground:'地面掉落',stored:'已入背包',worn:'已穿戴',blank:'装备胚',expired:'到期',small:'选卡让位',before:'原版对照'},
    bag:{items:'背包筛选',five:'剩余 5 格',two:'剩余 2 格',overflow:'背包已满',auto:'自动处理',materials:'材料用途'},
    goal:{book:'冒险手册',hint:'战场提示',fold:'已收起',danger:'首领预警',done:'目标达成',pair:'合招引导'},
    stats:{all:'本次冒险',last:'最近首领',finds:'战利品',party:'好友房',empty:'暂无记录',pause:'暂停入口'}
};
const notes={
    full:'先点「整理」看背包。精灵还在时可以就地找分解师。碎片和金币已经入账，地面装备仍按原计时回收。',
    ground:'点「定位」查看位置。离开精灵前先看距离，地面装备不会因打开地图而续时。',
    stored:'点「查看」比较这件晨风剑。穿戴需要玩家自己点确认，演示不会改变真实装备。',
    worn:'主按钮改为「对比」，可以看到自动替换前的装备与换回保护。',
    blank:'高阶掉落直接记入材料袋。点「查看胚」看同阶胚的用途，不出现定位或穿戴。',
    expired:'到期只移除未拾取的装备和对应导航，其他已到账奖励保留。',
    small:'升级卡展开时，结算收成一条。点摘要可查看奖励，待选点保留。',
    before:'原版模拟截图。碎片卡覆盖掉落操作，点「背包已满」对照相同情境。',
    items:'点品质、部位、套装来组合筛选，点装备看详情。筛出的件数与真实占用分开显示。',
    five:'建议首次达到 35 / 40 时只变更角标。点背包可以提前处理，不停战、不弹窗。',
    two:'建议 38 / 40 时出现一次轻提醒，可去调整自动分解。默认保持关闭。',
    overflow:'优先呈现眼前价值最高的在地装备与时限。满包不会自动清理旧装备。',
    auto:'点开关查看二次确认。沿用当前公共版白装规则，已批准的 EQ05 扩展范围另行接续。',
    materials:'自动分解白装获得晶石，分解师回收得到精粹。仅统一叫法，余额保持分开。',
    book:'点已开放的节点看详情。当前目标是击败果冻王，地图可查看所在战区进度。',
    hint:'点左侧图标查看目标，点右侧箭头收起。下方预留选卡区，右侧留给背包和转职。',
    fold:'只留一枚小徽章，点一下即可重新展开。关闭目标提示不影响其他导航。',
    danger:'使用归档预警场景作让位示意。隐藏目标提示，不遮住怪物招式、走位与血量。',
    done:'用现有碎片到账作为一次反馈，不再发一份首领奖励。下一步引导到营地。',
    pair:'给出一组接近完成的搭配。玩家自主追踪，不重排技能卡，不替换已有目标。',
    all:'点各行可查看伤害明细。有效伤害按命中实际扣血累计，示例为个人数据。',
    last:'只看本次最近一次击败的首领，从首次交战到击败。不会把整局小怪伤害算进来。',
    finds:'装备按实例去重，只统计实际获得。分解去向单列，未拾取装备不计入收获。',
    party:'只统计本人贡献，房间继续运行。服务端尚未同步的字段显示「待同步」。',
    empty:'没有战斗记录时，不展示虚构百分比或排行榜。返回即可继续移动。',
    pause:'统计与目标都收在二级入口，无需在战场额外常驻两枚新按钮。'
};
const img={item:'art/fb01_b/wardrobe_items_hd.webp',friend:'art/fb01_b/friends.png',gear:'../client/mini/assets/gear.webp'};
function sp(file,n,cols,rows,w,cls=''){
    const url=img[file]||'../client/assets/'+file+'.webp';
    return '<i aria-hidden="true" class="sprite '+cls+'" style="width:'+w+'px;height:'+w+'px;background-image:url('+url+');background-size:'+cols*100+'% '+rows*100+'%;background-position:'+(n%cols)*100/(cols-1)+'% '+(rows===1?0:Math.floor(n/cols)*100/(rows-1))+'%"></i>';
}
const item=(n,w=52)=>sp('item',n,5,6,w),buddy=(n,w=48)=>sp('friend',n,3,3,w),gear=(n,w=24)=>sp('gear',n,8,6,w),hero=(w=86)=>sp('hero_states',0,3,2,w),king=(w=70)=>sp('creatures',5,3,2,w);
const ic=(id,w=18)=>{const d={
    next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',down:'M5 9l7 7 7-7',close:'M5 5l14 14M5 19L19 5',
    tick:'M4 12l5 5L20 6',pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    shield:'M12 2L3 5v6q0 7 9 11 9-4 9-11V5ZM8 11l3 3 5-6',map:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3ZM8 2v17M16 5v17',
    pause:'M8 5v14M16 5v14',time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    star:'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z',flag:'M5 22V3q3-2 7 0t8 0v10q-4 2-8 0t-7 0',report:'M3 20h18M6 16V9m6 7V4m6 12v-5',
    auto:'M4 9a8.5 8.5 0 1 1 .6 8M4 3v6h6',up:'M5 12l7-7 7 7M12 5v15',restore:'M9 5l-6 6 6 6M4 11h10q7 0 7 9',
    compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-3 5-5 3 3-5Z',
    filter:'M3 4h18l-7 9v6l-4 2v-8Z',sword:'M3 21l5-5m-4-3 7 7m-4-5 10-12 4-1-1 5L9 17'
};return '<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d[id]+'" stroke="currentColor" stroke-width="'+(id==='pause'?4:2.3)+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'};
const rect=(x,y,w,h)=>'left:'+x+'px;top:'+y+'px;'+(w?'width:'+w+'px;':'')+(h?'height:'+h+'px;':'');
const at=(x,y,html,c='',style='')=>'<div class="at '+c+'" style="'+rect(x,y)+style+'">'+html+'</div>';
const btn=(id,t,c='btn',style='',label='')=>'<button type="button" data-act="'+id+'" class="'+c+'" style="'+style+'" '+(label?'aria-label="'+label+'"':'')+'>'+t+'</button>';
const sparks=(arr)=>arr.map(([x,y,w],i)=>at(x,y,'','spark',rect(x,y,w,w)+'animation-delay:-'+i*.3+'s')).join('');
const meter=(v)=>'<div class="meter"><i style="width:'+v+'%"></i></div>';
const shot=(n)=>'<div class="stretch frame"><img class="shot" src="'+art+n+'.png" alt=""></div>';
const portrait=()=>'<span class="portrait">'+hero(93)+'</span>';
const hud=(lv,zone,sub,cap,speed='1×')=>`
    <div class="hudtop spread"><div class="profile line lacquer">${portrait()}<div class="health">Lv.${lv}<i></i><i></i></div></div>
        <div class="zone lacquer"><span>${zone}<em>${sub}</em></span><b>${speed}</b></div>
        ${btn('stats:pause',ic('pause',21),'round lacquer','','暂停')}</div>
    <div class="mini"><div class="disk"><svg viewBox="0 0 90 90" width="90" height="90"><path d="M41 -6Q95 24 77 88" fill="none" stroke="#fff9cf" stroke-width="12"/><path d="M41 -6Q95 24 77 88" fill="none" stroke="#3fbecf" stroke-width="9"/><circle cx="24" cy="27" r="14" fill="#7db88e" stroke="white" stroke-width="2"/><g fill="#de5742" stroke="white" stroke-width="1.5"><circle cx="57" cy="22" r="3"/><circle cx="24" cy="65" r="3"/><circle cx="69" cy="64" r="3"/></g><path d="M37 37l20 8-20 8 4-8Z" stroke="white" stroke-width="2" fill="#188ebe"/></svg></div>
        ${at(11,14,sp('camp',0,2,2,28))}<span class="north center lacquer">北</span><b class="center lacquer">${ic('map',14)} 地图</b></div>
    ${btn('openbag','<img src="../client/assets/icons/bag.svg" alt="">'+cap+' / 40'+(cap>=35?'<span class="number">'+(cap===40?'满':'余 '+(40-cap))+'</span>':''),'bagentry at lacquer v')}`;
const wing='<svg viewBox="0 0 66 48"><path d="M66 34C43 12 20 18 2 3Q3 14 16 23L9 21Q14 33 31 34L23 36Q37 48 63 41Z" fill="#ffcc60" stroke="#fff4b3" stroke-width="2"/><path d="M7 9Q18 23 51 28Q23 17 7 9M18 26L56 33Q30 34 18 26M32 37L58 37Q44 42 32 37" fill="#fff7d3"/></svg>';
const wings='<span class="stars">'+wing+wing+'</span>';
function scene(boss,cap=12){
    const jelly=(x,y,w)=>at(x+3,y+w*.65,'','foot','width:'+w+'px;height:20px')+at(x,y,sp('jelly_faces',0,3,1,w));
    return '<div class="stretch grove"></div>'+[[0,-24,264,69],[1,306,177,48],[0,304,511,110],[1,12,657,57],[0,299,714,96],[1,89,156,42],[1,43,457,52],[1,286,611,46],[0,-16,523,62]].map(([n,x,y,w])=>at(x,y,sp('flora',n,3,3,w))).join('')+
        (boss?at(-6,208,sp('camp',0,2,2,112)):at(24,290,sp('camp',0,2,2,95)))+(boss?`
        <div class="safe"></div>${at(113,198,'','blaze','width:280px;height:238px')}
        ${at(203,246,buddy(4,106),'bounce drop-shadow')}${sparks([[219,276,17],[294,274,11],[269,232,15],[307,326,12],[225,334,9],[101,347,15],[291,377,16]])}`:
        jelly(285,276,54)+jelly(41,404,50)+jelly(218,475,50)+jelly(299,565,44)+jelly(116,560,46)+jelly(124,525,42))+
        at(boss?129:155,boss?365:421,'','foot','width:78px;height:25px')+at(boss?120:147,boss?284:336,hero(98),'drop-shadow')+
        hud(boss?12:7,boss?'晨曦谷 · 第5波':'晨曦谷 · 第4波',boss?'首领已击败':'狩猎区　·　危险 1',cap)+
        '<div class="joystick"></div>';
}
function victory(){return `<div class="victory"><div class="blaze at" style="top:-50px;width:270px;height:210px"></div>${wings}<span class="king">${king(90)}</span>
    <div class="ribbon"><b>果冻王已击败</b>${sparks([[16,-3,15],[214,-9,16],[202,49,9]])}</div></div>`;}
function bossPage(k){
    if(k==='before')return shot('spoils_full');
    const map={
        full:[40,'整理','tidy','满包 · 留在地面','余 86 秒'],ground:[21,'定位','locate','距离 12 米','余 90 秒'],
        stored:[22,'查看','view','已入背包','攻击 +4'],worn:[22,'对比','view','已自动穿戴','攻击 ↑4'],
        expired:[40,'已结束','','装备已消失','未拾取'],blank:[21,'查看胚','blankinfo','材料袋已入账','可替代纹章'],small:[40,'整理','tidy','满包','余 86 秒']
    };
    const [cap,cta,id,msg,tip]=map[k],blank=k==='blank',expired=k==='expired',ground=k==='ground'||k==='full';
    const base=(expired?scene(false,cap)+at(122,205,'本次首领收获','chip lacquer','padding:9px 22px;font-size:17px'):scene(true,cap)+victory())+(ground?at(315,354,item(0,48),'floor-item'):'');
    if(k==='small')return base+btn('boss:full',item(0,37)+'满包 · 晨风剑　86 秒'+ic('next'),'rewardMini lacquer')+
        btn('fairy','精灵服务　56 秒','btn sun','position:absolute;right:18px;top:567px')+
        '<div class="at row" style="top:643px;left:8px;gap:5px">'+['焰刃环','引雷剑','流风斩'].map((s,i)=>'<div class="tile center v" style="width:121px;height:95px">'+sp('skill_badges',i,3,1,45)+s+'</div>').join('')+'</div>';
    return base+`<div class="prize at paper"><div class="line gearline">
        <div class="itembox ${blank?'t3':'t2'}" style="${expired?'filter:grayscale(.8)':''}">${blank?buddy(8,59):item(0,63)}${sparks([[46,-7,18],[-5,44,15]])}</div>
        <div class="desc"><b class="name" style="${blank?'color:#80439c':''}">${blank?'神器装备胚 ×1':'稀有 · 晨风剑'}</b>
        <small style="margin-top:3px" class="${ground?'hot':'mint'}">${msg}</small><small>${tip}</small></div>
        ${id?btn(id,cta+ic('next',15),'btn '+(k==='full'?'sun':'')):'<span class="chip honey">已到期</span>'}</div>
        <div class="stash">${[[28,'金币 +120'],[29,'晶石 +5'],[30,'赤焰卡 +1']].map(([n,t])=>'<span class="line">'+gear(n,23)+t+'</span>').join('')}</div>
        ${btn('recipe','<span class="line">'+buddy(6,32)+'晨风碎片 +3</span><span class="sm mint">12 / 30'+meter(40)+'</span><span class="line gemlink">查配方'+ic('next',14)+'</span>','recipe')}
        <div class="groundnote">${({full:'先腾出一格，再靠近拾取',ground:'定位后沿地图指引拾取',stored:'已入包，查看后可选择穿戴',worn:'旧装已保护，可在背包里换回',expired:'金币与材料已保留',blank:'已放入材料袋，不占背包空间'})[k]}</div>
    </div>`+(expired?btn('stats:last','查看首领统计','btn service'):btn('fairy',buddy(4,45)+'精灵服务 <b>'+(k==='ground'?60:56)+' 秒</b>','btn sun service'));
}
const sets=['晨风','星砂','青岚'],slots=['武器','头盔','上衣','下装','鞋子','项链','戒指','手镯'],tiers=['普通','精良','稀有','神器','传说','史诗'];
const bagItems=Array.from({length:40},(_,i)=>{
    const n=[17,16,5,25,13,2,20,4,7,10,15,12,23,8,0,3,14,6,27,24,10,26,2,0,18,16,3,22,6,7,8,17,12,15,25,5,20,14,4,23][i];
    return {i,n,q:[4,3,2,1,5,2,4,0,3,2,1,4,1,2,3][i%15],set:Math.floor(n/10),slot:n%10===0?0:n%10-1};
});
const filters=[['品质',...tiers],['部位',...slots],['套装',...sets]];
let tab='boss',key='full',overlay='',filter=[0,0,0],page=0,auto=false,selection=0,capacity=40,origin='',showDone=false,tracked=false;
const route=s=>s.split(':');
const matches=t=>filter.every((f,i)=>!f||[t.q,t.slot,t.set][i]===f-1);
function previewOwner(){
    const lv=origin.startsWith('boss:')&&origin!=='boss:expired'?12:7;
    return '<div class="stretch sheetbg" style="bottom:330px"></div>'+at(75,61,'角色装备','','color:#fff;font-size:21px;text-shadow:0 1px 4px #174639')+
        at(116,104,'剑士　Lv.'+lv,'lacquer chip','width:158px;font-size:16px')+
        at(93,156,hero(204),'drop-shadow')+
        [10,2,3,4,5,6,7,8].map((n,i)=>at(i<4?20:313,129+i%4*63,item(n,49),'itembox t2','width:56px;height:56px')).join('')+
        at(22,390,'负重　28 / 32　　　 移速　158','lacquer center','width:346px;height:39px;border-radius:18px')
}
function inventory(){
    const list=bagItems.slice(0,capacity).filter(matches),pages=Math.max(1,Math.ceil(list.length/15));
    page=Math.min(page,pages-1);
    return `<div class="bagshot"></div>${origin?previewOwner():''}${btn('leavebag',ic('prev',22),'sand','position:absolute;left:15px;top:54px;width:44px;height:44px;border-radius:15px','返回')}
    <div class="paper bagbody fixed"><div class="spread tools"><h3>背包 <span class="${capacity>37?'hot':'mint'}">${capacity} / 40</span></h3>
    <div class="line">${btn('settings',ic('auto')+'自动')}${btn('sort',ic('filter',15)+'整理')}</div></div>
    <div class="filters">${filters.map((o,i)=>btn('filter-'+i,o[filter[i]]+ic('down',15),filter[i]?'sel':'')).join('')}</div>
    <div class="inventory">${Array.from({length:15},(_,idx)=>{
        const t=list[page*15+idx];
        if(!t)return '<span class="tile" style="height:53px;background:#e5d7b577"></span>';
        const status=t.i%9===0?'lock':t.i%7===1?'shield':t.i%4===2?'up':'';
        return btn('item-'+t.i,item(t.n,48)+(status?'<span class="badge '+(status==='up'?'':'held')+'">'+ic(status,13)+'</span>':''),'itembox t'+t.q,'',tiers[t.q]+sets[t.set]+slots[t.slot]);
    }).join('')}</div>
    <div class="bagfoot spread">${filter.some(Boolean)?btn('reset','重置 · '+list.length+'件','subtle'):btn('one','一键穿戴','btn sand')}
    <div class="line"><button class="page" aria-label="上一页" data-act="prev" ${page?'':'disabled'}>${ic('prev')}</button>${page+1}/${pages}<button class="page" aria-label="下一页" data-act="next" ${page+1<pages?'':'disabled'}>${ic('next')}</button></div>
    ${btn('recycle','快捷分解','btn')}</div></div>`;
}
function bagPage(k){
    if(['items','auto','materials'].includes(k))return inventory();
    const cap={five:35,two:38,overflow:40}[k];
    return scene(false,cap)+(k==='five'?'':k==='two'?`
        <div class="alertbox lacquer"><h3>背包还剩 2 格</h3><small>可自动处理新掉落的无用白装</small>${btn('settings','查看自动设置','btn sun')}</div>`:
        `<div class="at" style="left:270px;top:432px">${item(0,72)}</div>
        <div class="at paper" style="left:16px;top:521px;width:358px;padding:14px">
        <div class="line">${item(0,54)}<div class="desc"><h3>稀有 · 晨风剑</h3><small class="hot">背包已满　剩 5 秒</small></div>${btn('openbag','去整理','btn sun')}</div></div>`);
}
const titlebar=(title,back,action,icon='report')=>`<div class="titlebar spread">${btn(back,ic('prev',23),'','','返回')}<h2>${title}</h2>${btn(action,ic(icon,22),'','',icon==='report'?'战斗统计':'冒险目标')}</div>`;
function goalPage(k){
    if(k==='danger')return shot('boss_king_charge');
    if(k==='hint'||k==='fold')return scene(false)+`<div class="leaflet lacquer">${btn(k==='fold'?'goal:hint':'goal:book','<span class="icon">'+ic('flag',22)+'</span>'+(k==='fold'?'':'<span>挑战果冻王<small>本区第 4 / 5 波</small></span>'),'','',k==='fold'?'展开':'查看目标')}${k==='fold'?'':btn('goal:fold',ic('prev',16),'fold','','收起')}</div>`;
    if(k==='done')return scene(true)+victory()+`<div class="questcomplete paper"><span class="chip jade">${ic('tick')} 冒险目标完成</span>
        <h2 style="margin:8px 0">首次击败果冻王</h2><small>下个目标 · 去营地了解强化</small><div class="row" style="justify-content:center;margin-top:14px">${btn('goal:book','看手册','btn sand')}${btn('boss:stored','看本次收获','btn')}</div></div>`;
    const rows=[
        [sp('camp',0,2,2,41),'踏上旅途','移动并拾取经验球'],
        [item(0,42),'第一把武器','3 级后拾取初始武器'],
        [gear(43,41),'学会一组合招','两个原技能各升至 2 级'],
        [king(45),'挑战果冻王',showDone?'首次击败果冻王':'晨曦谷　·　第 4 / 5 波'],
        [buddy(2,43),'第一次强化','10 级后拜访强化师'],
        [buddy(7,40),'选择转职方向','15 级解锁'],
        [gear(39,41),'唤醒职业之力','转职后达到 30 级']
    ];
    const step=k==='pair'?2:showDone?4:3;
    return `<div class="stretch sheetbg"></div>${titlebar('冒险手册','goal:hint','stats:all')}
    <div class="questHero"><div class="blaze"></div>${wings}${buddy(4,110)}${sparks([[8,36,17],[103,19,18],[108,69,12]])}</div>
    <div class="paper pagecard"><div class="scrolltitle">晨曦谷 · 初次远行</div>
        <div class="spread" style="margin-top:8px"><b class="mint">冒险足迹</b><small>已完成 ${step} / 7</small></div>
        <div class="timeline">${rows.map(([img,name,s],i)=>btn('quest-'+i,`
            <span class="node ${i<step?'passed':''}">${i<step?ic('tick',16):i===step?ic('flag',15):i+1}</span>${img}
            <span class="desc"><b>${name}</b><small>${i===step&&step===2?(tracked?'已追踪 · 引雷剑还差 1 级':'天火雷暴 · 引雷剑还差 1 级'):s}</small>${i===step?meter(step===3?80:step===2?75:0):''}</span>
            ${i===step?'<span class="chip honey">当前</span>':i<step?'<small class="mint">已完成</small>':i<4?ic('next',16):ic('lock',16)}`,'questrow '+(i===step?'chosen':''))).join('')}</div>
        ${btn(step===2?'pairtip':step===3?'route':'camp',step===2?'查看合招路线':step===3?'查看首领战区':'查看营地路线','btn wide')}
    </div>`;
}
const attacks=[['焰刃环',30,37080,'#e88337'],['引雷剑',33,25956,'#8a68d0'],['流风斩',38,18540,'#1da590'],['天火雷暴',43,11124,'#ba5a49']];
const report={
    all:['晨曦谷 · 剑士','09:42',92700,186,36,3,[40,28,20,12]],
    last:['果冻王 · 第 5 波','00:19',540,1,1,0,[30,35,25,10]],
    party:['好友房 · 我的战绩','06:22',43680,102,22,'待同步',[45,25,15,15]],
    empty:['晨曦谷 · 剑士','00:00',0,0,0,0,[]]
};
const fmt=n=>n.toLocaleString('en-US');
function statsPage(k){
    if(k==='pause')return shot('game');
    const isBoss=k==='last',find=k==='finds',none=k==='empty';
    const [name,time,sum,kills,chain,chunks,pcts]=report[k]||report.all;
    const details=find?[['金币',gear(28,43),'+ 2,556','击杀与探索累计获得'],['晶石',gear(29,43),'+ 56','含自动分解 8 颗'],['晨风碎片',buddy(6,45),'+ 9','首领掉落 · 已入材料袋'],['闲置白装',item(5,44),'8 件','已自动分解，计入晶石']]:[];
    const values=find?[[14,'收入背包'],[3,'自动穿戴'],[8,'自动分解']]:[[kills,'击败'],[chain,'最高连斩'],[chunks,'新探区块']];
    return `<div class="stretch sheetbg"></div>${titlebar('战斗统计','stats:pause','goal:book','flag')}
    <div class="stathead"><div class="at" style="right:-2px;top:3px">${isBoss?king(129):hero(138)}</div>${sparks([[234,35,17],[210,96,18],[302,111,10]])}
        <h3>${name}</h3><b class="big">${fmt(sum)}<span>总伤害</span></b>
        <small class="line">${ic('time',15)} 战斗用时　${time}${k==='party'?' · 未暂停':''}</small>
    </div>
    <div class="paper results">
        <div class="segments">${[['all','本次冒险'],['last','最近首领'],['finds','战利品']].map(([v,s])=>btn(k==='party'||none?'limited':'stats:'+v,s,k===v||v==='all'&&(k==='party'||none)?'on':'')).join('')}</div>
        <div class="rowstats">${values.map(([n,s])=>'<div><b>'+n+'</b><small>'+s+'</small></div>').join('')}</div>
        <div class="spread sectionhead"><h3>${find?'本次所得':'伤害来源'}</h3><small>${find?'按去向分列':'有效伤害占比'}</small></div>
        ${none?'<div style="text-align:center;padding-top:20px">'+buddy(4,100)+'<h3>冒险即将开始</h3><small>首次命中后显示技能伤害</small></div>':find?
        details.map(([s,img,num,d])=>'<div class="line findrow">'+img+'<span class="desc"><b>'+s+'</b><small>'+d+'</small></span>'+num+'</div>').join(''):
        attacks.map(([s,n,,c],i)=>btn('damage-'+i,gear(n,36)+'<span class="desc"><span class="spread"><b>'+s+'</b><small>'+fmt(sum*pcts[i]/100)+'</small></span>'+meter(pcts[i])+'</span><strong>'+pcts[i]+'%</strong>'+ic('next',13),'reportline','--fill:'+c)).join('')}
        <div class="summary">${none||find?'':k==='party'?'仅统计本人 · 队伍仍在战斗':isBoss?'只计对果冻王造成的有效伤害':'合招附加伤害单列，原技能不重复计入'}</div>
        <div class="close-report">${btn('goal:book','冒险手册','btn sand')}${btn('goal:hint','继续冒险')}</div>
    </div>`;
}
const screens={boss:bossPage,bag:bagPage,goal:goalPage,stats:statsPage};
function pop(title,body,actions='',mascot=4,back='close'){
    return '<div class="overlay"><div class="stretch dim"></div><div class="dialog paper" role="dialog" aria-label="'+title+'"><span class="mascot">'+buddy(mascot,100)+'</span>'+btn(back,ic('close',19),'dismiss','','关闭')+'<h2>'+title+'</h2>'+body+(actions?'<div class="actions">'+actions+'</div>':'')+'</div></div>';
}
function panel(){
    const p=overlay;
    if(!p)return '';
    const ok=btn('close','知道了'),cancel=btn('close','取消','btn sand');
    const entry=(id,img,t,s,edge=ic('next'))=>btn(id,img+'<span class="desc"><b>'+t+'</b><small>'+s+'</small></span>'+edge,'tile infoitem');
    if(p.startsWith('filter-')){
        const i=+p.slice(-1);
        return pop('按'+filters[i][0]+'筛选','<div class="choicebox">'+filters[i].map((s,n)=>btn('select-'+i+'-'+n,(n?s:'全部')+(filter[i]===n?ic('tick',15):''),'choice '+(filter[i]===n?'chosen':''))).join('')+'</div>',btn('reset','清除所有筛选','btn sand'),0);
    }
    if(p==='settings')return pop('自动处理装备',
        '<div class="line tile">'+item(0,47)+'<div class="desc"><b>自动穿戴</b><small>补空位，有明确提升才换</small></div><span class="chip jade">开</span></div>'+
        entry('change',gear(29,43),'自动分解无用白装','仅新掉落 · 每件得 1 晶石','<span class="switch '+(auto?'on':'')+'"></span>')+
        '<p>保留有提升、套装和推荐装备。<br>不动背包中的物品和自动换下的旧装。</p>'+entry('materials',buddy(1,46),'晶石与精粹有什么区别？','打磨用晶石，强化用精粹'),btn('close','完成'),1);
    if(p==='ask')return pop('开启自动分解？','<div class="center line tile">'+item(5,55)+'无用白装 ×1　›　'+gear(29,35)+'晶石 +1</div><p>只处理之后新掉落且拾取的无用白装。<br>已有装备保留，分解后无法找回。</p>',btn('settings','取消','btn sand')+btn('enable','确认开启'),1,'settings');
    if(p==='materials')return pop('材料去向',entry('settings',gear(29,45),'晶石 · 打磨属性','自动分解无用白装，每件得 1 晶石')+entry('recycle',buddy(1,47),'精粹 · 提升强化等级','到营地或找首领精灵手动分解')+entry('recipe',buddy(6,45),'碎片 · 制作装备','集齐 5 枚同套碎片可合 1 枚纹章'),ok,2);
    if(p==='blankinfo')return pop('神器装备胚','<div class="tile">'+buddy(8,68)+'<h3>材料袋 +1</h3><p>制作神器时可代替全部纹章。<br>仍须完成委托并备齐金币和原材料。</p></div>',btn('recipe','查看配方'),3);
    if(p==='recipe')return pop('晨风剑配方','<div class="line tile">'+item(0,62)+'<div class="desc"><b>神器 · 晨风剑</b><small>握芯 ×12　金币 ×400</small></div></div><p>晨风碎片　12 / 30　·　可合 2 / 6 枚纹章</p>'+meter(40)+'<p>可用 1 件同阶胚替代全部纹章。<br>制作委托还需击败任意首领 1 次。</p>',btn('close','返回'),3);
    if(p==='fairy')return pop('首领精灵','<p>临时安全区 · 还剩 '+(key==='ground'?60:56)+' 秒</p>'+entry('recycle',buddy(1,48),'找分解师','回收闲置装备，获得精粹')+entry('recipe',buddy(3,48),'查看制作配方','使用晨风碎片或同阶胚')+entry('materials',buddy(2,48),'查看强化材料','了解精粹与晶石'),btn('close','返回战场'));
    if(p==='recycle')return pop('分解师 · 回收','<div class="line tile">'+buddy(1,55)+'<div class="desc"><b>手动分解获得精粹</b><small>锁定、已穿戴及受保护装备跳过</small></div></div><p>'+(origin.startsWith('boss:')&&origin!=='boss:expired'||tab==='boss'?'首领精灵在场，可在安全区处理。':'野外需要先回营地或找到首领精灵。')+'</p><small>这里只预览服务入口，不会移除装备。</small>',btn('close','返回背包','btn sand')+btn('materials','材料用途'),1);
    if(p==='one'||p==='sort')return pop(p==='one'?'一键穿戴':'整理背包','<p>本页筛选仅影响显示。正式操作仍需核对完整背包、移速与旧装保护。</p>',ok,0);
    if(p.startsWith('item-')){
        const x=bagItems[+p.slice(5)];
        return pop('装备详情','<div class="line tile">'+item(x.n,72)+'<span class="desc"><b>'+tiers[x.q]+' · '+sets[x.set]+slots[x.slot]+'</b><small>'+(x.i%9===0?'已上锁':x.i%7===1?'青玉盾 · 可换回':x.i%4===2?'有属性提升':'背包内装备')+'</small></span></div><p>关闭详情后保留筛选和页码</p>',btn('close','返回背包'),0);
    }
    if(p==='view')return pop(key==='worn'?'换装对比':'装备对比','<div class="line tile">'+item(0,70)+'<div class="desc"><b>稀有 · 晨风剑</b><small>攻击 +4　·　负重不变</small></div></div><p>'+(key==='worn'?'已自动穿戴。旧武器受青玉盾保护。':'穿戴后，替换的武器会回到背包。')+'</p>',cancel+btn(key==='worn'?'compare':'wear',key==='worn'?'查看旧装':'确认穿戴'),3);
    if(p==='compare')return pop('旧装保护','<div class="tile">'+item(10,65)+'<h3>星砂剑</h3><p>换回后攻击 −4 · 负重不变</p></div>',btn('close','保留当前装备'),3);
    if(p==='locate'||p==='navigating')return '<div class="stretch">'+shot('spoils_map')+btn('close',ic('close',24),'navback','','关闭地图')+btn('close','返回','btn sand mapreturn')+btn(p==='locate'?'navigating':'close',p==='locate'?'设为目的地':'已定位 · 返回','btn mapaction')+'</div>';
    if(p==='route'||p==='camp')return pop(p==='route'?'首领战区':'营地路线','<div class="tile">'+(p==='route'?king(78):sp('camp',0,2,2,87))+'<h3>晨曦谷 · 危险 1</h3><p>'+(p==='route'?'本区第 4 波，下波将出现果冻王。<br>跨区后波次单独推进。':'前往已发现的营地，10 级起可找强化师。')+'</p></div>',btn('goal:hint','返回战场')+(p==='route'?btn('goal:danger','预览下一波','btn sun'):''),4);
    if(p==='pairtip')return pop('天火雷暴','<div class="tile center line">'+gear(30,40)+'焰刃环 2　＋　'+gear(33,40)+'引雷剑 1</div><p>引雷剑还差 1 级。合招后，雷链可以引爆火种。追踪只标记已有候选。</p>',btn('close','稍后','btn sand')+btn('track',tracked?'取消追踪':'追踪这组'),4);
    if(p==='questinfo')return pop('冒险足迹','<p>'+['学会移动，靠近经验球自动拾取。','3 级时获得第一件武器，未拾取会一直保留。','两个原技能各达 2 级，解锁第一阶合招。','击败晨曦谷第 5 波首领果冻王。','10 级起，可到营地使用金币和精粹强化。','15 级起，可打开转职方向选择。','完成转职，30 级后可积攒能量释放觉醒。'][selection]+'</p>',ok);
    if(p==='pause')return pop('冒险暂停',entry('stats:all',hero(52),'战斗统计','本次冒险 · 最近首领 · 战利品')+entry('goal:book',buddy(7,49),'冒险手册','查看当前冒险目标'),btn('goal:hint','继续冒险'),4,'goal:hint');
    if(p==='limited')return pop('暂无记录','<p>'+(key==='party'?'好友房示例仅展示个人已同步数据。':'本次冒险尚未产生对应记录。')+'</p>',ok);
    if(p.startsWith('damage-')){
        const i=+p.slice(-1),[n,idx]=attacks[i],[,,, , , ,pc]=report[key];
        return pop(n,'<div class="tile">'+gear(idx,59)+'<h2>'+fmt(report[key][2]*pc[i]/100)+'</h2><small>个人有效伤害 · 占 '+pc[i]+'%</small></div><p>'+(i===3?'只统计合招额外造成的伤害。':'只统计原技能实际扣除的生命值。')+'<br>不重复计入其他技能或队友伤害。</p>',ok);
    }
    return '';
}
function change(t,k){
    tab=t;key=k;overlay=k==='auto'?'settings':k==='materials'?'materials':k==='pause'?'pause':'';
    if(t==='bag')capacity=({five:35,two:38,overflow:40})[k]||40;
    page=0;filter=[0,0,0];origin='';showDone=false;
}
function mode(t,k){change(t,k);sync()}
function sync(){
    history.replaceState(null,'','#'+tab+'/'+key);
    draw();
}
function go(id){
    if(id.includes(':')){
        const win=key==='done'&&id==='goal:book';
        change(...route(id));showDone=win;sync();return;
    }
    if(id.startsWith('select-')){const [,i,n]=id.split('-');filter[+i]=+n;page=0;overlay=''}
    else if(id.startsWith('quest-')){
        selection=+id.slice(-1);
        overlay=selection===2?'pairtip':selection===3&&!showDone&&key!=='pair'?'route':selection===4&&showDone?'camp':'questinfo';
    }else switch(id){
        case 'close':overlay='';if(['auto','materials'].includes(key))key='items';break;
        case 'openbag':case 'tidy':{
            const old=tab+':'+key,cap=tab==='bag'?capacity:tab==='goal'?12:({full:40,stored:22,worn:22,ground:21,blank:21,expired:40,small:40}[key]||40);
            change('bag','items');origin=old;capacity=cap;break;
        }
        case 'leavebag':return mode(...route(origin||'bag:two'));
        case 'next':page++;break;
        case 'prev':page=Math.max(0,page-1);break;
        case 'reset':filter=[0,0,0];page=0;overlay='';break;
        case 'change':if(auto)auto=false;else overlay='ask';break;
        case 'enable':auto=true;overlay='settings';break;
        case 'wear':return mode('boss','worn');
        case 'track':tracked=!tracked;overlay='';break;
        default:overlay=id;
    }
    sync();
}
function phone(t,k,live=false){
    const modal=live?panel():'';
    return '<div class="phone"><div class="stretch stage" '+(modal?'inert':'')+'>'+screens[t](k)+'</div>'+modal+'</div>';
}
function size(){
    for(const el of document.querySelectorAll('.scale>.phone'))
        el.style.transform='scale('+el.parentNode.getBoundingClientRect().width/390+')';
}
const starts={boss:'full',bag:'items',goal:'book',stats:'all'};
const url=t=>'#'+t+'/'+starts[t];
function draw(){
    const t=tab,k=key,a=data[t];
    if(!a){
        document.body.className='';
        root.innerHTML='<div class="heroIntro"><div><h1>晨曦谷冒险手册</h1><p>四组手机效果图，点任意一屏查看交互细节。</p></div><a class="action" href="#boss/before">对照原版结算 '+ic('next')+'</a></div><div class="deck">'+
            Object.keys(data).map(s=>'<a href="'+url(s)+'"><div class="cap"><span><i>'+data[s][0]+'</i>　'+data[s][1]+'</span>'+ic('next')+'</div><div class="scale" inert>'+phone(s,starts[s])+'</div><p class="homeDesc">'+data[s][2]+'</p></a>').join('')+'</div>';
    }else{
        root.innerHTML=`<div class="work">
        <div class="scale">${phone(t,k,true)}</div>
        <div class="info"><nav class="steps">${Object.keys(data).map(s=>'<a href="'+url(s)+'" class="'+(s===t?'active':'')+'">'+data[s][1]+'</a>').join('')}</nav>
        <div><div class="index">UX16-${a[0]}　/　R1</div><h1>${a[1]}</h1></div>
        <p>${a[3]}</p><section><h2>切换状态</h2><div class="switches">${Object.entries(cases[t]).map(([v,l])=>btn(t+':'+v,l,v===k?'on':'')).join('')}</div></section>
        <div class="case-note"><strong>${cases[t][k]}</strong><p>${notes[k]}</p></div>
        <div class="row"><a href="#home" class="outline">${ic('prev',15)} 四屏总览</a>${btn('reload','重置本组','outline')}</div>
        </div></div>`;
    }
    size();
}
function openHash(){
    let [t,k]=location.hash.slice(1).split('/');
    if(!Object.hasOwn(data,t)){tab='home';overlay='';capacity=40;showDone=false}
    else change(t,Object.hasOwn(cases[t],k)?k:starts[t]);
    draw();window.scrollTo(0,0);
}
function atlas(scenes){
    document.body.className='print';showDone=false;capacity=40;
    root.innerHTML='<div id="atlas">'+scenes.map(([t,k])=>{
        change(t,k);
        return '<article><h3><i>UX16-'+data[t][0]+' R1</i>'+data[t][1]+' · '+cases[t][k]+'</h3>'+phone(t,k,true)+'</article>';
    }).join('')+'</div>';
}
root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');
    if(!b||b.disabled||tab==='home')return;
    if(b.dataset.act==='reload'){auto=tracked=false;mode(tab,starts[tab]);return}
    go(b.dataset.act);
});
window.addEventListener('hashchange',openHash);
window.addEventListener('resize',size);
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(overlay)go('close');else location.hash='home'}});
openHash();
