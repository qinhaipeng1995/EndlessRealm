import type { Battle } from '../shared/battle.ts';
import { VENOM as V } from '../configs/ranged.ts';
import { hasPoses, poseTile } from './monsterArt.ts';

type Pen=CanvasRenderingContext2D;
type Color=string|CanvasGradient;
const pi=Math.PI,cream='#fffae7',lime='#d7fb76';

function kit(c:Pen,t=0,quiet=false){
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
function grad(x:number,y:number,r:number,a:string,b:string){if(!c.createRadialGradient)return b;const h=c.createRadialGradient(x-r*.2,y-r*.38,r*.05,x,y,r);h.addColorStop(0,a);h.addColorStop(1,b);return h}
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
function pool(x:number,y:number){
 c.save();c.translate(x,y);
 oval(0,0,46,46,'#51347791','#3f2b61',4);
 oval(0,0,45,45,grad(0,0,46,'#925caa99','#583680ce'),'#e7f98f',2.3);
 for(let i=0;i<11;i++){
  const a=i*2.4, d=30+(i%3)*4;
  oval(Math.cos(a)*d,Math.sin(a)*d,4+i%3,3,'#92c93ada','#d6ff78',1.3);
 }
 for(let i=0;!quiet&&i<14;i++){
  const f=(t/1100+i*.337)%1,x=Math.cos(i*2.2)*(40-i%4*4),y=Math.sin(i*2.2)*35-f*20;
  c.globalAlpha=1-f;oval(x,y,2+i%3,2+i%3,'#b6ed4b','#f4ffbc',1.5);
 }
 c.restore();
}
return {rect,oval,label,stroke,poisoner,bottle,pool};
}

export function fungus(g:Pen,x:number,y:number,scale:number,held=true){
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    kit(g).poisoner(0,0,held);
    g.restore();
}

export function poisonGround(g:Pen,b:Battle,quiet:boolean,art?:HTMLImageElement){
    if(!b.waves.pools?.length)return;
    g.save();
    for(const q of b.waves.pools)if(q.left>0&&q.left<=V.duration){
        if(!art||!hasPoses(art)) {
            kit(g,V.duration-q.left,quiet).pool(q.x,q.y);
            continue;
        }
        // 固定半径的池缘，气泡只在圈内上浮。
        poseTile(g,art,14,q.x,q.y,V.radius*2/.94);
        if(!quiet){
            g.save();
            for(let i=0;i<5;i++){
                const f=((V.duration-q.left+i*211)%1100)/1100;
                g.globalAlpha=.85*(1-f);
                g.beginPath();
                g.arc(q.x+Math.cos(i*2.4)*26,q.y+Math.sin(i*2.4)*19+7-14*f,1.5+f*2,0,2*pi);
                g.fillStyle=lime;g.fill();
            }
            g.restore();
        }
    }
    g.restore();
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
        label('毒瓶 '+(Math.ceil(left/100)/10).toFixed(1)+'秒',x,y+60,14,'#ffefa4','center',4);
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
            label('毒池 '+(Math.ceil(q.left/100)/10).toFixed(1)+'秒',q.x,q.y+59,14,lime,'center',4);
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
