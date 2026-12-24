import type { Enemy } from '../shared/waves.ts';
import {stroke} from './fxSheet.ts';
type Pen=CanvasRenderingContext2D;

// 主视口中心为 (195,345)，手记血条占 (109,83) 到 (310,132)。
// 预留四字名称和镜头抖动的空间。血条与首领本身不移动。
export function leaderNameFits(dx:number, barY:number){
    return dx < -126 || dx > 155 || barY > -188;
}

// 最高点抬起血条与霸体折角，镜头不动，松手时回到原高度。
export function crownLift(e:Enemy){
    const w=e.warning;
    if(!w||e.kind!=='king'||!e.boss||w.left>260)return 0;
    const t=Math.max(0,w.left/260);
    return 76*t*(1-t);
}

// 图集内的关节坐标始终使用 320 格。外轮廓从根部向外裁开，图层绕铰点转动。
// 多边形统一为逆时针，身体使用非零环绕裁剪，兼容小游戏无 Path2D 的画布。
type Part = {x:number;y:number;path:number[]};
function hinge(x:number,y:number,...path:number[]):Part {
    let area=0;
    for(let i=0,j=path.length-2;i<path.length;j=i,i+=2)
        area+=path[j]*path[i+1]-path[i]*path[j+1];
    if(area>0) for(let i=0,j=path.length-2;i<j;i+=2,j-=2){
        [path[i],path[j]]=[path[j],path[i]];
        [path[i+1],path[j+1]]=[path[j+1],path[i+1]];
    }
    return {x,y,path};
}
const cloak=[
    hinge(75,197,0,171,43,171,85,198,89,226,63,277,0,289),
    hinge(243,197,320,171,277,171,234,198,231,226,254,277,320,289)
];
const flying=[
    hinge(95,151,0,122,69,122,106,163,65,273,0,268),
    hinge(247,161,320,126,279,126,241,171,262,277,320,277)
];
const palm=[hinge(246,213,320,137,264,137,230,155,225,188,243,222,289,238,320,235)];
const wing=[
    hinge(106,133,0,8,107,8,111,72,85,111,90,142,78,151,46,170,0,173),
    hinge(217,118,320,2,199,2,223,67,247,118,240,154,320,167)
];
const bright=[
    hinge(98,123,0,2,99,2,112,62,107,87,79,55,50,89,87,119,107,117,99,144,55,165,0,175),
    hinge(227,118,320,3,221,3,232,68,257,113,252,146,320,173)
];
const open=[
    hinge(127,125,0,5,111,5,145,53,111,103,118,155,31,188,0,174),
    hinge(250,97,320,4,227,4,252,64,262,113,320,140)
];
const skirt=hinge(170,216,42,226,98,233,151,222,186,225,247,236,285,220,316,316,22,316);
const blade=[hinge(67,200,0,80,62,80,75,154,75,177,39,201,0,206)];
const tau=Math.PI*2;

