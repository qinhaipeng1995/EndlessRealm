// FB01-B R1。仅用于审稿的固定分镜，不载入游戏逻辑或存档。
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
    const overlay = (html,style='') => a(0,0,390,693,html,style);
    const stick = (run=false) => '<div class="joy'+(run?' run':'')+'"></div>';
    const material = (n,x,y,w) => sp('wardrobe_items',n,5,x,y,w,w).replace(art+'wardrobe_items.webp','art/fb01_b/wardrobe_items_hd.webp');
    const svg = (w,h,content) => '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
    const stroke = (path,c,w,dash='') => '<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
    const dot = (x,y,r,color) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="#fff9df" stroke-width="'+(r>4?2:1.25)+'" fill="'+color+'"/>';
    const arrow = (x,y,rot,s=1) => '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+s+')"><circle r="13" fill="#0e85c655"/><path d="M0-13 10 9 0 5-10 9Z" fill="#00a5f2" stroke="white" stroke-width="2.4" stroke-linejoin="round"/></g>';
    const head = (title,desc,hp=82,bad=false) =>
        '<div class="hud" style="left:10px;width:129px"><div class="face">'+cut('hero',29,20,94,0,0,39,39)+'</div><div class="bars"><span>Lv.12</span><i><u style="width:'+hp+'%"></u></i><i><u></u></i></div></div>'+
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
    const cash=(x,y,v,c=gold)=>icon('coin',x,y,22)+txt(x+25,y-1,100,String(v),17,c,pos);
    const tab=(x,y,w,t,on)=>a(x,y,w,39,t,'','at fieldtab'+(on?' on':''));
    const tabs=(t,k,y=90)=>t.map((name,i)=>tab(15+i*(336/t.length),y,336/t.length-8,name,i===k)).join('');
    const meter=(x,y,w,f)=>a(x,y,w,8,'<div style="width:'+Math.round(f*100)+'%"></div>','','at meter');
    const tile=(n,x,y,w,q=1,css='')=>{
        const tint=['#afc0c8','#63d397','#6fb2fd','#ae70ea','#f1a456','#ffcb4d'][q];
        return a(x,y,w,w,material(n,2,2,w-8),'background:linear-gradient(140deg,'+tint+' 0%,#fff8df 99%);'+css,'at slotbg');
    };
    const stars=(x,y,w,h)=>[[.12,.25,17],[.22,.73,12],[.8,.24,18],[.92,.58,12],[.6,.08,11],[.74,.82,16],[.02,.53,11]].map(([u,v,r])=>a(x+w*u,y+h*v,r,r,'✦','font-size:'+r+'px','at spark')).join('');
    const bar=(x,y,w,t)=>a(x,y,w,27,t,'display:grid;place-items:center;font-size:13px;color:#fff5cc;font-weight:800;background:linear-gradient(#197d6a,#14574b);border:1px solid #fff4c6;border-radius:13px;box-shadow:0 2px 3px #18422839;');
    const roles=['商人','分解师','强化师','锻造师'];
    function lobby(k){
        const active=[3,0,1,2][k]; let s=head('晨曦营地',sym('shield',14)+' 安全区')+mini('camp',active)+stick();
        // 头像和脚下圈使用同一个选中目标。
        const dx=[123,275,112,276],dy=[265,265,485,485];
        s+=a(dx[active]-48,dy[active]-26,96,27,'','','at target');
        s+=roles.map((t,i)=>pill(dx[i]-40,dy[i],80,29,t,i===active?'green':'merchant','box-shadow:0 2px 3px #072b4433')).join('');
        const subheads=['买入辅料 · 出售装备','拆解闲置装备 · 回收精粹','打磨属性 · 强化装备','查配方 · 做装备 · 修武器'];
        s+=pill(138,555,226,31,subheads[active],'','font-size:14px')+btn(144,599,215,48,'找'+roles[active]+sym('go',18),'sun');
        return s;
    }
    function forest(){
        let s=head('晨曦谷 · 第5波','首领已击败')+mini('spirit');
        s+=a(53,249,285,166,'','','at sigil')+a(68,258,255,147,'','border:2px dashed #e4fff2aa;border-radius:50%');
        s+=friend(6,31,295,41)+friend(6,316,295,41)+hero(143,364)+shadow(245,332,84);
        s+=a(168,166,160,156,'','','at glow')+friend(4,184,185,120)+stars(164,173,147,137);
        return s;
    }
    function light(k){
        if(k===3)return head('晨曦谷 · 第5波','首领已击败')+mini('quiet')+hero(165,370)+stick()+pill(91,423,216,34,'附近没有安全的停靠点','gold')+btn(151,588,205,46,'回营地整备','sun');
        const late=k===1, gone=k===2;
        let s=gone?head('晨曦谷 · 第6波','狩猎区 · 危险 1')+mini('quiet')+hero(174,362):forest();
        s+=stick()+a(114,85,201,63,txt(0,7,197,'果冻王已击败',18,'#fff4b7')+txt(0,33,197,'第 5 波　·　个人奖励',13,'#f5fcdd'),'','at wave');
        if(!gone)s+=pill(183,303,126,30,sym('shield',15)+(late?'还剩 10 秒':'临时安全区'),late?'gold':'green','font-size:14px');
        s+=a(25,433,340,87,friend(6,9,15,53)+txt(68,11,253,'晨风碎片  +3',17,'#fff8cd',pos)+
            txt(68,39,200,'已入材料袋　30 / 30',13,'#ddfff0',pos)+meter(68,62,159,1)+label(244,28,77,'查配方 ›','#6e390e','#ffda89',14),'','at wave');
        if(gone) s+=pill(102,371,188,34,'精灵已离开 · 奖励已保存')+btn(148,592,209,48,'查看回营路线','sun');
        else s+=pill(157,551,187,30,late?'即将离开 · 请尽快整备':'队友可继续冒险',late?'gold':'','font-size:13px')+btn(145,591,216,50,sym('time',19)+'精灵服务　'+(late?'10':'60')+' 秒','sun');
        return s;
    }
    const iconAt=(i,x,y,d)=>i===5?sp('camp',1,2,x,y,d):i===1?sp('camp',2,2,x,y,d):friend([1,4,2,0,3,4][i],x,y,d);
    function spriteMenu(k){
        const late=k===3;
        let s=head('晨曦谷 · 第5波','首领已击败')+hero(143,364)+'<div class="dim"></div>'+pill(14,77,80,38,sym('map',17)+'地图');
        let p=txt(0,27,348,['首领精灵','选择传送营地','常用功能','本次服务已结束'][k],23,teal)+
            center(64,k===1?'只传送自己，队友留在原地':late?'已提交的操作可在营地查结果':'临时安全区　·　剩余 52 秒',14,gray);
        if(k===0||k===2){
            const row=k===0?['分解','功能','强化','购买','锻造','传送']:['配方册','制作委托','修理','继承','装备整理','返回'];
            const note=k===0?['回收精粹','修理与委托','提升等级','买入与出售','制作装备','返回营地']:['查材料','查看进度','武器耐久','转移强化','整理背包','全部服务'];
            for(let i=0;i<6;i++){
                const x=14+(i%3)*110,y=100+Math.floor(i/3)*123;
                const pic=k===0?iconAt(i,21,4,60):i===0?friend(7,20,6,56):i===4?icon('bag',24,10,50):i===5?friend(4,20,4,59):iconAt([3,1,4,2][i],21,4,60);
                p+=base(x,y,102,114,pic+txt(0,64,100,row[i],16,blue)+sub(0,88,100,note[i],12,gray,'text-align:center;'),'background:linear-gradient(#fffef9,#faf0da);border-bottom:3px solid #e6c899');
            }
            p+=btn(23,358,303,46,k===0?'继续冒险':'返回精灵服务',k===0?'':'ghost');
        }else if(k===1){
            p+=base(18,99,312,88,token(0,11,7,70)+txt(94,17,197,'晨曦营地',18,teal,pos)+sub(94,48,207,'已绑定　·　安全区')+txt(274,31,27,sym('check',21),16,teal),'background:#e3f5df;border:1.5px solid #6dbc8a');
            p+=base(18,199,312,84,token(0,11,7,66)+txt(94,14,210,'幽暗森林营地',17,blue,pos)+sub(94,43,215,'已解锁　·　安全区'));
            p+=center(303,'未拾取的装备仍会留在原地',14,gold)+btn(18,353,104,47,'取消','ghost')+btn(132,353,198,47,'确认传送');
        }else p+=token(0,112,112,124)+center(252,'已停止新的交易',18,blue)+center(293,'可以回到绑定营地继续办理',14,gray)+btn(19,350,111,47,'离开','ghost')+btn(139,350,190,47,'回营地');
        return s+paper(18,217,354,430,p)+friend(4,127,86,136)+stars(106,75,165,146);
    }

    const pale='#fce6d5',mint='#e7f6e9';
    function counter(n,title,subtitle,p,coins=1680){
        const hud=pill(14,17,72,40,sym('map',17)+'地图')+pill(91,17,157,40,sym('shield',16)+'晨曦营地','green')+
            pill(253,17,123,40,'<img src="'+art+'icons/coin.svg" alt="" width="23" height="23">'+coins,'gold','font-size:17px');
        const heading=friend(n,8,-29,104)+txt(114,15,194,title,22,teal,pos)+sub(114,49,207,subtitle,13)+pill(301,15,38,38,sym('cross',20),'','background:#8d633f');
        return hud+paper(15,100,360,562,heading+line(80)+p);
    }
    const action=(t,u='返回',kind='')=>btn(16,485,100,48,u,'ghost')+btn(125,485,215,48,t,kind);
    function trade(k,recycle){
        const yes=k===2, stale=k===3, more=k===1;
        const n=+recycle;
        const fees=recycle?[1,2,4]:[12,24,36];
        const award=recycle?'精粹':'金币';
        const actionName=recycle?'分解':'出售';
        const amount=fees[0]+fees[1];
        const reward=(x,y,num)=>recycle?friend(5,x-6,y-6,36)+txt(x+30,y,50,'+'+num,17,violet,pos):cash(x,y,'+'+num);
        const header=(s,m=1680)=>counter(n,recycle?'分解师 · 回收':'商人 · 交易',recycle?'指定分解台　·　含备用武器':'营地商店　·　金币结算',s,m);
        if(yes||stale){
            return header(center(105,stale?'报价已失效':actionName+'成功',23,stale?red:teal)+
                (stale?friend(n,116,157,127):recycle?friend(5,118,150,121):icon('coin',126,165,103))+
                center(287,stale?'原装备和材料均已保留':award+'  +'+amount,22,stale?blue:recycle?violet:gold)+
                base(18,342,320,109,txt(0,16,318,stale?'装备状态已变化，旧报价已取消':'背包格数　12 / 40　→　10 / 40',15)+txt(0,61,318,stale?'请重新选取装备并核对报价':recycle?'精粹　3  →  6　　可找强化师':'金币　1,680  →  1,716',15,teal),'background:'+mint)+
                btn(17,484,323,48,stale?'重新选择':recycle?'前往强化师':'继续交易'),yes&&!recycle?1716:1680);
        }
        if(more&&!recycle){
            return header(tabs(['出售','购买'],1)+
                base(15,151,326,117,friend(8,6,9,97)+txt(107,16,202,'握芯',20,gold,pos)+sub(107,47,203,'晨风剑 · 制作辅料')+cash(107,77,'20 / 份'))+
                txt(18,289,163,'购买数量',16,blue,pos)+btn(187,277,43,43,'−','ghost')+txt(231,288,64,'4',18,teal)+btn(296,277,43,43,'+','ghost')+
                base(15,343,326,92,sub(14,14,290,'持有 8 份　→　12 份　·　材料已够',15,teal)+sub(14,52,298,'金币  1,680　→　1,600',15,gold))+
                center(446,'辅料收入材料袋，不占装备格',13,gray)+action('购买 4 份 · 80 金币','取消','sun'));
        }
        if(more&&recycle){
            return header(center(102,'确认分解稀有武器？',21,red)+tile(10,128,152,100,2)+center(268,'星砂剑　·　稀有',18,blue)+
                base(16,318,325,94,friend(5,46,8,70)+txt(116,19,190,'返还 4 精粹',18,violet,pos)+sub(116,51,192,'这件武器将消失'))+
                center(433,'分解后无法找回，请再次确认',14,red)+action('确认分解这一件','保留','sun'));
        }
        let s=recycle?label(15,95,130,'已选 2 件 · 可拆')+sub(149,97,190,'仅勾选闲置白绿装',13,gray,end):tabs(['出售','购买'],0);
        const names=['晨风·布甲冠','青岚剑','初始武器'];
        const notes=['普通　·　未穿戴','精良　·　备用武器','已保护　·　不能'+actionName];
        for(let i=0;i<3;i++){
            const safe=i===2;
            s+=base(15,144+i*78,326,69,tile([2,20,0][i],7,7,53,i===1?1:0)+
                txt(68,10,151,names[i],16,safe?gray:blue,pos)+sub(68,36,158,notes[i],13,safe?gold:gray)+
                (safe?'':reward(211,22,fees[i]))+
                pill(283,18,30,30,sym(safe?'lock':'check',17),safe?'gold':'green'),
                safe?'background:#f3ecdd;opacity:.88':'border:1.5px solid #8fc9a9;background:linear-gradient(100deg,#fafff8,#ebf9e8)');
        }
        s+=line(387)+txt(17,401,165,actionName+' 2 件可得',17,blue,pos)+
            (recycle?friend(5,219,389,45):icon('coin',229,398,28))+txt(263,398,72,amount+' '+award,19,recycle?violet:gold,end)+
            sub(18,439,317,'背包  12 / 40   →   10 / 40　·　释放 2 格',14,teal)+
            action('确认'+actionName+' 2 件','取消',recycle?'':'sun');
        return header(s);
    }
    function boost(k){
        const danger=k===1, dropped=k===2, polish=k===3, guaranteed=k===4;
        let s=tabs(['装备强化','晶石打磨'],polish?1:0);
        const name='晨风剑  +'+(dropped?'10':'11');
        s+=base(15,147,326,91,tile(0,8,7,73,3)+txt(90,14,198,name,18,violet,pos)+
            sub(90,50,222,polish?'打磨后　武器攻击 +1':dropped?'冒险失败　+11 → +10':'目标 +12　·　基础攻击 38 → 40',14,dropped?red:gray));
        if(polish){
            s+=icon('stone',135,255,80)+center(341,'晶石  3 / 3',18,teal)+center(386,'每件限打磨 1 次',16)+center(430,'只增加主属性，强化等级保留在 +11',14,gray)+action('消耗 3 晶石打磨');
        }else if(dropped){
            s+=center(253,'已降 1 级　·　可恢复',19,red)+base(15,295,326,105,
                txt(14,15,300,'恢复至 +11　成功率 100%',17,teal,pos)+
                sub(14,49,298,'仅需 550 金币，免精粹')+sub(14,74,298,'保留冲 +12 的保底进度　1 / 4'))+
                center(429,'恢复后可继续尝试 +12',14,gray)+action('恢复 +11 · 550 金币','稍后');
        }else{
            const sure=!danger&&!guaranteed;
            s+=txt(17,255,152,'成功率  '+(guaranteed?'100':'35')+'%',18,teal,pos)+txt(176,258,160,'保底　'+(guaranteed?'4':'0')+' / 4',14,blue,end);
            for(let i=0;i<4;i++)s+=meter(19+i*81,288,75,guaranteed?1:0);
            s+=tab(15,311,159,'稳妥 · 6 精粹',sure)+tab(181,311,159,'冒险 · 3 精粹',!sure);
            s+=base(16,366,324,63,txt(10,7,302,guaranteed?'已累计失败 4 次，本次必成':sure?'失败保留 +11':'失败降至 +10，装备保留',16,danger?red:teal)+
                txt(5,34,312,danger?'可花 550 金币恢复，保底进度保留':guaranteed?'已选用消耗更少的冒险强化':'连续失败 4 次后，下次必成',13,danger?red:gray),danger?'background:'+pale:'background:'+mint);
            s+=cash(66,443,'600')+friend(5,174,432,43)+txt(217,443,100,(sure?'6':'3')+' / 6 精粹',16,violet,pos)+action(guaranteed?'保底强化':danger?'确认冒险强化':'稳妥强化',danger?'改稳妥':'返回',danger?'sun':'');
        }
        return counter(2,'强化师 · 淬炼','精粹提升等级　·　晶石微调',s,dropped?1080:1680);
    }

    // 仅将已列入配方册的示例值转成分镜，所有库存都是固定样例。
    const book={"sets":["晨风","星砂","青岚"],"sources":["晨曦谷、幽暗森林","遗忘墓地、冰封峡谷","熔岩山脉、龙骨荒原"],"tiers":["普通","精良","稀有","神器","传说","史诗"],"cost":[50,100,200,400,800,1600],"marks":[1,2,3,6,12,24],"quest":["无","无","无","任意首领 1 次","不同首领 2 种","三位首领各 1 次"],"parts":[["剑","握芯",3],["·布甲冠","棉布",2],["·皮甲冠","韧皮",2],["·轻甲冠","轻铁",2],["·重甲冠","钢板",2],["·布甲袍","棉布",4],["·皮甲袍","韧皮",4],["·轻甲袍","轻铁",4],["·重甲袍","钢板",4],["·布甲裤","棉布",3],["·皮甲裤","韧皮",3],["·轻甲裤","轻铁",3],["·重甲裤","钢板",3],["·布甲靴","棉布",1],["·皮甲靴","韧皮",1],["·轻甲靴","轻铁",1],["·重甲靴","钢板",1],["项链","晶砂",3],["戒指","晶砂",1],["手镯","晶砂",2]]};
    let choice=[0,0,3];
    const tone=['#456374','#0d7559','#155c9a','#783ea3','#9a5015','#8e5713'];
    function recipe(){
        const [set,j,q]=choice;
        const [part,mat,unit]=book.parts[j],name=book.sets[set]+part;
        const slot=j===0?0:j<=16?Math.ceil(j/4):j-12;
        const ico=set*10+(slot?slot+1:0),count=unit*(q+1),fee=book.cost[q],num=book.marks[q],total=fee+count*20;
        const stat=['攻击','生命','防御','生命','防御','攻击','攻击','生命'][slot];
        const baseVal=Math.round(([8,15,6,15,5,4,5,12][slot]+2)*[100,125,150,180,220,275][q]/100);
        const armor=Math.round(baseVal*((slot===1||slot===3?[85,95,100,120]:[65,85,105,130])[(j-1)%4]||100)/100);
        const value=slot>0&&slot<5?armor:baseVal;
        return {name,mat,q,slot,ico,set,count,fee,num,frag:5*num,total,goal:book.quest[q],tier:book.tiers[q],high:q>=3,hue:tone[q],attr:stat+' +'+value};
    }
    function catalog(k){
        const r=recipe(),plan=k===1,ready=k===2,route=k===3;
        const prefix=book.sets[r.set];
        const index=['武器','头盔','上衣','下装','鞋子','项链','戒指','手镯'];
        let s=label(16,93,98,prefix+'套装 ▾')+label(125,93,99,index[r.slot]+' ▾')+
            label(234,93,103,r.tier+' ▾',r.hue,'#f4e8db');
        if(!plan&&!route){
            for(let i=0;i<8;i++){
                const x=17+i%4*82,y=133+Math.floor(i/4)*82;
                const active=i===r.slot;
                s+=tile(r.set*10+(i?i+1:0),x,y,72,r.q,active?'outline:3px solid #08a687;box-shadow:0 2px 8px #17886c66':'opacity:.81');
                if(active)s+=pill(x+48,y-4,28,28,sym('check',16),'green');
            }
            s+=txt(16,304,210,r.tier+' · '+r.name,19,r.hue,pos)+
                sub(194,310,144,r.slot===0?'法师用'+prefix+'星杖':'Lv.12 · '+r.attr,13,gray,end);
            const done=ready||!r.high;
            s+=base(15,345,326,116,txt(11,12,297,r.high?'制作委托　·　'+(ready?'已完成':'待完成'):'常规配方　·　免委托',16,done?teal:gold,pos)+
                sub(11,44,295,r.high?'营地巡查已完成　✓':'备齐材料后可直接制作',14,gray)+
                sub(11,75,298,r.high?'击败'+r.goal+(ready?'　✓':'　›'):'同系纹章 ×'+r.num+'　'+r.mat+' ×'+r.count,14,done?teal:red),
                done?'background:'+mint:'background:linear-gradient(135deg,#fff9df,#ffedc5)');
            s+=action('查看合成图  ›',done?'已收藏':'追踪委托');
        }else{
            s+=tile(r.ico,137,143,84,r.q)+center(240,r.tier+' · '+r.name,20,r.hue);
            if(route){
                s+=base(16,287,324,149,txt(14,17,302,'目标区域　·　'+book.sources[r.set],15,teal,pos)+
                    sub(14,56,300,'对应区域首领每次结算给 3 枚碎片',14)+
                    sub(14,86,300,'无尽深渊可自选套系',14)+
                    sub(14,115,300,'营地商人可购买'+r.mat+'，每份 20 金币',14,gold))+action('追踪碎片来源');
            }else{
                s+=base(16,282,324,167,txt(14,16,296,r.high?'接取单件制作委托':'本件无需委托',17,teal,pos)+
                    sub(14,56,300,r.high?'前置　营地巡查已完成　✓':'普通至稀有只需备齐材料与金币')+
                    sub(14,90,300,r.high?'接取后击败'+r.goal:'可随时追踪材料来源',15,gold)+
                    sub(14,128,300,r.high?'个人奖励结算时计入，制作后核销一次':'碎片和辅料可放入材料袋',13))+
                    action(r.high?'接取并追踪':'追踪材料');
            }
        }
        return counter(3,'锻造师 · 配方册','3 个套系　·　360 张配方',s,Math.max(1680,r.total+80));
    }
    function scheme(k){
        const r=recipe(),alt=k===1&&r.high,ready=k===2,fetch=k===3,low=k===1&&!r.high;
        const lack=Math.min(4,r.count),owned=ready?r.count:r.count-lack,remain=ready?0:lack*20;
        const marks=r.num,have=ready?r.frag:r.frag-3;
        const markName=book.sets[r.set]+'纹章';
        let s=txt(17,92,226,r.tier+' · '+r.name,19,r.hue,pos)+label(232,92,107,r.high?(ready||alt?'委托已完成':'委托进行中'):'无需委托');
        if(fetch){
            s+=base(16,138,324,123,friend(6,6,21,70)+txt(80,16,235,book.sets[r.set]+'碎片　还缺 3 枚',16,teal,pos)+sub(80,52,240,book.sources[r.set],14)+sub(80,83,238,'区域首领 1 次　或深渊自选',13,gold))+
                base(16,274,324,106,friend(0,5,8,80)+txt(87,18,221,r.mat+'　还缺 '+lack+' 份',16,blue,pos)+sub(87,53,234,'营地商人　·　共 '+remain+' 金币',14,gold))+
                center(407,'补足辅料后另需锻造费 '+r.fee+' 金币',15,gray)+
                btn(16,485,155,48,'找商人','ghost')+btn(181,485,159,48,'追踪首领');
        }else{
            const badge=alt?'同阶胚':'碎片';
            s+=base(15,134,326,150,
                (alt?tile(r.ico,16,16,62,r.q):friend(6,11,6,78))+
                txt(4,86,90,badge,14,gold)+txt(0,110,99,alt?'1 / 1':have+' / '+r.frag,15,alt||ready?teal:red)+
                txt(97,23,123,alt?'替代全部':'5 枚合成 1 枚',13,gray)+
                a(112,46,91,18,svg(91,18,stroke('M2 9H86M77 2L86 9 77 16','#158678',3)))+
                label(103,85,111,alt?'不扣碎片':ready?'材料已齐':'还缺 3 枚',alt||ready?teal:red,alt||ready?mint:pale)+
                friend(7,228,5,77)+txt(204,86,121,alt?markName:'可合'+markName,14,gold)+txt(212,110,107,alt?'免 '+marks+' 枚':(ready?marks:marks-1)+' / '+marks,15,alt||ready?teal:red),
                'background:linear-gradient(115deg,#ebf8ed,#fffbef 53%,#fff3d6)');
            const caption=low?'该品质仅支持碎片合成':!r.high?'每 5 枚合成 1 枚，余数保留':alt?'已用同阶胚替代纹章　·　改用碎片 ›':'也可用 1 个'+r.tier+'胚替代全部纹章　›';
            s+=center(294,caption,13,teal);
            const matPic=r.slot===0?friend(8,5,3,52):friend(0,4,1,55);
            s+=base(15,326,326,60,matPic+txt(61,8,153,r.mat+'　'+owned+' / '+r.count,16,blue,pos)+
                sub(61,32,196,ready?'已备齐':'补买 '+lack+' 份需 '+remain+' 金币',13,ready?teal:gold)+
                label(240,18,73,ready?'已备齐':'找商人 ›'));
            s+=icon('coin',19,400,23)+txt(47,401,165,'锻造费  '+r.fee,16,gold,pos)+sub(185,404,151,'全买共 '+r.total+' 金币',13,gray,end)+
                center(445,ready?'配方已满足，制作必成':(alt?'还缺辅料，':r.high?'委托未完成，材料未齐，':'还缺碎片和辅料，')+'暂不能制作',14,ready?teal:red)+
                action(ready?'确认用料  ›':'查看缺口与来源','配方册',ready?'sun':'');
        }
        return counter(3,'碎片合成图','成品 1 件　·　用料可追踪',s,Math.max(1680,r.total+80)-(ready?lack*20:0));
    }
    function forge(k){
        const r=recipe(),confirm=k===1,full=k===2,fail=k===3;
        const money=Math.max(1680,r.total+80)-Math.min(4,r.count)*20;
        const glow=['#425e6c','#106853','#2a559c','#69379a','#9f4d1c','#8d5616'][r.q];
        let s='';
        if(!k){
            const show=a(16,99,324,245,
                a(35,-15,248,208,'','background:radial-gradient(closest-side,#fffcce99,#eac4fb44 60%,transparent)')+
                stars(21,12,276,162)+material(r.ico,74,-4,176)+
                txt(0,170,320,r.tier+' · '+r.name,22,'#fff8cf')+
                txt(0,207,320,'Lv.12　·　基础'+r.attr,15,'#fff9ed'),
                'border:2px solid #e6c37d;border-radius:24px;background:radial-gradient(ellipse at 50% 22%,'+glow+'ee,'+glow+' 49%,#19284b 104%);overflow:hidden','at wave');
            s+=show+base(16,361,324,97,icon('bag',12,17,54)+txt(77,13,222,'已放入装备包　13 / 40',16,teal,pos)+
                sub(77,44,243,r.high?'本件委托已核销　·　获得 1 件':'常规配方　·　获得 1 件',13)+
                sub(77,67,229,'当前穿戴的装备保留',13))+
                btn(16,485,155,48,'查看属性','ghost')+btn(181,485,159,48,'立即穿戴','sun');
        }else if(confirm){
            s+=tile(r.ico,128,100,98,r.q)+center(213,r.tier+' · '+r.name+'  ×1',19,r.hue)+
                center(246,'Lv.12　·　基础'+r.attr+'　·　另有随机词条',14,gray)+
                base(16,284,324,145,sub(13,16,299,r.frag+' 枚碎片合成 '+r.num+' 枚纹章',15,blue)+
                    sub(13,49,299,r.mat+' ×'+r.count+'　·　锻造费 '+r.fee+' 金币',15,blue)+
                    sub(13,82,298,(r.high?'单件委托已完成':'无需委托')+'　·　背包余 28 格',14,teal)+
                    sub(13,112,299,'金币  '+money+'  →  '+(money-r.fee),14,gold))+
                center(442,'只消耗所选配方材料，制作必成',14,teal)+action('确认制作 1 件','取消','sun');
        }else{
            s+=(full?icon('bag',119,124,121):friend(3,102,100,150))+center(264,full?'装备包已满　40 / 40':'本次制作未保存',20,red)+
                base(16,315,324,109,txt(2,16,317,'未扣材料和金币',17,teal)+txt(3,49,316,r.high?'已完成的委托依然有效':'配方和材料进度已保留',14,gray)+
                    txt(2,76,317,full?'先空出一格，再回来制作':'已确认未发出成品，可以重试',14,gray))+
                action(full?'整理背包':'重新确认用料');
        }
        return counter(3,['锻造成功','确认制作','需要空位','制作未完成'][k],!k?'已获得新装备':'锻造师　·　单件制作',s,k?money:money-r.fee);
    }

    const items=[
        ['营地里的四位帮手',lobby,'town',['锻造师','商人','分解师','强化师'],['选中铁锤找锻造师，查看配方、制作和修理。','钱袋对应商人，买辅料和卖装备都在这里。','齿轮对应分解台，闲置武器也可回收精粹。','水晶对应强化师，可先看强化风险。']],
        ['打赢首领，精灵出现',light,'field',['精灵出现','剩余 10 秒','已到期','落点受阻'],['先领个人奖励，留在安全圈里可就地整备。','到期前提示，允许提前结束服务。','精灵离开后保留奖励，并给出回营路线。','找不到安全位置时，结算后提供回营入口。']],
        ['精灵的六项服务',spriteMenu,'field',['六个入口','传送确认','功能展开','服务到期'],['购买也能出售。传送只影响本人，队友可继续打。','传送前核对目的地，地上的物品不会跟随。','常用功能收进二级，战斗主屏不多放按钮。','停止接单，已提交的交易仍可回营查询。']],
        ['商人 · 出售换金币',k=>trade(k,false),'desk',['出售预览','补买握芯','出售成功','报价失效'],['两件闲置装备卖 36 金币，空出两格。','已有 8 份握芯，只买缺少的 4 份，花 80 金币。','金币增加到 1,716，背包降至 10 格。','装备状态变化时取消旧报价，重新确认。']],
        ['分解师 · 回收精粹',k=>trade(k,true),'desk',['分解预览','稀有确认','分解成功','状态变化'],['同两件也可换 3 精粹。初始武器保留。','稀有装备再次确认，说明分解无法撤回。','分解所得计入余额，可接着去强化。','重新核对物品，再继续分解。']],
        ['强化师 · 先看失败后果',boost,'desk',['稳妥','冒险确认','掉级恢复','晶石打磨','保底必成'],['默认稳妥。切到冒险可看掉级风险和恢复价格。','节省 3 精粹，确认后才尝试冒险强化。','恢复只花金币，保留原目标的保底进度。','晶石只做小幅提升，每件限打磨一次。','同一目标累计失败四次，下一次必成。']],
        ['锻造师 · 选装备',catalog,'desk',['查配方','制作委托','委托完成','碎片来源'],['先选想做的装备。神器及以上还需完成单件委托。','高阶装备完成巡查后接单，个人参与结算。','接单与攒碎片可同时进行。','按套系查目标区域，材料袋显示实际库存。']],
        ['碎片怎么合，缺什么',scheme,'desk',['碎片路线','同阶胚','材料齐全','缺口来源'],['碎片、纹章和辅料分开列，缺什么就追踪什么。','神器及以上可用同阶胚替代全部纹章，仍需委托。','锻造费与补买辅料分开列，避免重复扣款。','缺碎片就追踪区域，缺辅料就找商人。']],
        ['做好了，再决定穿不穿',forge,'desk',['锻造成功','制作确认','背包已满','保存失败'],['成品先入包，查看属性后可自行决定要不要换装。','制作前核对成品、材料、背包和剩余金币。','满包保留委托与材料，腾出空格后再制作。','确认未扣款、未发物品后，允许重新确认。']]
    ];
    const params=new URLSearchParams(location.search);
    const board=params.has('board');
    if(board)document.body.classList.add('board');
    function display(el,id,k) {
        const item=items[id];
        const screen=el.querySelector('.screen');
        screen.innerHTML=item[1](k);
        el.querySelector('.note').textContent=item[4][k];
        el.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
        screen.dataset.frame=k;
        screen.dataset.plate='FB01-B0'+(id+1)+' R1　·　概念稿';
        screen.setAttribute('aria-label',item[0]+' · '+item[3][k]+'。点按切换分镜');
    }
    function filters(section){
        const picker=document.createElement('div');
        picker.className='picker';
        const fields=[book.sets,book.parts.map(([part])=>part==='剑'?'剑 / 星杖':part.replace('·','')),book.tiers];
        picker.innerHTML=fields.map((values,i)=>'<label>'+['套系','部位与甲种','品质'][i]+'<select>'+values.map((v,n)=>'<option value="'+n+'" '+(n===choice[i]?'selected':'')+'>'+v+'</option>').join('')+'</select></label>').join('')+'<span aria-live="polite"></span>';
        section.querySelector('.grid').before(picker);
        const refresh=()=>{
            choice=Array.from(picker.querySelectorAll('select'),t=>Number(t.value));
            const r=recipe();
            picker.querySelector('span').textContent=r.tier+' · '+r.name+'　'+r.frag+' 碎片 + '+r.mat+' ×'+r.count+'　全买 '+r.total+' 金币';
            section.querySelectorAll('article').forEach((el,i)=>{
                display(el,i+6,Number(el.querySelector('.screen').dataset.frame));
                const link=el.querySelector('.cap a');
                link.textContent=choice.join()==='0,0,3'?'看大图':'原始样图';
            });
        };
        picker.addEventListener('change',refresh);
        refresh();
    }
    ['营地与首领精灵','出售、分解与强化','从配方到成品'].forEach((title,j)=>{
        const section=document.createElement('section');
        section.id=['camp','service','craft'][j];
        section.innerHTML='<div class="rowhead"><div><span class="brand">无尽荒境</span><h2>'+title+'</h2></div><span class="stamp">FB01-B　R1　 /　手机概念稿 · 待审</span></div><div class="grid"></div>';
        document.querySelector('#review').append(section);
        for(let i=j*3;i<j*3+3;i++) {
            const item=items[i],el=document.createElement('article');
            el.id='b0'+(i+1);
            el.innerHTML='<div class="cap"><b>FB01-B0'+(i+1)+'</b><span>'+item[0]+'</span><a href="art/fb01_b/b0'+(i+1)+'_r1.png">看大图</a></div>'+
                '<div class="holder"><div role="img" class="screen '+item[2]+'"></div></div>'+
                '<div class="controls">'+item[3].map(t=>'<button type="button">'+t+'</button>').join('')+'</div><p aria-live="polite" class="note"></p>';
            section.querySelector('.grid').append(el);
            el.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>display(el,i,k));
            el.querySelector('.holder').onclick=()=>display(el,i,(Number(el.querySelector('.screen').dataset.frame)+1)%item[3].length);
            display(el,i,0);
        }
        if(j===2)filters(section);
    });
    const resize=()=>document.querySelectorAll('.holder').forEach(h=>h.firstChild.style.zoom=h.offsetWidth/390);
    resize();
    window.addEventListener('resize',resize);
})();
