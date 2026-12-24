// FB01-C R1，沿用 B 组审稿 HUD、图集取帧与服务面板样式。只展示示例数据。
(() => {
    const art = '../client/assets/';
    const a = (x,y,w,h,html='',css='',cls='at') =>
        '<div class="'+cls+'" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;'+(h?'height:'+h+'px;':'')+css+'">'+html+'</div>';
    const txt = (x,y,w,s,size=15,c='',css='') => a(x,y,w,0,s,'font-size:'+size+'px;'+(c?'color:'+c+';':'')+css);
    const pill = (x,y,w,h,s,type='',css='') => a(x,y,w,h,s,css,'pill '+type);
    const btn = (x,y,w,h,s,type='',css='') => a(x,y,w,h,s,css,'btn '+type);
    const sym = (name,size=18,color='currentColor') => {
        const d={
            shield:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5Z M8 12l3 3 5-6',
            pin:'M12 22C8 17 4 13 4 9a8 8 0 1 1 16 0c0 4-4 8-8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
            marker:'M3 4h18v14H3z M6 8h12 M6 12h9 M12 18v4',
            map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3Z M9 2v17 M15 5v17',
            cross:'M6 6l12 12 M6 18 18 6',
            check:'M4 12l5 5L20 6',
            lock:'M5 10h14v11H5Z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3',
            crown:'M3 6l5 5 4-8 4 8 5-5-2 12H5Z M6 21h12',
            up:'M5 15l7-8 7 8 M12 7v14 M6 3h12',
            back:'M16 4 8 12l8 8',
            go:'M5 12h14 M12 5l7 7-7 7',
            time:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0 M12 6v6l4 2',
            camp:'M10 3 1 20h22L14 3 M8 20l4-7 4 7',
            auto:'M5 7a9 9 0 1 1-2 8 M5 2v6h6',
            alert:'M12 3 2 21h20L12 3 M12 9v5 M12 17v.5'
        };
        return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24"><path d="'+d[name]+'" fill="none" stroke="'+color+'" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    };
    const cut = (file,l,t,ratio,x,y,w,h,css='') => a(x,y,w,h,'<img alt="" draggable="false" src="'+art+file+'.webp" style="width:'+ratio+'px;left:'+(-l)+'px;top:'+(-t)+'px">',css,'sprite');
    const sp = (file,n,cols,x,y,w,h=w,css='') => cut(file,n%cols*w,Math.floor(n/cols)*h,cols*w,x,y,w,h,css);
    const token = (n,x,y,w,css='') => cut('map_frame',(518+n%2*130)*w/124,(1386+Math.floor(n/2)*128)*w/124,780*w/124,x,y,w,w,'filter:drop-shadow(0 2px 2px #49390757);'+css);
    const shadow = (x,y,w) => a(x-w*.35,y-w*.1,w*.7,w*.19,'','','at shade');
    const hero = (x=195,y=355,pose=0) => shadow(x,y,80)+(pose===3?sp('hero',0,1,x-60,y-94,118,103,'filter:drop-shadow(0 3px 2px #29332355)'):sp('hero_states',pose,3,x-44,y-86,88,88,'filter:drop-shadow(0 3px 2px #29332355)'));
    const stick = (run=false) => '<div class="joy'+(run?' run':'')+'"></div>';
    const material = (n,x,y,w) => sp('wardrobe_items',n,5,x,y,w,w).replace(art+'wardrobe_items.webp','art/fb01_b/wardrobe_items_hd.webp');
    const svg = (w,h,content) => '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
    const stroke = (path,c,w,dash='') => '<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
    const dot = (x,y,r,color) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="#fff9df" stroke-width="'+(r>4?2:1.25)+'" fill="'+color+'"/>';
    const arrow = (x,y,rot,s=1) => '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+s+')"><circle r="13" fill="#0e85c655"/><path d="M0-13 10 9 0 5-10 9Z" fill="#00a5f2" stroke="white" stroke-width="2.4" stroke-linejoin="round"/></g>';
    const head = (title,desc,hp=82,bad=false) =>
        '<div class="hud" style="left:10px;width:129px"><div class="face">'+cut('hero',29,20,94,0,0,39,39)+'</div><div class="bars"><span>Lv.20</span><i><u style="width:'+hp+'%"></u></i><i><u></u></i></div></div>'+
        '<div class="hud area" '+(bad?'style="background:linear-gradient(#694129,#4e2631);border-color:#efc275"':'')+'><span>'+title+'</span><small '+(bad?'style="color:#ffe09b"':'')+'>'+desc+'</small></div><div class="hud pause">Ⅱ</div>'+
        '<div class="hud bagicon"><img src="'+art+'icons/bag.svg" alt="">12 / 40</div>';
    function mini(mode='field',target=3){
        const camp=mode==='camp'||mode==='leave',hazard=mode==='boss';
        const river='M26 -5Q29 23 49 31T97 59',path='M42 42V'+(target<2?22:55)+'H'+(target%2?65:20);
        const marks=mode==='camp'?stroke(path,'#fff6b0',4)+stroke(path,'#037c71',2,'3 4')+stroke('M6 70H83','#066b59',2)+dot(26,78,3,'#d94e39')+dot(54,77,3,'#d94e39')+arrow(42,42,[-45,45,-135,135][target],.64):camp ? stroke('M-3 50H92','#fbf3ca',5)+stroke('M-3 50H92','#128f77',2)+dot(23,62,3,'#e74939')+dot(39,70,3,'#e74939')+dot(61,62,3,'#e74939')+arrow(43,mode==='leave'?59:37,177,.66) :
            stroke(river,'#e3ebae',16)+stroke(river,'#27afbf',12)+stroke(river,'#68d9de',7)+stroke('M44 38L53 24','#926243',12)+stroke('M44 38L53 24','#fad793',9)+
            (mode==='spirit'?'<circle cx="41" cy="54" r="15" fill="#a4ffe499" stroke="#047967" stroke-width="1.5"/>':'')+dot(17,37,3,'#ef4e3e')+dot(48,70,3,'#ef4e3e')+dot(62,58,3,'#ef4e3e')+
            (hazard?'<path d="M28 21 34 26 39 17 45 26 50 21 48 34H30Z" fill="#ffbe26" stroke="#993829" stroke-width="2"/>':dot(19,56,3,'#ef4e3e'))+
            arrow(38,53,hazard?0:36,.71);
        return '<div class="mini">'+cut('map_frame',0,1386*.175,780*.175,0,0,88,88)+a(0,0,87,87,svg(87,87,marks))+ (mode==='camp'?roles.map((_,i)=>friend(i,i%2?53:9,i>1?43:10,23)).join(''):token(0,camp?20:52,camp?7:9,camp?22:20))+'</div><div class="compass">北</div>'+pill(15,152,85,24,sym('map',14)+'地图','loc');
    }

    // 场景和角色均是审稿用美术，交易与导航只呈现分镜。
    const pos='text-align:left;', end='text-align:right;', gold='#754115', teal='#076f5c', red='#ac4220', blue='#173e4a', violet='#783ea3', gray='#586c66';
    const friend=(n,x,y,w,css='')=>a(x,y,w,w,'<img draggable="false" alt="" src="art/fb01_b/friends.png" style="width:300%;left:'+(-n%3*100)+'%;top:'+(-Math.floor(n/3)*100)+'%">',css,'sprite shine');
    const icon=(n,x,y,w)=>a(x,y,w,w,'<img alt="" src="'+art+'icons/'+n+'.svg" width="'+w+'" height="'+w+'">');
    const base=(x,y,w,h,html,css='')=>a(x,y,w,h,html,css,'at surface');
    const line=(y)=>a(14,y,332,1,'','','at ruler');
    const paper=(x,y,w,h,html,css='')=>a(x,y,w,h,html,css,'at panel');
    const label=(x,y,w,t,fg=teal,bg='#d8f0df',sz=13)=>txt(x,y,w,t,sz,fg,'background:'+bg+';border-radius:12px;line-height:23px;white-space:nowrap;');
    const sub=(x,y,w,s,size=14,color=gray,css=pos)=>txt(x,y,w,s,size,color,css+'font-weight:500;');
    const center=(y,s,size=16,c=blue)=>txt(12,y,332,s,size,c);
    const tab=(x,y,w,t,on)=>a(x,y,w,39,t,'','at fieldtab'+(on?' on':''));
    const tabs=(t,k,y=90)=>t.map((name,i)=>tab(15+i*(336/t.length),y,336/t.length-8,name,i===k)).join('');
    const tile=(n,x,y,w,q=1,css='')=>{
        const tint=['#afc0c8','#63d397','#6fb2fd','#ae70ea','#f1a456','#ffcb4d'][q];
        return a(x,y,w,w,material(n,2,2,w-8),'background:linear-gradient(140deg,'+tint+' 0%,#fff8df 99%);'+css,'at slotbg');
    };
    const stars=(x,y,w,h)=>[[.12,.25,17],[.22,.73,12],[.8,.24,18],[.92,.58,12],[.6,.08,11],[.74,.82,16],[.02,.53,11]].map(([u,v,r])=>a(x+w*u,y+h*v,r,r,'✦','font-size:'+r+'px','at spark')).join('');
    const roles=['商人','分解师','强化师','锻造师'];

    const mint='#e4f5e7', pale='#ffeadb', lilac='#f2e6fc';
    const action=(t,u='返回',kind='')=>btn(16,488,102,46,u,'ghost')+btn(127,488,214,46,t,kind);
    const facts=(y,rows)=>a(16,y,324,0,rows.map(([key,value,c])=>
        '<div><span>'+key+'</span><em style="color:'+(c||teal)+'">'+value+'</em></div>').join(''),'','at facts');
    const tag=(x,y,w,t,bad)=>label(x,y,w,t,bad?red:teal,bad?pale:mint,14);
    const status=(y,top,bottom,bad=false)=>base(16,y,324,68,
        txt(0,9,322,top,16,bad?red:teal)+txt(0,37,322,bottom,14,bad?'#804226':'#355e51'),
        'background:'+(bad?pale:mint));
    const guard=(y=439)=>center(y,sym('shield',18)+' 保留原件、强化 +11 和赤焰附魔',14,teal);
    const hud=(where,coins)=>pill(14,17,72,40,sym('map',17)+'地图')+
        pill(91,17,157,40,sym('shield',16)+where,'green')+
        pill(253,17,123,40,'<img src="'+art+'icons/coin.svg" alt="" width="23" height="23">'+coins,'gold','font-size:17px');
    function desk(n,title,desc,p,coins=1200,location='晨曦营地'){
        return hud(location,coins)+paper(15,100,360,562,
            (n<0?hero(62,65):friend(n,9,-29,103))+
            txt(114,15,192,title,21,teal,pos)+sub(114,49,207,desc,14)+
            pill(301,15,38,38,sym('cross',20),'','background:#8d633f')+line(80)+p);
    }
    function sword(y,state,broken=false,starter=false){
        let icon=tile(0,10,9,78,starter?2:3).replace('slotbg',broken?'slotbg dormant':'slotbg');
        if(broken)icon+=pill(24,67,50,23,sym('lock',14)+'留存','notice','font-size:12px;gap:1px');
        return base(15,y,326,98,icon+
            txt(99,13,220,starter?'初始晨风剑':'神器晨风剑 +11',18,starter?'#286592':violet,pos)+
            sub(99,40,220,starter?'稀有  ·  3 级  ·  免磨损':'12 级  ·  词条 +3  ·  赤焰 +4',14)+
            txt(99,65,218,state,15,broken?red:teal,pos));
    }
    const gauge=(x,y,w,p,c)=>a(x,y,w,11,a(0,0,w*p,11,'','border-radius:10px;background:'+c),
        'background:#d9cfbc;box-shadow:inset 0 2px 3px #23130655;border-radius:10px;overflow:hidden');
    function field(k){
        let s=head('晨曦谷 · 第3波','狩猎区　·　危险 1')+mini()+stick(true);
        for(const [x,y,i] of [[58,298,0],[123,229,1],[291,285,2],[339,381,0],[91,422,0],[296,205,1]]){
            s+=shadow(x,y+17,52)+sp('jelly_faces',i,3,x-26,y-24,52,47);
        }
        const [title,line1,line2,p]=[
            ['耐久偏低　20 / 100','武器攻击 45，暂不减攻','可找锻造师或首领精灵修理',.2],
            ['耐久耗尽　0 / 100','武器攻击 45 → 36（−20%）','额外磨损超过 50 才停用',0],
            ['额外磨损　50 / 50','再磨损 1 点就会停用','当前武器攻击 36，仍可修理',1],
            ['报废待修　额外磨损 51','初始剑接替，攻击 36 → 12','原剑、强化和附魔已保留',1]
        ][k];
        s+=hero(184,377,3)+a(17,444,356,97,
            tile(0,13,13,64,3)+txt(91,9,255,title,17,'#fff3b3',pos)+
            txt(91,35,255,line1,15,'white',pos)+txt(91,59,255,line2,14,'#ffefdc',pos)+
            gauge(15,84,322,p,k===0?'#ffcf54':'#fb754b'),
            'height:105px','at wave '+(k===0?'caution':'critical'))+
            pill(157,624,196,34,sym('pin',17)+'锻造师　·　晨曦营地','green','font-size:14px');
        return s;
    }
    function details(k){
        const [name,dur,wear,attack,total,time,hint]=[
            ['完好',100,0,45,125,'0 分钟','每战斗 30 秒，耐久减 1'],
            ['低耐久',20,0,45,125,'40 分钟','已提醒，仍提供全部攻击'],
            ['受损',0,0,36,116,'50 分钟','仅本剑攻击降低 20%'],
            ['受损',0,25,36,116,'62 分 30 秒','继续使用会增加额外磨损'],
            ['仍可用',0,50,36,116,'75 分钟','再磨损 1 点，原剑停用'],
            ['报废待修',0,51,0,92,'75 分 30 秒','初始剑接替，提供 12 攻击']
        ][k];
        const damaged=!dur,broken=k===5,fg=k===0?teal:red;
        const p=sword(94,broken?'已停用 · 原剑受保护':'已装备 · 基础攻击 38',broken)+
            tag(18,209,92,name,k>0)+txt(113,207,222,'耐久  '+dur+' / 100',18,fg,end)+
            gauge(20,241,316,dur/100,k?'#f3a022':'#07a788')+
            txt(20,262,300,'额外磨损  '+wear+'　·　超过 50 停用',15,damaged?red:gray,pos)+
            facts(297,[['原剑攻击',damaged?'45 → '+attack:'38 + 3 + 4 = 45',damaged?red:teal],
                ['角色总攻击','80 + '+(broken?12:attack)+' = '+total],
                ['累计有效战斗',time,gold]])+
            line(405)+center(416,hint,17,fg)+guard(449)+action(k===0?'耐久已满':broken?'找人重铸':'找人修理','返回',k===0?'off':'');
        return desk(-1,'武器详情','武器  ·  耐久与攻击',p,1200,'晨曦谷');
    }
    function backup(k){
        const starter=k===1,protect=k===3;
        let p=sword(94,starter?'已装备  ·  武器攻击 12':'额外磨损 51  ·  原剑停用',!starter,starter);
        if(k===2){
            p+=center(213,'选择维护地点',17)+[3,4].map((n,i)=>base(16,249+86*i,324,77,
                friend(n,8,4,68)+txt(85,10,235,i?'首领精灵 · 暂未出现':'锻造师 · 晨曦营地',16,i?gray:teal,pos)+
                sub(85,40,225,i?'击败首领后选「功能」':'可修理、重铸　·　86 米'))).join('')+guard()+action('导航到锻造师');
        }else if(protect){
            p+=status(213,'已排除这件神器','不会自动销毁，也不进入批量分解')+
                facts(299,[['装备状态','已卸下 · 受保护'],['保留内容','原件、强化、附魔'],['自行分解','须到分解台逐件确认',red]])+
                center(425,'确认分解后将无法重铸或换回',15,red)+action('继续保护','返回');
        }else if(starter){
            p+=facts(211,[['攻击贡献','12'],['耐久','永久免磨损'],['出售与分解','初始装备受保护',gold]])+
                status(334,'原剑仍在背包','重铸后可手动换回神器晨风剑')+guard()+action('查看原剑','分解','').replace('btn ghost','btn off');
        }else{
            p+=center(207,'原剑攻击 36 → 0',17,red)+sword(243,'已接替  ·  武器攻击 12',false,true)+
                status(357,'角色总攻击 116 → 92','原剑已卸下，仍在背包中')+guard()+action('查看重铸地点');
        }
        return desk(-1,starter?'初始武器':protect?'分解保护':'报废待修',starter?'武器  ·  兜底装备':'神器晨风剑  ·  已保留',p,1200,'晨曦谷');
    }
    function service(recast,k){
        const spirit=k===1||k===4||k===5;
        const low=k===(recast?3:2),short=recast&&k===2,expired=k===4,pending=k===5,success=!recast&&k===3;
        const value=recast?200:125,coins=low?80:success?1075:1200;
        let p=tabs(['修理','重铸'],+recast)+sword(143,success?'耐久已满  ·  攻击 45':recast?'报废待修  ·  原剑攻击 0':'耐久为零  ·  武器攻击 36',recast);
        if(expired||pending){
            p+=status(259,pending?'正在核对原订单':'精灵服务已结束',pending?'已提交，重连后查询同一笔交易':'未提交，未扣金币和握芯',true)+
                center(350,pending?'请勿重复付款':'回营后可找锻造师重铸',18)+
                center(385,pending?'余额与武器以查单结果为准':'初始剑仍可使用',14,gray)+guard()+action(pending?'查看订单':'回晨曦营地');
        }else if(success){
            p+=status(254,'修理完成 · 耐久 0 → 100','额外磨损 25 → 0，仍装备原剑')+
                facts(330,[['武器攻击','36 → 45'],['角色总攻击','116 → 125'],['已付金币','125  ·  余额 1,075',gold]])+guard(447)+action('继续冒险','查看原剑');
        }else{
            p+=facts(248,[['耐久  0 → 100','额外磨损 '+(recast?51:25)+' → 0'],
                [recast?'原剑攻击（待换回）':'武器攻击',recast?'0 → 45':'36 → 45'],
                [icon('coin',22,72,22)+'　　 金币',coins+' / '+value,low?red:gold],
                recast?[friend(8,19,101,31)+'　　 握芯',short?'1 / 2　差 1 份':'2 / 2',short?red:gold]:['修理计费','100 耐久 + 25 磨损',gold]])+
                center(392,short?'缺 1 份握芯，可向商人购买':low?'还差 '+(value-80)+' 金币，未扣款':recast?'修好后留在背包，自行换回':'修好后仍装备原剑，无需握芯',15,low||short?red:blue)+guard(433)+
                (short||low?btn(16,488,141,46,short?'找商人':'查看来源','ghost')+btn(168,488,173,46,short?'握芯不足':'金币不足','off'):
                    action(recast?'确认重铸':'确认修理','取消',recast?'sun':''));
        }
        return desk(spirit?4:3,spirit?'首领精灵 · 功能':'锻造师 · 保养',spirit?'武器维护  ·  同价办理':'营地砧台  ·  武器维护',p,coins,spirit?(expired?'服务到期':pending?'正在查单':'精灵  ·  剩 42 秒'):'晨曦营地');
    }
    function restored(k){
        const fail=k===3,equip=k===2,compare=k===1;
        let p=a(0,84,355,150,'','','at glow')+tile(0,123,94,110,3).replace('slotbg',fail?'slotbg dormant':'slotbg')+
            (fail?'':stars(74,88,208,128))+center(220,'神器晨风剑 +11',21,violet)+
            center(255,fail?'仍为报废待修，额外磨损 51':equip?'已装备  ·  耐久 100 / 100':'原件已修好  ·  耐久 100 / 100',16,fail?red:teal)+
            facts(288,fail?[['重铸未保存','未扣款 · 握芯未变',red],['当前装备','初始剑 · 攻击 12'],['角色总攻击','92']]:
                compare?[['武器攻击','12 → 45'],['角色总攻击','92 → 125'],['换下初始剑','留包 · 免磨损']]:
                equip?[['武器攻击','45'],['角色总攻击','125'],['初始晨风剑','已放回背包']]:
                [['原剑攻击','0 → 45'],['额外磨损','51 → 0'],['已付费用','200 金币 + 2 握芯',gold]])+
            status(401,fail?'原件仍在，稍后可重试':equip?'已换回神器晨风剑':compare?'确认替换初始晨风剑？':'已留在背包，仍用初始剑','原件、强化 +11 和赤焰附魔均保留',fail)+
            action(fail?'重新核价':equip?'继续冒险':compare?'确认换回':'对比并换回',equip?'查看详情':'返回');
        return desk(compare||equip?-1:3,fail?'保存失败':equip?'已换回':compare?'装备对比':'重铸完成',fail?'交易已撤回':'晨风剑  ·  重铸记录',p,fail?1200:1000);
    }
    const panels=[
        ['战斗中提醒',field,'',['耐久 20','耐久归零','磨损 50','磨损 51'],
            ['剩 20 点时短暂提醒，摇杆和战斗区保持可见。','攻击只减在这把剑上，其他槽位不变。','第 50 点仍能战斗，再磨损 1 点才停用。','自动换上初始武器，无须停下战斗。']],
        ['同一把晨风剑',details,'desk',['完好','低耐久','耗尽','磨损 25','磨损 50','磨损 51'],
            ['基础 38、词条 3、附魔 4，合计 45 攻击。','剩 20 点只提醒，角色总攻击仍为 125。','原剑 45 降至 36，总攻击从 125 降至 116。','额外磨损不重复减攻，可直接修理。','75 分钟时仍可修理，未到停用线。','75 分 30 秒停用，初始剑补上 12 攻击。']],
        ['停用与保护',backup,'desk',['初始接替','初始详情','去哪重铸','分解保护'],
            ['原剑保留在包里，强化与附魔都在。','初始武器免磨损，不能出售或分解。','营地可导航，精灵出现后也能办。','不自动销毁，主动分解须另行逐件确认。']],
        ['锻造师修理',k=>service(false,k),'desk',['营地报价','精灵报价','缺金币','修理完成'],
            ['磨损 25 的原剑，修好后仍在手中。','精灵的「功能」内办理，与营地同价。','金币不足时显示差额，不提交。','只收 125 金币，攻击和耐久恢复。']],
        ['报废后重铸',k=>service(true,k),'desk',['营地报价','精灵报价','缺握芯','缺金币','服务到期','断线查单'],
            ['报废后重铸原件，额外磨损清零。','精灵也能重铸，材料与营地一致。','握芯差 1 份，可找商人补齐。','金币不足，保留握芯和原件。','服务到期停止接单，保留回营入口。','已提交时先查原订单，不重复付款。']],
        ['修好再换回',restored,'desk',['重铸完成','换回对比','已换回','保存失败'],
            ['重铸不会自动换下初始剑。','先看两把剑的实际差值，再手动换回。','初始剑留包，原剑重新生效。','仅在核实未扣款后，才允许重试。']]
    ];

    const trace=(path,w=4)=>stroke(path,'#06525ab5',w+4)+stroke(path,'#fffdd9',w)+stroke(path,'#17cba0',w*.5,'4 6');
    const map=(html)=>'<div class="mini">'+cut('map_frame',0,1386*.175,780*.175,0,0,88,88)+
        a(0,0,87,87,svg(87,87,html))+'</div><div class="compass">北</div>'+pill(15,152,85,24,sym('map',14)+'地图','loc');
    const jelly=(x,y,n=0)=>shadow(x,y+18,50)+sp('jelly_faces',n,3,x-25,y-24,50,46);
    const direction=(x,y,rot=0)=>'<g transform="translate('+x+' '+y+') rotate('+rot+')">'+stroke('M-10 0 0-10 10 0 M-10 11 0 1 10 11','#055656',9)+stroke('M-10 0 0-10 10 0 M-10 11 0 1 10 11','#aaffef',4)+'</g>';
    const guide=(s)=>pill(142,598,232,44,sym('shield',19)+s,'green');
    function haven(k){
        if(!k)return head('晨曦营地',sym('shield',15)+' 安全区')+mini('camp')+stick()+
            pill(123,232,146,33,sym('shield')+'复活保护 8 秒','green')+
            pill(138,375,115,27,'南门 · 安全线','green','font-size:14px')+
            a(0,413,390,150,svg(390,150,trace('M195 1 Q195 32 225 59 T242 134')+direction(242,131,192)))+
            guide('出营教学路 · 无陷阱');
        return head('晨曦谷 · 第5波','首领已击败')+mini('spirit')+stick()+
            a(47,249,292,180,'','','at sigil')+hero(153,375)+friend(4,201,218,105)+
            pill(140,180,140,33,sym('shield')+'临时安全区','green')+
            a(0,382,390,160,svg(390,160,trace('M151 4Q148 67 197 94L232 125')+direction(230,125,135)))+
            jelly(83,504)+jelly(309,460,1)+guide('精灵服务　·　剩 52 秒');
    }
    function bridge(k){
        const xx=k?299:87;
        const stream='M44 0 V87',way='M12 59 H71';
        return a(0,0,390,693,'','background:center/230px auto repeat url('+art+'turf.webp)')+
            a(77,0,236,693,'','background:center/100% auto repeat-y url('+art+'brook.webp);mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent)')+
            a(48,240,294,207,'<img width="294" src="'+art+'bridge.webp" alt="">')+
            [[0,141,-42,94,118],[143,135,303,123,104],[278,120,-30,417,105],[406,105,306,505,85],[278,120,6,-15,96],[0,141,298,-34,122]].map(([top,h,x,y,w])=>
                cut('biomes',0,top*w/128,6*w,x,y,w,h*w/128,'mask-image:radial-gradient(ellipse 57% 55%,#000 76%,transparent)')).join('')+
            a(0,0,390,693,svg(390,693,trace('M35 353H357')+direction(354,353,90)))+
            hero(xx,352,3)+head('幽暗森林 · 第2波','河谷石桥')+
            map(stroke(stream,'#31adce',34)+stroke('M21 59H66','#8d6927',16)+stroke('M21 59H66','#ffdf8d',12)+trace(way,3)+arrow(k?66:20,59,90,.6)+dot(73,25,3,'#dd4a15'))+
            stick(true)+pill(133,207,126,35,sym('go')+'过桥直行','green')+guide('桥面与两端不放机关')+jelly(326,246,2)+jelly(58,548);
    }
    function priority(k){
        const before=k===1,after=k===2,x=after?295:173;
        const path='M173 395Q140 389 115 357L95 325';
        let s=head('第5波 · 果冻王',before?'生命 62%':'生命 62% · 震地',77,true)+stick(!before)+
            map(dot(32,23,6,'#ed8e20')+dot(14,32,3,'#cc3511')+(before?dot(48,53,6,'#e4491a'):
                '<circle cx="35" cy="45" r="14" fill="#f3543077" stroke="#ac3429" stroke-width="2"/>')+
                trace(before?'M37 59L23 46':'M37 59H72',3)+arrow(after?68:37,59,before?-30:90,.65))+
            shadow(160,278,108)+sp('creatures',5,3,104,176,112)+jelly(48,280)+jelly(316,503,2);
        if(before){
            s+=a(168,323,153,116,'','border-radius:55%;border:3px dashed #ffe994;background:#a54e3275;box-shadow:0 0 0 2px #713018')+
                a(208,358,82,49,'','background:#5a2b2988;border-radius:50%;border:2px dashed #ffe5ad')+
                a(211,243,70,72,'<img alt="" src="art/fb01_c/hazards.png" style="position:absolute;width:249px;left:-7px;top:-3px">','','sprite');
        }else{
            s+=a(68,292,190,169,'','background:radial-gradient(#ee44334d 42%,#ff65457d);border:4px solid #ce3127;box-shadow:inset 0 0 0 2px #ffeb9c;border-radius:50%');
        }
        return s+a(0,0,390,693,svg(390,693,(before?trace(path):'')+(after?'':direction(before?95:278,before?325:399,before?-32:90))))+
            hero(x,after?410:395,after?3:0)+
            pill(112,87,199,40,sym('alert',19)+ (before?'落石锁定 · 可左绕':after?'震地 · 已离开红圈':'震地 0.9 秒 · 向右躲'),'notice')+
            guide(before?'左侧通道畅通':'已取消重叠的落石');
    }
    const clear=[
        ['安全区与出口',haven,'gate',['复活落点','精灵圈'],
            ['门灯内、复活点和出营教学路保留安全空间。','临时服务圈、交互点和撤离路线一并留空。']],
        ['桥面与两端',bridge,'',['上桥','下桥'],
            ['桥头留出进退空间，路线顺着桥面通过。','下桥后仍有落脚空间，唯一窄路同样禁放。']],
        ['首领预警优先',priority,'',['首领起手','冲突前','已避开'],
            ['震地占用原退路时取消落石，右侧可走。','先有落石，玩家可向左绕。再看「首领起手」。','离开震地圈后，取消的落石不会补判。']]
    ];

    const names=['耐久耗尽后还能用多久','修理、重铸与换回','崖边与熔岩山脉','森林、冰原与墓地','为玩家留出退路'];
    const route=window.trapReview;
    const motion=route.scenes.map(sc=>[sc.title,null,'route',sc.labels,sc.notes,sc]);
    const all=[...panels,...motion,...clear],clocks=[];
    const board=new URLSearchParams(location.search).has('board');
    if(board)document.body.classList.add('board');
    const idOf=i=>'c'+String(i+1).padStart(2,'0');
    function createCard(parent,i){
        const [title,draw,css,labels,notes,scene]=all[i],el=document.createElement('article');
        el.id=idOf(i);
        const no='FB01-'+el.id.toUpperCase();
        if(scene)el.className='motion';
        el.innerHTML='<div class="cap"><b>'+no+'</b><span>'+title+'</span><a href="art/fb01_c/'+el.id+'_r1.png">看大图</a></div>'+
            '<div class="holder" role="button" tabindex="0"><div class="screen '+css+'" data-plate="'+no+' R1　·　概念稿待审"></div></div>'+
            (scene?'<div class="playback"><button>播放</button><button>重播</button><span></span><input type="range" step="1" min="0" max="'+scene.end+'" aria-label="'+title+'时间（毫秒）"></div>':'')+
            '<div class="controls">'+labels.map(n=>'<button>'+n+'</button>').join('')+'</div><p class="note" aria-live="polite"></p>';
        parent.append(el);
        const screen=el.querySelector('.screen'),holder=el.querySelector('.holder'),buttons=[...el.querySelectorAll('.controls button')];
        const set=k=>{
            if(draw){
                screen.className='screen '+(i===12&&k?'':css);
                screen.innerHTML=draw(k);
            }
            screen.dataset.frame=k;
            buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
            el.querySelector('.note').textContent=notes[k];
            holder.setAttribute('aria-label',title+' · '+labels[k]+(scene?'。点按播放或暂停':'。点按切换分镜'));
        };
        if(!scene){
            buttons.forEach((b,k)=>b.onclick=()=>set(k));
            holder.onclick=()=>set((Number(screen.dataset.frame)+1)%labels.length);
            set(0);
        }else{
            const [play,replay]=el.querySelectorAll('.playback button'),range=el.querySelector('input');
            const stamp=el.querySelector('.playback span');
            screen.innerHTML='<canvas width="780" height="1386"></canvas>'+
                head(scene.place+' · 第3波',scene.where).replace('Lv.20','Lv.'+scene.level)+
                '<div class="mini"><canvas class="maplayer" width="174" height="174"></canvas></div><div class="compass">北</div>'+
                pill(15,152,85,24,sym('map',14)+'地图','loc')+
                pill(112,83,201,43,sym('alert',18)+'<span></span>','notice msg')+
                a(125,118,175,5,'<i></i>','','at barline')+
                '<div class="joy drive"></div>'+pill(143,595,231,45,'','go');
            const render=route.bind(screen,scene);
            let time=0,started=0,frame=0,poster=true;
            const seek=t=>{
                time=Math.max(0,Math.min(Math.round(t),scene.end));
                const k=scene.cuts.filter(at=>time>=at).length-1;
                if(screen.dataset.frame!==String(k))set(k);
                screen.dataset.ms=time;
                range.value=time;
                stamp.textContent=time+' / '+scene.end+' ms';
                render(time,k);
            };
            function tick(now){
                seek(now-started);
                if(time<scene.end)frame=requestAnimationFrame(tick);
                else pause();
            }
            function pause(){
                cancelAnimationFrame(frame);
                frame=0;
                play.textContent=time===scene.end?'再播放':'播放';
                holder.setAttribute('aria-pressed','false');
            }
            function run(reset=false){
                if(reset||poster||time>=scene.end)seek(0);
                poster=false;
                cancelAnimationFrame(frame);
                started=performance.now()-time;
                play.textContent='暂停';
                holder.setAttribute('aria-pressed','true');
                frame=requestAnimationFrame(tick);
            }
            holder.onclick=play.onclick=()=>frame?pause():run();
            replay.onclick=()=>run(true);
            range.oninput=()=>{poster=false;seek(range.valueAsNumber);pause();};
            buttons.forEach((b,k)=>b.onclick=()=>{poster=false;seek(scene.stills[k]);pause();});
            clocks.push({el,run,pause,seek,scene});
            seek(scene.stills[scene.main]);pause();
        }
        holder.onkeydown=e=>{
            if(e.key===' '||e.key==='Enter'){e.preventDefault();holder.click();}
        };
    }
    function mount(){
        names.forEach((name,j)=>{
            const section=document.createElement('section');
            section.id=['wear','mend','fire','frost','clear'][j];
            const animated=j===2||j===3;
            section.innerHTML='<div class="rowhead"><div><span class="brand">无尽荒境</span><h2>'+name+'</h2></div><span class="stamp">FB01-C　R1　 /　手机概念稿 · 待审</span></div>'+
                (animated?'<div class="reviewbar"><button>三幕同播</button><button>全部暂停</button><p>青色虚线示意安全路线。各幕按原速播放一次，可拖动时间条检查。</p></div>':'')+
                '<div class="grid"></div>';
            document.querySelector('#review').append(section);
            for(let i=j*3;i<j*3+3;i++)createCard(section.querySelector('.grid'),i);
            if(animated){
                const [go,stop]=section.querySelectorAll('.reviewbar button');
                go.onclick=()=>clocks.filter(c=>section.contains(c.el)).forEach(c=>c.run(true));
                stop.onclick=()=>clocks.forEach(c=>c.pause());
            }
        });
        const fit=h=>h.firstChild.style.transform='scale('+h.getBoundingClientRect().width/390+')';
        const holders=[...document.querySelectorAll('.holder')];
        holders.forEach(fit);
        if(window.ResizeObserver){
            const observer=new ResizeObserver(changes=>changes.forEach(change=>fit(change.target)));
            holders.forEach(h=>observer.observe(h));
        }else window.addEventListener('resize',()=>holders.forEach(fit));
        document.addEventListener('visibilitychange',()=>{if(document.hidden)clocks.forEach(c=>c.pause());});
        document.body.dataset.loaded='true';
        if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
    route.ready.then(mount).catch(err=>{
        document.querySelector('main').textContent='图集加载失败，请保留 docs/art 和 client/assets 的相对位置。';
        console.error(err);
    });
})();
