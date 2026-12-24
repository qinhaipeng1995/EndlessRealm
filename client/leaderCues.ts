import type {Enemy} from '../shared/waves.ts';
import {ELITES} from '../configs/elites.ts';
import type {Battle} from '../shared/battle.ts';
import {eliteWarning} from './eliteStrike.ts';
import {warningRim} from './boss.ts';

type Pen=CanvasRenderingContext2D;
type Point={x:number;y:number};

// 完整判定线已铺在地表。遮罩仅作用于前景复描，不切入玩家判定点。
function face(g:Pen,x:number,y:number,w:number,h:number){
    g.beginPath();
    g.rect(x-950,y-950,1900,1900);
    g.moveTo(x+w,y);
    g.ellipse(x,y,w,h,0,0,-2*Math.PI,true);
    g.clip();
}
export function leaderEdge(g:Pen,e:Enemy,p:Point,dense=false){
    if(!e.warning||e.hp<=0)return;
    g.save();
    if(typeof g.clip==='function'&&typeof g.ellipse==='function'){
        face(g,p.x,p.y-29,15,14);
        if(e.boss)face(g,e.x,e.y-(e.kind==='queen'?24:10),23,14);
        else if(e.affix==='sweep')face(g,e.x,e.y-9,16,12);
    }
    if(!eliteWarning(g,e.warning,true,dense))warningRim(g,e,p,dense);
    g.restore();
}

// 仅当摇杆覆盖危险环带时减淡。沿用逻辑画布和锁定坐标，拖动也适用。
export function stickOverlap(b:Battle,x:number,y:number,r:number){
    for(const e of b.enemies){
        const w=e.warning;
        if(e.hp<=0||w?.type!=='ring') continue;
        const d=Math.hypot(x-w.x,y-w.y);
        if(d<=w.radius+r&&d+r>=ELITES.moves.ring.inner)return true;
    }
    return false;
}
