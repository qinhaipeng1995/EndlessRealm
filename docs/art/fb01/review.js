// FB01-A R1。仅用于审稿的固定分镜，不载入游戏逻辑或存档。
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
    const king = (x,y,w) => sp('creatures',5,3,x-w*.5,y-w*.5,w,w,'filter:drop-shadow(0 3px 3px #582f113b)');
    const slime = (x,y,k=0,w=52) => shadow(x,y+17,w)+sp('jelly_faces',k,3,x-w/2,y-w*.47,w,w*.91,'filter:drop-shadow(0 4px 3px #42372233)');
    const overlay = (html,style='') => a(0,0,390,693,html,style);
    const stick = (run=false) => '<div class="joy'+(run?' run':'')+'"></div>';
    const material = (n,x,y,w) => sp('wardrobe_items',n,5,x,y,w,w);
    const flag = (x,y,t) => a(x,y,0,0,t,'width:auto','mapspot');
    const svg = (w,h,content) => '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
    const stroke = (path,c,w,dash='') => '<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
    const dot = (x,y,r,color) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="#fff9df" stroke-width="'+(r>4?2:1.25)+'" fill="'+color+'"/>';
    const arrow = (x,y,rot,s=1) => '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+s+')"><circle r="13" fill="#0e85c655"/><path d="M0-13 10 9 0 5-10 9Z" fill="#00a5f2" stroke="white" stroke-width="2.4" stroke-linejoin="round"/></g>';
    const trail = (d,w=6) => stroke(d,'#14463d90',w+3)+stroke(d,'#fff9df',w)+stroke(d,'#007e70',w*.56);
    const head = (title,desc,hp=82,bad=false) =>
        '<div class="hud" style="left:10px;width:129px"><div class="face">'+cut('hero',29,20,94,0,0,39,39)+'</div><div class="bars"><span>Lv.12</span><i><u style="width:'+hp+'%"></u></i><i><u></u></i></div></div>'+
        '<div class="hud area" '+(bad?'style="background:linear-gradient(#694129,#4e2631);border-color:#efc275"':'')+'><span>'+title+'</span><small '+(bad?'style="color:#ffe09b"':'')+'>'+desc+'</small></div><div class="hud pause">Ⅱ</div>'+
        '<div class="hud bagicon"><img src="'+art+'icons/bag.svg" alt="">12 / 40</div>';
    function mini(mode='field'){
        const camp=mode==='camp'||mode==='leave',hazard=mode==='boss';
        const way='M38 55Q51 37 49 29L65 19';
        const river='M26 -5Q29 23 49 31T97 59';
        const marks=camp ? stroke('M-3 50H92','#fbf3ca',5)+stroke('M-3 50H92','#128f77',2)+dot(23,62,3,'#e74939')+dot(39,70,3,'#e74939')+dot(61,62,3,'#e74939')+arrow(43,mode==='leave'?59:37,177,.66) :
            stroke(river,'#e3ebae',16)+stroke(river,'#27afbf',12)+stroke(river,'#68d9de',7)+stroke('M44 38L53 24','#926243',12)+stroke('M44 38L53 24','#fad793',9)+
            (mode==='field'?trail(way,3):'')+dot(17,37,3,'#ef4e3e')+dot(48,70,3,'#ef4e3e')+dot(62,58,3,'#ef4e3e')+
            (hazard?'<path d="M28 21 34 26 39 17 45 26 50 21 48 34H30Z" fill="#ffbe26" stroke="#993829" stroke-width="2"/>':dot(19,56,3,'#ef4e3e'))+
            arrow(38,53,hazard?0:36,.71);
        return '<div class="mini">'+cut('map_frame',0,1386*.175,780*.175,0,0,88,88)+a(0,0,87,87,svg(87,87,marks))+token(0,camp?20:52,camp?7:9,camp?22:20)+'</div><div class="compass">北</div>'+pill(15,152,85,24,sym('map',14)+'地图','loc');
    }
    function field(k){
        const run=k===0, danger=k===2;
        let s=head(run?'晨曦谷 · 第3波':danger?'东部狩猎区':'晨曦谷 · 第1波',danger?'危险 2　·　第1波':'狩猎区　·　危险 1');
        if(k===1)s=s.split('<div class="hud bagicon"')[0].replace('Lv.12','Lv.1');
        if(danger)s+=a(0,176,390,60,svg(390,60,stroke('M-10 33Q182 15 400 45','#59362490',8)+stroke('M-10 33Q182 15 400 45','#ffdc70',4,'12 10')))+pill(113,164,164,30,sym('alert',16)+'已进入危险 2 区域','gold');
        if(run)s+=overlay(svg(390,693,stroke('M213 279Q265 243 285 171','#20674290',5,'1 15')+stroke('M213 279Q265 243 285 171','#ffffdd',3,'2 14')+stroke('M263 192l19 -17 7 24','#0669579c',10)+stroke('M263 192l19 -17 7 24','#fffdb0',6)));
        for(const e of [[88,240,0],[312,305,2],[69,389,0],[257,447,0],[136,507,2],[336,396,0]])s+=slime(...e);
        s+=hero(187,369,run?3:0)+mini(run?'field':'quiet')+stick(run);
        if(run)s+=pill(144,96,155,36,sym('camp',19,'#ffde81')+'晨曦营地　86米','green','font-size:14px');
        if(!run&&!danger)s+=pill(148,576,165,38,sym('map')+'点小地图看路线','','font-size:14px');
        if(danger)s+=pill(103,400,171,33,'原区追兵已折返','green');
        return s;
    }
    function map(k){
        const hidden=k===2, lost=k===1;
        const river='M92 -16C85 51 107 98 161 129S235 208 228 258S222 298 243 330';
        const path=lost?'M94 218 Q77 181 65 148 L62 104':'M94 218Q127 199 145 162L174 111Q193 74 237 68';
        let scene=cut('map_frame',0,1386*.65,780*.65,0,0,332,333);
        scene+=a(0,0,333,332,svg(333,332,stroke(river,'#8eaa54',39)+stroke(river,'#ffedb6',35)+stroke(river,'#35a6ca',29)+stroke(river,'#67d6df',24)+stroke(river,'#b1f9f6',2,'12 21')+
            stroke('M0 258 Q80 266 126 252T342 223','#573e1577',5)+stroke('M0 258 Q80 266 126 252T342 223','#ffec93',2.6,'7 6')+
            '<circle cx="242" cy="66" r="43" fill="#159c7138" stroke="#efffd0" stroke-width="5"/><circle cx="242" cy="66" r="43" fill="none" stroke="#07977d" stroke-width="2.4"/>'+
            [[43,179],[70,241],[47,218],[135,224],...(hidden?[]:[[259,144],[275,137]]),[284,214],[254,202]].map(p=>dot(...p,5,'#e44633')).join('')+
            '<path d="M148 69l9 10-9 10-9-10Z" stroke="white" stroke-width="2" fill="#b649c1"/>'));
        scene+=token(5,128,110,62,'transform:rotate(-60deg)')+token(0,214,30,57)+token(2,40,75,42);
        scene+=a(0,0,333,333,svg(333,333,(hidden?'':trail(path,6))+arrow(94,218,lost?-17:35,1.1)+dot(138,183,9,'#167ba6')+'<text x="138" y="187" font-size="11" fill="white" text-anchor="middle">2</text>'));
        scene+=flag(188,91,'晨曦营地 · 安全')+flag(33,44,'遗失箱')+flag(152,252,'东部狩猎区')+flag(lost?86:24,125,'晨曦谷');
        if(hidden)scene+=a(145,-5,200,202,'<span style="position:absolute;left:63px;top:84px">尚未探索</span>','background:radial-gradient(ellipse at 80% 25%,#456c77 30%,#94b7b5 52%,#e7f6e833 72%,transparent 76%);text-shadow:0 1px 2px #245');
        let s=a(29,63,333,333,scene,'overflow:hidden')+cut('map_frame',0,0,390,0,0,390,693);
        s+=txt(168,23,157,'已探索 15 个区块',15,'#067567');
        s+=pill(97,352,202,27,'<span style="color:#ff897b">●</span> 怪物　<span style="color:#edafff">◆</span> 精英　<span style="color:#ffdf74">┄</span> 区界','','font-size:12px');
        if(k)s+=a(13,479,149,126,hidden?sym('map',59):token(2,23,10,103),'background:#fcf8ee;color:#879f8e;border-radius:21px;display:grid;place-items:center');
        s+=txt(166,491,126,hidden?'迷雾区域':lost?'遗失箱':'晨曦营地',20,'#133e53')+txt(320,495,45,hidden?'未知':'危险 1',13,'#874513');
        s+=txt(179,526,191,hidden?'尚无可行路线':lost?'距你 62 米':'安全区　86 米',17,'#087b71','text-align:left');
        s+=txt(179,560,197,hidden?'先探索相邻区域':lost?'沿西岸找回装备':'沿石桥到达营地',15,'#254659','text-align:left');
        if(k)s+=btn(146,615,227,49,hidden?'暂不可达':sym('pin')+'追踪遗失箱',hidden?'off':'');
        return s;
    }
    function gate(k){
        const after=k===1, shield=k===2;
        let s=head('晨曦营地',sym('shield',15,'#ccffe6')+' 安全区',shield?100:82)+mini('camp')+stick();
        s+=pill(130,132,77,26,'商人','gold','font-size:13px')+pill(264,197,90,27,sym('pin',15)+'传送门','','font-size:13px');
        s+=pill(114,235,162,34,sym('shield',19)+(shield?'复活保护　8 秒':after?'已绑定复活点':'已进入安全区'),'green');
        s+=pill(145,382,100,25,'南门 · 区界','green','font-size:12px');
        s+=btn(151,594,209,48,shield?sym('pin')+'追踪遗失箱':after?sym('check')+'已设为复活营地':sym('pin')+'绑定复活营地',after?'ghost':'');
        if(shield)s+=a(137,265,115,103,'','border-radius:60%;border:2px solid #eafffa;background:radial-gradient(transparent 45%,#55f9e943 65%,#acffdb9e);box-shadow:inset 0 0 16px #80fff5,0 0 18px #77fff1');
        return s;
    }
    function boss(k){
        const live=k>0;
        let s=head(live?'第5波 · 果冻王':'晨曦谷 · 第4波',live?(k===1?'生命 62% · 震地':'首领挑战 · 62%'):'下一波　果冻王',76,true)+mini('boss')+stick(true);
        if(!live) {
            for(const e of [[95,242],[315,315,2],[66,358],[257,475,1],[135,512],[336,398]])s+=slime(...e);
            s+=hero(189,367)+a(109,81,205,78,
                king(26,34,64)+txt(62,10,140,'果冻王将至',18,'#fff7d5')+
                txt(62,39,131,'第 5 波',14,'#fff5de')+txt(121,32,78,'10 秒',21,'#ffdf79','text-align:center')+
                a(17,65,170,4,'<div style="background:#ffd87d;width:96%;height:100%;border-radius:4px"></div>','background:#49352f;border-radius:4px'),'','at pop');
            s+=pill(149,589,206,35,sym('crown',16,'#ffda72')+'本区每 5 波出现首领','gold','font-size:14px');
        } else {
            s+=shadow(197,297,110)+king(197,242,112)+a(145,175,104,8,a(1,1,63,6,'','background:#ffbf35;border-radius:5px'),'border-radius:6px;background:#4b2830');
            if(k===1){
                s+=a(111,309,168,157,'','background:radial-gradient(#ff7c385e 56%,#ff544967);border:3px solid #d74135;box-shadow:inset 0 0 0 2px #ffdc8c;border-radius:100%');
                s+=a(255,368,39,33,svg(39,33,stroke('M6 6l9 10-9 10 M21 6l9 10-9 10','#044b4a',10)+stroke('M6 6l9 10-9 10 M21 6l9 10-9 10','#85ffe6',5)));
                s+=pill(115,89,184,33,sym('alert',18,'#ffcf80')+'震地 0.9 秒　向右躲','gold');
            } else s+=pill(109,85,206,38,'进入第 5 波 · 首领已在场','gold','font-size:14px');
            s+=hero(191,414)+slime(78,280)+slime(323,440,2);
        }
        return s;
    }
    function revive(k){
        const waiting=k===1,fallback=k===2;
        let s=head('晨曦谷 · 第5波','果冻王 · 震地',0,true)+mini('boss')+king(255,188,112)+slime(65,319)+slime(315,397)+hero(190,372,2)+'<div class="dim"></div>';
        let panel=txt(0,45,326,waiting?'等待队友救援':'选择复活营地',24,'#153d4a')+
            txt(0,87,326,waiting?'队友靠近并持续救援 3 秒':'倒地原因　果冻王 · 震地',14,'#865333');
        panel+=a(16,121,294,91,sp('camp',0,2,4,5,81)+txt(94,13,190,fallback?'晨曦谷 · 出生营地':'晨曦营地',18,'#15594e','text-align:left')+
            txt(94,43,191,sym('shield',16)+' 安全区　·　危险 1',14,'#26806e','text-align:left')+
            (fallback?'':txt(214,13,65,'已绑定',12,'#f8fff6','border-radius:15px;background:#168573;padding:4px 0')),
            'background:linear-gradient(110deg,#deefcf,#ecf6e2);border:1.5px solid #8cbd94;border-radius:19px');
        if(waiting)panel+=txt(15,231,295,'等待救援　12 秒',17,'#12625e')+txt(15,266,295,'救起后留在原地，保护 3 秒',14,'#635942');
        else if(fallback)panel+=txt(12,225,300,'绑定营地暂不可用',16,'#ae582b')+txt(12,259,300,'将回到出生营地，保留遗失箱',14,'#77543c');
        else panel+=token(2,29,226,40)+txt(80,226,230,'遗失箱　·　距营地 148 米',15,'#564534','text-align:left')+txt(80,252,230,'复活后可沿路线找回',13,'#6a6951','text-align:left');
        panel+=btn(18,299,290,49,waiting?'救援结束后可复活':sym('shield',21)+'满血复活　·　保护 8 秒',waiting?'off':'')+txt(18,367,290,waiting?'获救可避免本次遗失':fallback?'复活后可重新绑定营地':'改回出生营地　›',15,'#157766');
        s+=a(30,160,330,411,panel,'','at panel')+a(156,115,78,78,sym('shield',41,'#fff7c6'),'display:grid;place-items:center;border:4px solid #fff1bd;box-shadow:0 3px 0 #cf9d56,0 6px 13px #0c3b3d44;border-radius:50%;background:linear-gradient(#3bc8ae,#08665f)');
        return s;
    }
    function gear(k){
        const locked=k===1,ok=k===2,confirm=k===3,done=k===4,fail=k===5,outside=k===6;
        let s=overlay('','background:linear-gradient(#122d3c77,transparent 37%,#18381e3d)');
        s+=btn(15,17,43,43,sym('back',21),'ghost')+txt(68,25,108,'角色装备',20,'white','text-align:left;text-shadow:0 2px 3px #184336');
        s+=pill(197,20,112,37,sym('up',16,'#ffe782')+'升级 ×1','gold','font-size:15px')+btn(328,16,46,44,sym('map',22),'ghost');
        s+=pill(128,65,134,27,'剑士　Lv.12','green','font-size:14px');
        s+=shadow(195,258,148)+sp('hero_states',0,3,111,98,164,164,'filter:drop-shadow(1px 5px 4px #21373057)');
        const worn=[ok?20:0,2,3,4,5,6,7,8];
        for(const [i,n] of worn.entries()){
            const x=i<4?19:317,y=65+i%4*55;
            s+=a(x,y,52,52,material(n,2,1,45)+(i===0&&!ok?txt(29,30,19,sym('shield',13),12,'white','background:#173847;border-radius:7px;padding:1px'):''),
                'background:linear-gradient('+(i===0&&ok?'#81dba8':'#85bcf5')+',#edf6ff);border-radius:13px','at item');
        }
        s+=a(16,284,358,34,'攻击 '+(ok?'53':'48')+'　　│　防御 32　│　生命 120','display:grid;place-items:center;color:#27564e;background:#fff7dd;border-radius:15px;box-shadow:0 2px 4px #52492235');
        let panel=txt(15,13,150,done?'背包　11 / 40':'背包　12 / 40',16,'#183e52','text-align:left')+
            txt(208,9,72,sym('auto',15)+' 自动',14,'#146749','background:#def1d1;border:1px solid #92bc82;border-radius:12px;padding:5px 0')+
            txt(288,9,67,'整理',14,'white','background:#5c994a;border-radius:12px;padding:6px 0');
        const tiles=[ok?0:20,16,27,15,14,23,25,0,13,12,28,3];
        if(done)tiles.shift();
        for(let i=0;i<15;i++){
            const fill=ok&&i===0?'#85bcf5':['#81dba8','#d0acf7','#87d5fa','#edc996','#dfd6bc'][(i+Number(done))%5];
            const glow=i===0&&!locked&&!done&&!ok;
            panel+=a(14+i%5*70,49+Math.floor(i/5)*61,61,55,i<tiles.length?material(tiles[i],4,0,50):'',
                'background:linear-gradient('+(i<tiles.length?fill:'#e4d3af')+','+(i<tiles.length?'#fff8e2':'#fff2dd')+');'+(glow?'outline:3px solid #f1ab34;':''),
                'at item');
        }
        panel+=a(14,233,341,1,'','','at divider');
        const title=['青岚剑　·　攻击 +5','晨风剑　·　初始武器','青岚剑　·　已穿戴','青岚剑　·　精良','分解成功　晶石 +2','保存失败　·　装备已保留','青岚剑　·　攻击 +5'][k];
        const hint=['可直接穿戴或分解，升级点不会消耗','初始武器受保护，无法分解','晨风剑已回到背包，升级点保留','分解后无法恢复','已腾出 1 格，升级点保留','本次未分解，晶石数量不变','手动分解请到晨曦营地，距你 86 米'][k];
        panel+=txt(15,245,240,title,17,fail?'#a24223':'#155c51','text-align:left');
        panel+=txt(241,247,112,ok?sym('check',16)+' 穿戴成功':outside?'狩猎区':'营地分解台',13,'#825611','text-align:right');
        panel+=txt(15,273,348,hint,14,'#725337','text-align:left');
        if(locked||ok||done||fail)panel+=btn(13,305,133,43,locked?'不可分解':'返回',locked?'off':'ghost')+btn(155,305,199,43,locked?'查看可分解装备':fail?'重新确认':'继续整理');
        else panel+=btn(13,305,75,43,'更多','ghost')+btn(96,305,117,43,outside?sym('pin',16)+'去分解台':'分解','ghost')+btn(222,305,133,43,'穿戴');
        s+=a(8,322,374,366,panel,'border-radius:21px','at panel');
        if(confirm)s+='<div class="dim"></div>'+a(31,208,328,268,
            txt(0,24,324,'确认分解青岚剑？',22,'#153d4a')+material(20,28,70,68)+
            txt(110,76,190,'精良武器　×1',16,'#176451','text-align:left')+txt(110,109,190,'可获得 2 颗晶石',16,'#865125','text-align:left')+
            txt(0,157,324,'装备无法找回，升级点保留',14,'#9c4628')+btn(16,196,125,45,'取消','ghost')+btn(152,196,155,45,'确认分解','sun'),'','at panel');
        return s;
    }
    const items=[
        ['常驻小地图',field,'field',['导航中','开局','过界后'],['从第一波就看得到人、路和怪，跟着路标过桥。','地图入口提前到开局，未移动时保留方位。','越过关口后显示新危险档，原区怪物回头。']],
        ['地图与路线',map,'world',['去营地','找遗失箱','未探索'],['蓝箭头是本人，绿线沿石桥走，红点是怪物。','点遗失箱查看路线与距离，确认后再改导航。','前方仍有迷雾，不承诺一条穿过障碍的直线。']],
        ['安全区边界',gate,'gate',['进入营地','绑定成功','复活保护'],['脚底过线即安全，门外的怪物和攻击无法越界。','确认绑定后，复活默认回到这座营地。','满血复活后显示保护，遗失箱可一键追踪。']],
        ['首领预报',boss,'field',['提前预报','震地预警','中途进场'],['告诉玩家第几波出现、还剩多久、来的是谁。','进入战斗后让出画面，优先看清落点和躲避方向。','进区或重连时首领已在场，直接显示实际血量。']],
        ['复活去向',revive,'field',['选择营地','等待救援','营地失效'],['倒地先看目的地，复活后沿地图找回遗失箱。','队友救起就留在原地，救援期间不重复复活。','原营地不可用时，确认回到出生营地。']],
        ['有升级点也能换装',gear,'equip',['可穿戴','初始保护','穿戴完成','确认分解','晶石到账','保存失败','野外找分解台'],['保留升级点，合法操作照常可用，受限时说明原因。','初始武器直接显示保护原因，提供筛选入口。','旧武器留包，属性更新，待选点数不变。','先核对物品和晶石数量。这里沿用当前手动分解返还。','确认后减少一件装备，增加两颗晶石。','保存失败不扣装备，不重复发放材料。','野外可穿戴，点「去分解台」查看营地路线。']]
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
        screen.dataset.plate='FB01-A0'+(id+1)+' R1　·　手机概念稿';
        screen.setAttribute('aria-label',item[0]+' · '+item[3][k]+'。点按切换分镜');
    }
    ['地图与安全区','首领、复活与装备'].forEach((label,j)=>{
        const section=document.createElement('section');
        section.id=j?'adventure':'travel';
        section.innerHTML='<div class="rowhead"><div><span class="brand">无尽荒境</span><h2>'+label+'</h2></div><span class="stamp">FB01-A　R1　 /　手机概念稿 · 待审</span></div><div class="grid"></div>';
        document.querySelector('#review').append(section);
        for(let i=j*3;i<j*3+3;i++) {
            const item=items[i],el=document.createElement('article');
            el.id='a0'+(i+1);
            el.innerHTML='<div class="cap"><b>FB01-A0'+(i+1)+'</b><span>'+item[0]+'</span><a href="art/fb01/a0'+(i+1)+'_r1.png">看大图</a></div>'+
                '<div class="holder"><div role="img" class="screen '+item[2]+'"></div></div>'+
                '<div class="controls">'+item[3].map(t=>'<button type="button">'+t+'</button>').join('')+'</div><p aria-live="polite" class="note"></p>';
            section.querySelector('.grid').append(el);
            el.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>display(el,i,k));
            el.querySelector('.holder').onclick=()=>display(el,i,(Number(el.querySelector('.screen').dataset.frame)+1)%item[3].length);
            display(el,i,0);
        }
    });
    const resize=()=>document.querySelectorAll('.holder').forEach(h=>h.firstChild.style.zoom=h.offsetWidth/390);
    resize();
    window.addEventListener('resize',resize);
})();
