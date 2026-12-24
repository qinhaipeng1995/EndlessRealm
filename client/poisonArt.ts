import type { Battle } from '../shared/battle.ts';
import { VENOM as V } from '../configs/ranged.ts';
import { hasPoses, poseTile } from './monsterArt.ts';

type Pen=CanvasRenderingContext2D;
type Color=string|CanvasGradient;
const pi=Math.PI,cream='#fffae7',lime='#d7fb76';

function kit(c:Pen){
function rect(x:number,y:number,a:number,b:number,r:number,fill:Color,stroke?:string,weight=1){
 c.beginPath(); c.moveTo(x+r,y);c.arcTo(x+a,y,x+a,y+b,r);c.arcTo(x+a,y+b,x,y+b,r);c.arcTo(x,y+b,x,y,r);c.arcTo(x,y,x+a,y,r);c.closePath(); paint(fill,stroke,weight);
}
function paint(fill:Color,stroke:string|undefined,n:number){
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=n;c.stroke()}
}
function oval(x:number,y:number,a:number,b:number,fill:Color,stroke?:string,width=1,angle=0){
 c.beginPath();c.ellipse(x,y,a,b,angle,0,pi*2);paint(fill,stroke,width);
}
function label(s:string,x:number,y:number,size=14,col=cream,side:CanvasTextAlign='center',outline=0){
 c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.textAlign=side;c.textBaseline='middle';
 if(outline){c.strokeStyle='#193638';c.lineWidth=outline;c.lineJoin='round';c.strokeText(s,x,y)}
 c.fillStyle=col;c.fillText(s,x,y);
}
function stroke(pts:number[][],col:string,size:number,dash:number[]=[]){
 c.beginPath();c.setLineDash?.(dash);pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.lineWidth=size;c.stroke();c.setLineDash?.([]);
}
function shadow(x:number,y:number,r:number){oval(x,y,r,r*.32,'#17332942')}
function grad(x:number,y:number,r:number,a:string,b:string){
    const h=c.createRadialGradient?.(x-r*.2,y-r*.38,r*.05,x,y,r);
    if(!h?.addColorStop)return b;
    h.addColorStop(0,a);h.addColorStop(1,b);return h;
}
function bottle(x:number,y:number,s:number,turn=0){
 c.save();c.translate(x,y);c.rotate(turn);c.scale(s,s);
 rect(-4,-15,8,8,1,'#df995c','#61305b',1.4);
 rect(-5,-11,10,9,2,'#e9fbba','#51345c',1.5);
 oval(0,1,10,10,'#d6ffd9','#51345c',1.6);
 oval(0,2,8,7,grad(0,2,8,'#d5ff49','#129842'));
 oval(0,-1,7.5,2,'#e5ff58');
 oval(-4,-3,2,3,'#fff');oval(3,4,1,1,'white');c.restore();
}
function poisoner(x:number,y:number,held=true){
 c.save();c.translate(x,y);shadow(0,28,31);
 for(const d of [-1,1]) oval(12*d,23,9,7,'#593776','#3b315f',1.5);
 oval(0,3,26,24,grad(0,3,27,'#f7e5ff','#8046ad'),'#513364',1.8);
 oval(0,7,20,15,grad(0,7,21,'#fffce0','#debde0'));
 for(const d of [-1,1]){
  oval(d*8,4,3.3,5,'#411847');oval(d*8-1,2,1,1,'white');
  oval(d*14,10,4,2.5,'#f793a8');oval(d*24,13,6.5,8,'#a36bce','#63398c',1);
 }
 stroke([[-3,11],[0,13],[3,11]],'#572343',1.6);
 oval(0,-13,33,13,'#67409a','#443172',2);
 oval(-1,-19,31,18,grad(-1,-20,30,'#e6a5ff','#7a43be'),'#613692',1.5);
 for(const [u,v,r] of [[-16,-24,6],[3,-16,4],[18,-22,5],[-22,-14,2]]){
  oval(u,v,r,r*.76,'#e8ffc2');oval(u-1,v-1,r*.6,r*.44,'#fbffdf');
 }
 oval(-8,-36,11,4,'#86ca32','#4d7735',1,.56);oval(6,-38,10,4,'#c0e844','#4d7735',1,-.7);
 if(held)bottle(29,7,1.18,.24);c.restore();
}
return {rect,oval,label,stroke,poisoner,bottle,grad};
}

