// FB01-C R2 只读分镜。沿用 R1 取帧与动作，所有点位均为设计示例。
(() => {
    const art = '../client/assets/';
    const a = (x,y,w,h,html='',css='',cls='at') =>
        '<div class="'+cls+'" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;'+(h?'height:'+h+'px;':'')+css+'">'+html+'</div>';
    const txt = (x,y,w,s,size=15,c='',css='') => a(x,y,w,0,s,'font-size:'+size+'px;'+(c?'color:'+c+';':'')+css);
    const pill = (x,y,w,h,s,type='',css='') => a(x,y,w,h,s,css,'pill '+type);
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

    const head = (title,desc,hp=82,bad=false) =>
        '<div class="hud" style="left:10px;width:129px"><div class="face">'+cut('hero',29,20,94,0,0,39,39)+'</div><div class="bars"><span>Lv.20</span><i><u style="width:'+hp+'%"></u></i><i><u></u></i></div></div>'+
        '<div class="hud area" '+(bad?'style="background:linear-gradient(#694129,#4e2631);border-color:#efc275"':'')+'><span>'+title+'</span><small '+(bad?'style="color:#ffe09b"':'')+'>'+desc+'</small></div><div class="hud pause">Ⅱ</div>'+
        '<div class="hud bagicon"><img src="'+art+'icons/bag.svg" alt="">12 / 40</div>';

    const images={};
    const ready=Promise.all(['biomes','hazards','hero_states','hero_moves','region_forms'].map((name,i)=>{
        const img=images[name]=new Image();
        img.src=i<2?'art/fb01_c/'+name+'.png':'../client/assets/'+name+'.webp';
        return img.decode();
    }));
    const {cos,sin,PI}=Math, tau=2*PI;
    const clamp=x=>Math.min(1,Math.max(0,x));
    const mix=(a,b,p)=>a+(b-a)*p;
    const cells=[[33,16,353,366],[440,53,380,307],[908,0,284,391],[0,451,410,300],
        [419,399,414,373],[839,436,421,340],[1,824,417,383],[493,826,272,380],[840,866,419,311]];
    function position(points,t){
        let [last,x,y]=points[0];
        for(const [now,u,v] of points.slice(1)){
            if(t<now){
                const f=clamp((t-last)/(now-last));
                return [mix(x,u,f),mix(y,v,f),u-x,v-y];
            }
            [last,x,y]=[now,u,v];
        }
        return [x,y,0,0];
    }
    function bind(root,sc){
        const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
        const mm=root.querySelector('.maplayer').getContext('2d');
        const top=root.querySelector('.msg'),go=root.querySelector('.go'),bar=root.querySelector('.barline i');
        const joy=root.querySelector('.joy'),desc=root.querySelector('.msg span');
        const {id}=sc;
        const foes=[
            [[70,287],[322,220],[65,486],[331,530]],
            [[65,219],[326,275],[54,488],[318,439]],
            [[46,248],[245,206],[45,506],[269,538]],
            [[60,232],[339,166],[49,483],[333,518]],
            [[45,279],[340,171],[56,448],[335,500]],
            [[61,230],[332,196],[49,460],[315,525]]
        ][id];
        const cx=[165,195,244,153,165,188][id],cy=[370,351,356,352,355,352][id];
        ctx.scale(2,2);mm.scale(2,2);
        ctx.imageSmoothingQuality='high';
        function stamp(n,x,y,w,h,alpha=1,angle=0){
            if(alpha<=0||h<=0||w<=0)return;
            ctx.save();ctx.translate(x,y);ctx.rotate(angle);
            ctx.globalAlpha*=clamp(alpha);
            ctx.drawImage(images.hazards,...cells[n],-w/2,-h/2,w,h);
            ctx.restore();
        }
        function ellipse(x,y,w,h,fill,edge='',line=1,target=ctx){
            target.beginPath();target.ellipse(x,y,w,h,0,0,tau);
            if(fill){target.fillStyle=fill;target.fill();}
            if(edge){target.strokeStyle=edge;target.lineWidth=line;target.stroke();}
        }
        function path(points,color,width=1,dash=[],target=ctx){
            target.save();target.lineCap='round';target.lineJoin='round';target.setLineDash(dash);
            target.beginPath();
            for(const [x,y] of points)target.lineTo(x,y);
            target.strokeStyle=color;target.lineWidth=width;target.stroke();target.restore();
        }
        function halo(x,y,r,c){
            const g=ctx.createRadialGradient(x,y,0,x,y,r);
            g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
            ellipse(x,y,r,r,g);
        }
        function shadow(x,y,w,h){
            ctx.save();ctx.translate(x,y);ctx.scale(1,h/w);halo(0,0,w,'#392733ab');ctx.restore();
        }
        function hudMap(x,y,dx,dy,active){
            const project=([a,b])=>[44+(a-195)*.19,44+(b-350)*.176];
            const [u,v]=project([x,y]),[m,n]=project([cx,cy]);
            mm.fillStyle=['#e9b975','#b98e86','#736475','#9fc472','#9fddf1','#b4b693'][id];
            mm.fillRect(0,0,87,87);
            for(let i=0;i<13;i++){
                const a=i*tau/13;
                ellipse(43+cos(a)*44,43+sin(a)*44,8,8,'#48344944','#fff8e35c',1,mm);
            }
            if(id===2)path([[70,0],[78,29],[71,63],[73,87]],'#ff961e',10,[],mm);
            if(active){
                ellipse(m,n,id===3?20:15,id===3?12:10,id===3?'#38794a':'#bd4532','#fff1b8',1.5,mm);
                mm.font='bold 15px sans-serif';mm.fillStyle='#fff';mm.fillText('!',m-2,n+5);
            }
            for(const p of foes)ellipse(...project(p),3,3,'#f24232','#fff',1,mm);
            mm.save();mm.translate(u,v);mm.rotate(dx||dy?Math.atan2(dx,-dy):0);
            mm.beginPath();mm.moveTo(0,-10);mm.lineTo(7,7);mm.lineTo(0,4);mm.lineTo(-7,7);mm.closePath();
            mm.lineWidth=2;mm.strokeStyle='white';mm.stroke();mm.fillStyle='#087ed6';mm.fill();mm.restore();
        }

        function player(x,y,dx,dy,t,k){
            shadow(x,y,42,11);
            const moving=Boolean(dx||dy),walk=Math.floor(t/(id===3&&k!==3?123:91))%4;
            const slowed=id===4&&k===2;
            if(slowed||id===2&&k===2){
                const tint=id===2?'#ff6333':id===3?'#d4fd87':'#dfffff';
                for(let j=0;j<3;j++){
                    const p=(t/640+j/3)%1;
                    ctx.save();ctx.globalAlpha=1-p;
                    ellipse(x,y-2,19+p*18,6+p*8,'',tint,2);ctx.restore();
                }
            }
            ctx.save();ctx.translate(x,y);
            if(dx< -12)ctx.scale(-1,1);
            if(moving){
                const img=images.hero_moves,w=img.width/4,h=img.height/2;
                ctx.drawImage(img,walk*w,0,w,h,-49,-80,93,93);
            }else{
                const img=images.hero_states;
                ctx.drawImage(img,0,0,img.width/3,img.height/2,-41,-81,84,85);
            }
            ctx.restore();
            if(slowed){
                for(let i=0;i<2;i++){
                    const cy=y+9+i*7+4*sin(t/150),v=[[x-9,cy],[x,cy+5],[x+9,cy]];
                    path(v,'#164954',7);path(v,id===3?'#d2ff72':'#ebffff',3);
                }
            }
        }
        function mobs(t){
            const img=images.region_forms,w=img.width/4,h=img.height/7;
            foes.forEach(([x,y],i)=>{
                const a=t/300+i*7.4,row=[4,3,3,0,2,1][id],z=i%2?48:50;
                shadow(x,y+15,z*.58,9);
                ctx.save();ctx.translate(x,y+sin(a)*2.1);
                if(x>195)ctx.scale(-1,1);
                ctx.drawImage(img,0,h*row,w,h,-z/2,-z*.61,z,z);ctx.restore();
            });
        }

        function ring(x,y,w,h,p,fill='#fd742633'){
            ellipse(x,y,w,h,fill,'#ac321e',5);
            ellipse(x,y,w,h,'','#ffe487',2);
            ctx.save();
            ctx.setLineDash([10,7]);
            ellipse(x,y,w*(1-.68*p),h*(1-.68*p),'','#fffac4',2.5);
            ctx.restore();
            for(let a=0;a<tau;a+=PI/2){
                ctx.save();ctx.translate(x+cos(a)*w,y+sin(a)*h);ctx.rotate(a);
                const corners=[[5,-7],[-3,0],[5,7]];
                path(corners,'#a23319',7);path(corners,'#fff2b3',3);ctx.restore();
            }
        }
        function rock(t){
            const p=clamp(t/1200),f=clamp((t-850)/350),age=t-1200;
            if(t<1200){
                ellipse(cx,cy,62-24*p,42-16*p,'rgba(81,45,39,'+(.2+.55*p)+')');
                ring(cx,cy,83,61,p,'#cd440c42');
                for(let i=0;i<14;i++){
                    const u=(i*.37+t/450)%1;
                    stamp(0,cx+cos(i*1.73)*54,cy+sin(i*1.73)*40-75*(1-u*u),6+i%5,8+i%5,u,i+u);
                }
            }
            if(f&&age<150){
                const y=cy-36-250*(1-f*f);
                for(let j=0;j<6;j++)path([[cx-33+j*14,y-31],[cx-33+j*14,y-55-j%3*12]],'#fff2c990',3);
                stamp(0,cx,y,99,93,Math.min(f*3,1-age/150),f*.5);
            }
            if(age>=0&&age<560){
                const r=age/560;
                ctx.save();ctx.globalAlpha=1-r;
                ellipse(cx,cy,50+73*r,28+61*r,'#ffd96f64','#fff8d3',5*(1-r));
                for(let j=0;j<21;j++){
                    const a=j*2.4,d=27+(59+j%6*6)*r,h=4*r*(1-r)*(30+j%7*6);
                    const x=cx+cos(a)*d,y=cy+sin(a)*d*.64;
                    halo(x,y,23,'#ffebbaea');stamp(0,x,y-h,10+j%8,10+j%7,1,j+r*6);
                }
                ctx.restore();
            }
        }

        function ice(t){
            if(t<1200){
                const p=t/1200;
                const pts=[];
                for(let i=0;i<=14;i++){
                    const a=i*tau/14,r=i%2?.84:1;
                    pts.push([cx+cos(a)*100*r,cy+sin(a)*72*r]);
                }
                path(pts,'#1764a9',5);path(pts,'#f7fcff',2);
                for(let i=0;i<8;i++){
                    const a=i*tau/8,d=clamp(.3+p*.9);
                    const crack=[[cx,cy],[cx+32*cos(a+.24),cy+18*sin(a+.24)],[cx+52*d*cos(a),cy+39*d*sin(a)],[cx+89*d*cos(a+.14),cy+64*d*sin(a+.14)]];
                    path(crack,'#faffff',6);path(crack,'#2472b4',2+p);
                    if(p>.35)path([crack[2],[cx+83*d*cos(a-.28),cy+51*d*sin(a-.28)]],'#2876b8',2);
                }
            }else{
                stamp(5,cx,cy,223,161);
                for(let j=0;j<4;j++){
                    const p=(t/1100+j/4)%1;
                    ctx.save();ctx.globalAlpha=1-p;
                    ellipse(cx-7,cy+7,55*p,32*p,'','#bbf7ff',2);ctx.restore();
                }
                if(t<1790){
                    const r=(t-1200)/590;
                    for(let j=0;j<18;j++){
                        const a=j*2.4,d=45+75*r;
                        ctx.save();ctx.translate(cx+cos(a)*d,cy+sin(a)*d*.7-4*r*(1-r)*(24+j%5*9));
                        ctx.rotate(j+r*3);ctx.globalAlpha=1-r;
                        ctx.fillStyle='#7adbf7';ctx.fillRect(-6,-6,13,15);ctx.fillStyle='white';ctx.fillRect(-6,-6,13,6);
                        ctx.restore();
                    }
                }
            }
            for(let i=0;i<15;i++){
                const p=(i*.669+t/1430)%1;
                ctx.save();ctx.globalAlpha=sin(p*PI);
                halo(cx+84*cos(i*5.67)+12*sin(p*4),cy+45*sin(i*5.67)-p*63,16+p*32,'#ffffffb9');
                ctx.restore();
            }
        }
        function spikes(t){
            const active=t>=900&&t<1500,lift=t<900?t/900:t<1500?1:0;
            const top=cy-60-lift*7;
            shadow(cx,cy+21,117,79);
            if(t<1500){
                ctx.beginPath();ctx.roundRect(cx-91,cy-74,182,142,17);
                ctx.strokeStyle='#b13119';ctx.lineWidth=6;ctx.stroke();
                ctx.strokeStyle='#ffe480';ctx.lineWidth=3;ctx.stroke();
            }
            stamp(6,cx,top+60,171,120);
            const height=clamp((t-881)/85)*clamp((1500-t)/74)*65;
            for(let j=0;j<3;j++)for(let i=0;i<3;i++){
                const x=cx+(i-1)*(40+j*3),y=top+[25,53,86][j];
                if(t<900){
                    const f=.5+.5*cos(t/48-j*.55);
                    ellipse(x,y,13,9,'#bd3016','#ffc238',2);
                    halo(x,y,14+f*7,'#ffed22');
                    ellipse(x,y,5,3,'#fffab7');
                }else if(active){
                    halo(x,y,23,'#ff5412');
                    stamp(7,x,y-height/2+7,29,height);
                    if(t<1040)path([[x+7,y-height-3],[x+7,y-height-15]],'#fff4c9',2);
                }
            }
        }


        // 预排镜头。第一秒走近机关，随后两种走位分支使用相同的落点。
        const start=[cx+16,cy+20],end=[cx+116,cy+20];
        const trail=[[0,cx-67,cy+147],[1000,...start],[1260,...start],[1900,...end],[2660,cx+123,cy-67],[3800,cx+36,cy-134]];
        const still=trail.slice(0,3).concat([[3450,...start],[4000,cx+72,cy+41]]);
        const hp=root.querySelector('.bars u');
        return (ms,stay)=>{
            const [x,y,dx,dy]=position(stay?still:trail,ms);
            const t=ms-1000,left=sc.delay-t,show=t>=0,warning=show&&left>0;
            const live=t>=sc.delay&&t<sc.delay+sc.duration;
            const struck=stay&&left<=0;
            const phase=!show?0:warning?1:live?2:3;
            const [sx,sw]=[[1,381],[385,378],[767,382]][id%3];
            ctx.drawImage(images.biomes,sx,id<3?1:676,sw,id<3?672:691,0,0,390,693);
            mobs(ms);
            if(show){
                ctx.save();
                ctx.translate(cx,cy);ctx.scale(.78,.78);ctx.translate(-cx,-cy);
                if(id===0)rock(t);
                if(id===5)spikes(t);
                if(id===4&&phase!==3)ice(t);
                if(id===4&&phase===3){
                    ellipse(cx,cy,62,36,'#eefaff75','#f4ffff',2);
                    for(let j=0;j<5;j++)path([[cx+29-j*9,cy-14],[cx+17-j*9,cy+5]],'#ffffffb5',2);
                }
                ctx.restore();
            }
            if(warning){
                ctx.save();
                const u=cx+97+4*sin(t/86);
                for(const d of [0,12]){
                    const sign=[[u+d,cy+10],[u+d+9,cy+19],[u+d,cy+28]];
                    path(sign,'#104944',9);path(sign,'#b6fff0',4.5);
                }
                ctx.restore();
            }
            player(x,y,dx,dy,ms,struck&&live?2:0);
            if(struck&&live&&id!==4){
                const pct=clamp(-left/550);
                ctx.save();
                ctx.font='900 22px Microsoft YaHei';ctx.textAlign='center';
                ctx.lineWidth=5;ctx.strokeStyle='#742413';ctx.fillStyle='#fff2ae';
                const ty=y-90-pct*24;
                ctx.strokeText('−'+sc.hit+'%',x,ty);ctx.fillText('−'+sc.hit+'%',x,ty);
                ctx.restore();
            }
            hp.style.width=(82-(struck?sc.hit:0))+'%';
            hudMap(x,y,dx,dy,warning||(id===5&&live));
            const length=Math.hypot(dx,dy)||1;
            joy.style.setProperty('--dx',24*dx/length+'px');
            joy.style.setProperty('--dy',24*dy/length+'px');
            top.hidden=go.hidden=!show;
            bar.parentNode.hidden=!warning;
            bar.style.width=100*clamp(left/sc.delay)+'%';
            const alert=warning||live&&stay;
            top.classList.toggle('green',!alert);
            top.classList.toggle('notice',alert);
            top.querySelector('svg').style.display=alert?'':'none';
            desc.textContent=!show?'':warning?sc.signal+'　'+(Math.ceil(left/100)/10).toFixed(1)+' 秒':
                phase===3?'机关已失效':stay?sc.fail:'成功避开 · 无伤';
            go.textContent=warning?'向右移出标记范围':live?stay?sc.cost:'没有受到影响':'原路折返不会再次触发';
            root.dataset.phase=phase;
            root.dataset.hit=String(struck);
        };
    }
    const cases=[
        {id:5,no:'12',name:'尖刺',place:'遗忘墓地',level:25,delay:900,duration:600,signal:'踩到机关',hit:6,fail:'尖刺命中',cost:'损失 6% 最大生命',notes:['普通石路，小地图不提前标出机关。','脚底踩中，石板抬升，留 0.9 秒走开。','尖刺伸出 0.6 秒，每人最多命中一次。','孔洞保留，尖刺不会再弹出。']},
        {id:4,no:'11',name:'薄冰',place:'冰封峡谷',level:38,delay:1200,duration:1200,signal:'冰面开裂',hit:0,fail:'移速降低 20%',cost:'减速 1.2 秒，不扣血',notes:['冰面完整，看不到裂缝或绕行提示。','冷雾和裂纹显形，1.2 秒后塌陷。','塌陷时仍在范围内才减速，仍可转向。','冰面重新冻结，减速结束。']},
        {id:0,no:'07',name:'落石',place:'龙骨荒原',level:63,delay:1200,duration:560,signal:'碎石坠落',hit:8,fail:'落石命中',cost:'损失 8% 最大生命',notes:['崖边没有圆影，经过附近不会触发。','踩中松石，落点锁定，留 1.2 秒侧移。','落地只判一次。碎屑消散期间不会再受伤。','碎石散去，通道保持畅通。']}
    ];
    const $=s=>document.querySelector(s);
    if(location.search.includes('board'))document.body.classList.add('board');
    const frames=[480,1450,2310,3690];
    let second=false,ms=480,anim=0,base=0,views=[];
    const headings=['踩中前 · 地面和地图均隐藏','踩中后 · 先显形再倒数','及时移开 · 安全通过','机关失效 · 折返安全'];
    function show(value){
        ms=Math.round(Math.max(0,Math.min(value,4000)));
        const f=ms<1000?0:ms<1900?1:ms<3400?2:3;
        $('h2').textContent=f===2&&second?'留在原地 · 触发后果':headings[f];
        $('input').value=ms;
        $('output').textContent=ms+' ms';
        for(const v of views){
            v.paint(ms,second);
            const k=Number(v.screen.dataset.phase);
            v.buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
            v.note.textContent=v.data.notes[k];
        }
    }
    function stop(){
        cancelAnimationFrame(anim);anim=0;$('#go').textContent=ms===4000?'再播放':'播放';
    }
    function run(reset=false){
        stop();
        if(reset||ms===4000)show(0);
        base=performance.now()-ms;
        const step=now=>{
            show(now-base);
            if(ms===4000)stop();else anim=requestAnimationFrame(step);
        };
        anim=requestAnimationFrame(step);$('#go').textContent='暂停';
    }
    function branch(stay){
        second=stay;
        $('#dodge').setAttribute('aria-pressed',String(!stay));
        $('#stay').setAttribute('aria-pressed',String(stay));
        run(true);
    }
    ready.then(()=>{
        $('#go').onclick=()=>anim?stop():run();
        $('#again').onclick=()=>run(true);
        $('#dodge').onclick=()=>branch(false);
        $('#stay').onclick=()=>branch(true);
        $('input').oninput=e=>{show(+e.target.value);stop();};
        for(const sc of cases){
            const node=document.createElement('article');
            const code='FB01-C'+sc.no;
            node.className='motion';
            node.innerHTML='<div class="cap"><b>'+code+' R2</b><span>'+sc.place+' · '+sc.name+'</span></div>'+
                '<div class="holder" role="button" tabindex="0" aria-label="播放或暂停"><div class="screen">'+
                '<canvas width="780" height="1386"></canvas>'+head(sc.place+' · 第3波','狩猎区').replace('Lv.20','Lv.'+sc.level)+
                '<div class="mini"><canvas class="maplayer" width="174" height="174"></canvas></div><div class="compass">北</div>'+
                pill(15,152,85,24,sym('map',14)+'地图','loc')+
                pill(112,83,201,43,sym('alert',18)+'<span></span>','notice msg')+
                a(125,118,175,5,'<i></i>','','at barline')+
                '<div class="joy drive"></div>'+pill(141,595,233,45,'','go')+'</div></div>'+
                '<div class="controls"><button>隐藏</button><button>踩中</button><button>判定</button><button>失效</button></div>'+
                '<p class="note"></p>';
            $('.grid').append(node);
            const screen=node.querySelector('.screen'),holder=node.querySelector('.holder');
            const buttons=[...node.querySelectorAll('button')];
            buttons.forEach((b,i)=>b.onclick=()=>{stop();show(frames[i]);});
            holder.onclick=()=>$('#go').click();
            holder.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();holder.click();}};
            const fit=()=>screen.style.transform='scale('+holder.getBoundingClientRect().width/390+')';
            new ResizeObserver(fit).observe(holder);fit();
            views.push({data:sc,screen,buttons,note:node.querySelector('.note'),paint:bind(screen,sc)});
        }
        show(ms);
        document.body.dataset.ready='1';
        document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    });
})();
