// 时间为分镜的本地毫秒。图集只读，人物走位、落物抛射、余烬和机关独立绘制。
(() => {
    const scenes=[
        {
            title:'落石 · 侧移',place:'龙骨荒原',level:63,where:'崖边  ·  落点锁定',id:0,
            cuts:[0,740,1200,1760],stills:[490,1050,1240,2690],end:3350,main:1,
            labels:['收拢','侧移','落地','通过'],
            notes:['碎屑先落，圆影在固定落点收拢。','预警共 1,200 毫秒，离开圆影即可。','落地只判一次，碎石沿地面飞散。','碎石消失，原落点不封路。'],
            msgs:['落石 · 看圆影','落石 · 快离开','落石 · 已落地','落点已清空'],
            tips:['圆影收拢前向右躲','向右移出圆影','只在落地时判定一次','碎石不挡路'],
            points:[[0,171,405],[220,171,405],[760,261,418],[1210,297,384],[1680,298,335],[2170,247,298],[3000,190,240]],
            safe:[[254,418],[301,369],[292,314],[239,290],[186,232]]
        },
        {
            title:'火柱 · 等熄灭',place:'熔岩山脉',level:48,where:'喷口  ·  间歇喷发',id:1,
            cuts:[0,1000,1800,2730],stills:[760,1390,1950,3210],end:3500,main:1,
            labels:['地缝亮','喷发','熄灭','通过'],
            notes:['地缝亮起，火星向上喷出，预警 1,000 毫秒。','火柱喷发 800 毫秒，可等待或左绕。','火柱已熄灭，残留火星无伤害。','从熄灭的喷口经过，左侧也可绕行。'],
            msgs:['火柱 · 地缝升温','火柱 · 喷发中','火柱 · 已熄灭','通过喷口'],
            tips:['留意竖直火星','稍等熄灭，或从左绕行','现在可以通过','余烬不会造成伤害'],
            points:[[0,236,524],[530,220,484],[1820,220,484],[2570,193,361],[3330,181,234]],
            safe:[[212,482],[109,442],[77,355],[87,278],[125,229],[134,186]]
        },
        {
            title:'岩浆 · 离开热区',place:'熔岩山脉',level:51,where:'岸边  ·  持续高温',id:2,
            cuts:[0,650,1450,1950],stills:[370,1020,1520,2700],end:3450,main:1,
            labels:['岸线','踏入','灼伤','离开'],
            notes:['常亮熔纹标边，左侧灰色石路可绕行。','踏入先提醒，停留未满 800 毫秒不伤血。','持续停留满 800 毫秒才开始周期伤害。','离开立刻停止灼伤，岩浆仍在。'],
            msgs:['岩浆 · 当心岸线','岩浆 · 尽快离开','岩浆 · 正在灼伤','已离开岩浆'],
            tips:['沿左侧冷石绕行','停满 0.8 秒才会灼伤','向左走上冷石','离开后立即停止灼伤'],
            points:[[0,185,509],[650,215,414],[960,229,380],[1460,229,380],[1950,145,355],[2360,95,318],[3210,145,214]],
            safe:[[185,509],[122,458],[78,397],[80,306],[120,240],[167,204]]
        },
        {
            title:'沼泽 · 走硬地',place:'幽暗森林',level:18,where:'林间湿地  ·  持续减速',id:3,
            cuts:[0,710,1500,2130],stills:[350,1080,1710,2640],end:3460,main:1,
            labels:['波纹','踏入','减速','恢复'],
            notes:['看芦苇和气泡，右侧浅色硬地可绕行。','脚底进入水面，移速立刻降低 20%。','穿过水面时只减速，不叠加、不扣血。','离开泥水立即恢复，沿右岸前进。'],
            msgs:['沼泽 · 看波纹','移速降低 20%','移速降低 20%','移速已恢复'],
            tips:['沿右侧硬地绕行','只减速，不扣血','减速不会叠加','回到硬地，正常移动'],
            points:[[0,175,514],[710,176,421],[1500,219,350],[2130,277,318],[2630,295,255],[3330,222,199]],
            safe:[[175,514],[276,456],[313,380],[302,282],[244,201]]
        },
        {
            title:'寒冰窟 · 绕裂隙',place:'冰封峡谷',level:38,where:'薄冰  ·  局部塌陷',id:4,
            cuts:[0,750,1200,2400],stills:[450,1050,1460,2960],end:3500,main:2,
            labels:['冷雾','冰裂','塌陷','恢复'],
            notes:['冷雾飘起，冰纹逐渐分叉。','裂纹扩展，预警共 1,200 毫秒。','冰面局部塌陷，踩在边缘只会短暂减速。','移速恢复，沿外侧绕行，无强制转向。'],
            msgs:['薄冰 · 注意冷雾','薄冰 · 即将塌陷','寒冰窟 · 短暂减速','移速已恢复'],
            tips:['沿右侧绕开裂纹','快离开裂隙','仍可自由走位','外侧冰面可以通行'],
            points:[[0,179,511],[760,182,422],[1200,206,396],[1800,265,379],[2400,298,316],[3300,226,214]],
            safe:[[179,511],[273,455],[307,371],[290,284],[223,202]]
        },
        {
            title:'尖刺 · 等缩回',place:'遗忘墓地',level:25,where:'机关石板  ·  规律起落',id:5,
            cuts:[0,900,1500,2330],stills:[630,1190,1680,2970],end:3300,main:1,
            labels:['抬升','伸出','缩回','通过'],
            notes:['石板抬升，孔洞依次亮起，预警 900 毫秒。','尖刺伸出 600 毫秒，同一轮只判一次。','刺尖收回后再踏上石板。','缩回期间安全，右侧始终有路。'],
            msgs:['尖刺 · 石板抬升','尖刺 · 已伸出','尖刺 · 已收回','已通过石板'],
            tips:['留意闪动的孔洞','等尖刺缩回再走','现在可踏上石板','同一轮不会重复命中'],
            points:[[0,150,531],[440,163,485],[1550,163,485],[2290,193,354],[3090,203,221]],
            safe:[[169,486],[275,452],[321,383],[312,295],[247,217]]
        }
    ];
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
        const {id,safe}=sc;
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
            const line=safe.map(project);
            path(line,'#fffbd6',4,[],mm);path(line,'#00726b',2,[],mm);
            for(const p of foes)ellipse(...project(p),3,3,'#f24232','#fff',1,mm);
            mm.save();mm.translate(u,v);mm.rotate(dx||dy?Math.atan2(dx,-dy):0);
            mm.beginPath();mm.moveTo(0,-10);mm.lineTo(7,7);mm.lineTo(0,4);mm.lineTo(-7,7);mm.closePath();
            mm.lineWidth=2;mm.strokeStyle='white';mm.stroke();mm.fillStyle='#087ed6';mm.fill();mm.restore();
        }
        function lane(t){
            ctx.save();ctx.lineDashOffset=-t/48;
            path(safe,'#054b58bd',6,[2,12]);path(safe,'#ffffeb',3.4,[2,12]);
            const [x,y]=safe.at(-1),[a,b]=safe.at(-2);
            ctx.translate(x,y);ctx.rotate(Math.atan2(x-a,b-y));
            const tip=[[-11,8],[0,-4],[11,8]];
            path(tip,'#04504d',10);path(tip,'#97ffdb',5);ctx.restore();
        }
        function player(x,y,dx,dy,t,k){
            shadow(x,y,42,11);
            const moving=Boolean(dx||dy),walk=Math.floor(t/(id===3&&k!==3?123:91))%4;
            const slowed=id===3&&(k===1||k===2)||id===4&&k===2;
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
        function sparks(t,x,y,n,h,w){
            ctx.save();ctx.globalCompositeOperation='lighter';
            for(let i=0;i<n;i++){
                const p=(t/(620+i%5*65)+i*.277)%1;
                const u=x+w*sin(i*4.64)+sin(i*7+p*6)*5,v=y-p*h;
                ctx.globalAlpha=sin(PI*p);halo(u,v,8,'#f93100bb');
                path([[u,v],[u,v-3-i%7]],i%2?'#ffbf33':'#fff58f',1+i%3);
            }
            ctx.restore();
        }
        function vent(t){
            const hot=t<1800,burst=t>=1000&&hot;
            if(hot){
                ring(cx,cy,81,57,clamp(t/1000));
                for(let j=0;j<9;j++){
                    const a=j*2.4;
                    const crack=[[cx,cy],[cx+49*cos(a),cy+31*sin(a)],[cx+58*cos(a+.17),cy+40*sin(a+.17)],[cx+77*cos(a),cy+53*sin(a)]];
                    path(crack,'#a8331d',6);path(crack,'#ffdb4b',2.5);
                }
            }
            shadow(cx,cy+11,89,49);stamp(1,cx,cy,124,90);
            if(hot){
                ellipse(cx,cy,23,13,'#fa4919','#ffad34',2);
                halo(cx,cy,48+10*sin(t/70),'#fff255ff');
            }
            if(burst){
                const age=t-1000;
                halo(cx,cy-50,122,'#ff5f00ab');
                for(let i=0;i<10;i++){
                    const f=(age+i*80)%430/430;
                    const h=135*f+40;
                    halo(cx+sin(i*3.9)*21*(1-f),cy-8-h*.8,24*(1-f)+9,'#ff8a17af');
                }
                const h=(178+11*sin(t/44))*clamp((age+20)/120)*clamp((1800-t)/124);
                stamp(2,cx,cy+11-h/2,111,h);
            }
            if(t<2070)sparks(t,cx,cy,burst?34:14,burst?184:hot?89:33,burst?61:35);
        }
        function pool(t,mud){
            const y=cy+(mud?4:0);
            shadow(cx,y+18,137,86);
            if(!mud){
                [[123,463],[83,415],[73,361],[81,308],[102,256],[153,218]].forEach(([x,y],i)=>{
                    shadow(x,y+6,38,16);stamp(8,x,y,60,36,1,.15*sin(i*3));
                });
            }
            stamp(mud?4:3,cx,mud?340:cy,mud?252:224,mud?190:161);
            ctx.save();
            for(let j=0;j<9;j++){
                const p=(t/(950+67*j)+.39*j)%1;
                const x=cx+sin(j*2.36)*66,b=y+cos(j*3.13+j*.8)*34;
                ctx.globalAlpha=.75*sin(p*PI);
                ellipse(x,b,6+p*18,3+p*8,'',mud?'#bcffd8':'#fff877',1.5);
                if(j%2){
                    const r=(1-p)*7+2;
                    ellipse(x,b-2,r,r*.84,mud?'#69dcad':'#ffb600','#fff8af',1);
                    ellipse(x-2,b-4,r*.36,r*.23,'#fffdeb');
                }
            }
            ctx.restore();
            if(!mud){
                ctx.save();ctx.globalCompositeOperation='lighter';
                for(let j=0;j<7;j++)halo(cx+56*cos(j),cy+32*sin(j),25+12*sin(t/240+j),'#fd680044');
                ctx.restore();sparks(t,cx,cy+3,10,76,80);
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
        return (t,k)=>{
            const [x,y,dx,dy]=position(sc.points,t);
            const finished=[t>=1200,t>=1800,t>=1950,t>=2130,t>=2400,t>=1500][id];
            const [sx,sw]=[[1,381],[385,378],[767,382]][id%3];
            ctx.drawImage(images.biomes,sx,id<3?1:676,sw,id<3?672:691,0,0,390,693);
            mobs(t);
            [rock,vent,()=>pool(t,false),()=>pool(t,true),ice,spikes][id](t);
            ctx.save();
            ctx.globalAlpha=clamp(1-(t-sc.cuts[3])/380);
            lane(t);
            ctx.restore();
            player(x,y,dx,dy,t,k);
            hudMap(x,y,dx,dy,id===2||id===3||id===4||!finished);
            const duration=[1200,1000,800,0,1200,900][id];
            const phase=id===2?t-650:t;
            const left=duration-phase;
            const countdown=duration>0&&phase>=0&&left>0;
            const symbol=top.querySelector('svg');
            symbol.style.display=finished&&!(id===0&&k===2)?'none':'';
            top.classList.toggle('notice',!finished);
            top.classList.toggle('green',finished);
            desc.textContent=sc.msgs[k]+(countdown?'  '+(Math.ceil(left/100)/10).toFixed(1)+' 秒':'');
            bar.parentNode.hidden=!countdown;
            bar.style.width=(countdown?100*left/duration:0)+'%';
            go.textContent=sc.tips[k];
            const len=Math.max(1,Math.hypot(dx,dy));
            joy.style.setProperty('--dx',24*dx/len+'px');
            joy.style.setProperty('--dy',24*dy/len+'px');
        };
    }
    window.trapReview={scenes,bind,ready};
})();