export function fungus(g:Pen,x:number,y:number,scale:number,held=true){
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    kit(g).poisoner(0,0,held);
    g.restore();
}

const bubbles = [[22,-16,.49,7],[-22,22,.72,5],[29,-9,.23,2.6],[-28,17,.15,2.2]];
// 直接取房间剩余时间。重连、切后台和丢帧时不重播。
export function poisonGround(g:Pen,b:Battle,quiet:boolean,art?:HTMLImageElement){
    if(!b.waves.pools?.length)return;
    const {oval,grad}=kit(g);
    for(const q of b.waves.pools)if(q.left>0&&q.left<=V.duration){
        const age=V.duration-q.left, t=age/1000, end=Math.min(1,q.left/540);
        const size=1-.84*(1-end)**2;
        g.save();
        g.translate(q.x,q.y);
        g.globalAlpha=Math.sqrt(end);
        if(end<1)g.scale(size,size);
        g.save();
        g.rotate(.35*Math.sin(t*1.55)-.28+.55*(1-end));
        if(art&&hasPoses(art))poseTile(g,art,14,0,0,V.radius*2/.94);
        else {
            oval(0,0,44,44,'#782baca6','#e680ff',2);
            oval(-4,2,21,2.2,'#d8f459a8',undefined,1,.25);
        }
        g.restore();
        // 两簇药泡有各自的生长和破裂周期，浅色涟漪只留在圈内。
        for(let i=0;i<bubbles.length;i++){
            const a=bubbles[i], big=i<2;
            const f=(t/(1.52+i*.17)+a[2])%1;
            const x=a[0]+1.6*Math.sin(t*3+i), y=a[1]+2-6*f;
            const r=a[3]*Math.min(1,f*3.5)*(.93+.07*Math.sin(7*f));
            if(f<.8 && r>.1){
                const c=big?grad(x,y,r,'#f4ff8b','#778b0a'):'#bede49';
                if(big)oval(x,y+r*.49,r*1.12,r*.66,'#47135680');
                oval(x,y,r,r,c,'#e6fda8',.8);
                if(big){
                    oval(x,y+r*.47,r*.76,r*.35,'#daff48');
                    oval(x-r*.39,y-r*.53,r*.35,r*.18,'#fffef6',undefined,1,-.43);
                }
            }else if(big && f>=.8){
                const s=(f-.8)*5;
                g.globalAlpha=end*(1-s);
                oval(x,y,r*(1+s),r*(.55+s*.45),'#ffffff08','#fff0ff',1.3-s);
                oval(x,y-6-4*s,1.6*(1-s),2*(1-s),'#edff8a');
                g.globalAlpha=Math.sqrt(end);
            }
        }
        if(!quiet || age<310){
            const f=(age%1200)/1200;
            oval(6,-10,2+14*f,1+7*f,'#ffffff02','#f7dcff99',1.4*(1-f));
        }
        g.restore();
    }
}