function outline(g:Pen,part:Part,seam=0) {
    const v=part.path;
    g.save();
    if(seam)g.translate(seam,part===skirt?6:0);
    g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.closePath();g.restore();
}
function glow(g:Pen,x:number,y:number,r:number,c:string){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'#fffade');
    light.addColorStop(.35,c+'bc');
    light.addColorStop(1,c+'00');
    g.fillStyle=light;
    g.fillRect(x-r,y-r,2*r,2*r);
}
export function motion(e:Enemy,body:number,clock:number,reduced:boolean,lift:number){
    const w=e.warning;
    const charge=w?.total?Math.max(0,Math.min(1,1-w.left/w.total)):0;
    const hit=!w&&e.strike?Math.min(1,Math.max(0,1-e.strike.left/240)):0;
    let height=reduced?0:lift, squash=0, tilt=0;
    const pulse=Math.sin(clock*.005);
    if(!reduced){
        // 起跳为弹道，触地后第一次压缩最大，第二次衰减。触地线不动。
        if(body===0){
            if(w){
                const u=Math.max(0,1-w.left/260);
                height=crownLift(e);
                squash=u>0?-.043*Math.sin(Math.PI*u):.13*charge;
            }else if(e.strike){
                height=0;
                squash=.235*Math.cos(hit*3.4*Math.PI)*(1-hit)**2;
            }else squash=pulse*.026;
        }else if(body===1){
            height=0;
            squash=w?-.035*charge:.095*Math.sin(Math.PI*hit)*(1-hit);
            tilt=w?-.038*charge:0;
        }else if(body===2){
            height=6+2.2*Math.sin(clock*.006)+charge*3-4*Math.sin(hit*Math.PI);
            tilt=.035*pulse;
        }else if(w){
            height=0;
            squash=e.affix==='quake'?.06+.16*charge:e.affix==='rush'?.09*charge:0;
            tilt=e.affix==='sweep'?.13*charge:e.affix==='rush'?-.095*charge:0;
        }
    }
    return {height,squash,tilt,charge,hit};
}
export function poseLayers(g:Pen,e:Enemy,body:number,pose:number,clock:number,
    charge:number,hit:number,draw:()=>void){
    const enraged=e.warning?pose>=6||!!e.warning.powered:e.enraged;
    const beat=Math.sin(clock*(enraged?.017:.011));
    const king=body===0, queen=body===2;
    const wings=pose===8?bright:pose===5?open:wing;
    const parts=king?(pose===3?flying:cloak):queen?wings:pose===1?palm:
        body===4&&e.affix==='sweep'?blade:undefined;
    if(parts&&typeof g.clip==='function'){
        const piece=(part:Part,angle:number,sx:number,sy:number)=>{
            g.save();
            g.translate(part.x,part.y);
            g.rotate(angle);
            g.scale(sx,sy);
            g.translate(-part.x,-part.y);
            g.beginPath();
            outline(g,part);
            g.clip();
            draw();
            g.restore();
        };
        for(let i=0;i<parts.length;i++){
            const side=i?1:-1;
            if(queen)piece(parts[i],side*(.055*beat-.024),.97+.134*beat,1+.03*beat);
            else if(king)piece(parts[i],side*(-.028+.041*Math.sin(clock*.011-1)-.073*Math.sin(hit*tau)),1,1.025);
            else if(body===1)piece(parts[i],-.28*charge,1+.075*charge,1+.04*charge);
            else piece(parts[i],.56*charge,1,1);
        }
        if(queen&&pose!==5)piece(skirt,.048*Math.sin(clock*.008-1),1.035,1.04+.052*beat);
        g.save();
        g.beginPath();
        g.rect(-1,-1,322,322);
        for(const p of parts)outline(g,p,p.x<160?-8:8);
        if(queen&&pose!==5)outline(g,skirt,1);
        g.clip();
        draw();
        g.restore();
    }else draw();
    if(body>2||(!e.warning&&!e.strike&&!enraged))return;
    const power=Math.min(1,.28+.6*charge+(enraged?.22:0)+.08*beat);
    g.globalAlpha*=power;
    if(king){
        const x=pose===0?173:pose===3?159:151;
        glow(g,x,pose===0?117:pose===3?73:62,20+14*power,'#ff9c17');
        if(enraged)glow(g,156,240,48,'#ff711d');
    }else if(queen){
        const x=pose===2?92:pose===5?96:94, y=pose===2?54:pose===5?216:87;
        glow(g,x,y,39+22*power,'#ff50df');
        g.translate(x,y);
        g.rotate(.003*clock);
        for(let i=0;i<4;i++){
            g.rotate(Math.PI/2);
            g.beginPath();g.moveTo(16,0);g.lineTo(30+power*15,0);
            stroke(g,'#fff8ae',4);
        }
    }else{
        const x=pose===1?174:pose===4?170:160;
        for(let i=-1;i<=1;i++){
            const rise=(charge*1.4+.28*i+1)%1;
            glow(g,x+i*48,71+(i?16:0)-rise*38,26+power*14,'#16faff');
        }
        glow(g,pose===4?174:pose===7?183:175,pose===4?130:150,29,'#49f9ff');
    }
}