// 读秒优先在脚圈下方。靠近觉醒、摇杆或底边时翻到上方，避开两侧裁剪。
export function poisonTimer(x:number,y:number,p:{x:number;y:number}){
    if(Math.abs(x-p.x)>195+V.radius || Math.abs(y-p.y)>345+V.radius)return {x,y:y+V.radius+13};
    const tx=Math.min(p.x+145,Math.max(p.x-145,x));
    const below=y+V.radius+13;
    const dy=below-p.y;
    return {x:tx,y:dy>304||(dy>138&&Math.abs(tx-p.x)>40)?y-V.radius-13:below};
}
export function poisonFront(g:Pen,b:Battle,quiet:boolean,art?:HTMLImageElement){
    const t=b.toxin;
    if(!t?.flash&&!b.waves.pools?.length&&!b.enemies.some(e=>e.bottle))return;
    g.save();
    const {label,oval,bottle,stroke}=kit(g);
    function mark(x:number,y:number,left:number){
        oval(x,y,V.radius,V.radius,'rgba(169,38,93,.15)','#902d4b',4);
        g.beginPath();
        g.arc(x,y,V.radius,-pi/2,-pi/2+2*pi*(1-left/(V.wind+V.flight)));
        g.lineWidth=3;g.strokeStyle='#ffdf7c';g.stroke();
        const pos=poisonTimer(x,y,b.player??{x,y});
        label('毒瓶 '+(Math.ceil(left/100)/10).toFixed(1)+'秒',pos.x,pos.y,14,'#ffefa4','center',4);
    }
    for(const e of b.enemies){
        const q=e.bottle;
        if(!q||e.hp<=0)continue;
        mark(q.x,q.y,q.left+V.flight);
        if(!hasPoses(art))bottle(e.x+19,e.y-19-13*(1-q.left/V.wind),.9,-.23);
    }
    for(const q of b.waves.pools??[]){
        if(q.left<=0)continue;
        if(q.left<=V.duration){
            // 内部液膜收尽前，真实伤害边界和计时持续可见。
            const strong=quiet || q.left<540 || b.enemies.length>=20 || !!b.effects?.length;
            g.beginPath();g.arc(q.x,q.y,V.radius,0,2*pi);
            if(strong){g.strokeStyle='#4c1459';g.lineWidth=3;g.stroke()}
            g.strokeStyle=strong?'#ffceff':'#f2acffce';g.lineWidth=strong?1.5:1;g.stroke();
            const pos=poisonTimer(q.x,q.y,b.player??q);
            label('毒池 '+(Math.ceil(q.left/100)/10).toFixed(1)+'秒',pos.x,pos.y,14,lime,'center',4);
            continue;
        }
        mark(q.x,q.y,q.left-V.duration);
        const u=1-(q.left-V.duration)/V.flight;
        const start=q.from.x+(hasPoses(art)&&q.x<q.from.x?-19:19);
        const arc=(v:number)=>[start*(1-v)+q.x*v,(q.from.y-32)*(1-v)+q.y*v-208*v*(1-v)];
        if(!quiet)stroke(Array.from({length:17},(_,i)=>arc(i/16)),'#fffab3',2,[4,5]);
        const [x,y]=arc(u);
        if(art&&hasPoses(art)){
            g.save();g.translate(x,y);if(!quiet)g.rotate(u*2*pi);
            if(quiet){
                // 飞行中的瓶身与绿色种子区分。只描玻璃瓶底，保留瓶颈轮廓。
                g.beginPath();g.arc(0,3,10.3,0,2*pi);
                g.strokeStyle='#371843';g.lineWidth=4;g.stroke();
                g.strokeStyle='#ffec99';g.lineWidth=1.7;g.stroke();
            }
            poseTile(g,art,13,0,0,28);
            g.restore();
        }else bottle(x,y,1.1,quiet?0:u*2*pi);
    }
    if(t?.flash&&t.last)label('−'+t.last,b.player.x+32,b.player.y-30-(quiet?0:20*(1-t.flash/460)),18,lime,'center',4);
    g.restore();
}

export function poisonHud(g:Pen,b:Battle,y:number){
    const n=b.toxin?.stacks;
    if(!n)return;
    g.save();
    const {rect,label,bottle}=kit(g);
    rect(11,y,164,35,13,'#362548ee','#e5efaa',1.5);
    bottle(28,y+18,.73,.18);
    label('中毒 '+n+' 层   回复 −'+n*10+'%',104,y+13,13,lime);
    for(let i=0;i<5;i++)rect(44+i*24,y+24,20,5,2,i<n?lime:'#927598');
    g.restore();
}
