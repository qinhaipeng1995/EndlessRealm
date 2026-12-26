import { campAt } from './camps.ts';
import { CAMPS } from '../configs/camps.ts';
import { FOOT,nearCrossing,playerOpen } from './navigation.ts';
import { regionAt,type Position as Point,type WorldState } from './world.ts';
import {body} from './contact.ts';
import type { Enemy, Waves } from './waves.ts';
import { VENOM as V } from '../configs/ranged.ts';

export type Pool = Point & { id:number; left:number; from:Point; target?:number; seat?:number };
export type Victim = {
    shield?:number; hp?:number; toxin?:Toxin|null;
    combatSeat?:number; level?:number;
};
export type Toxin = {
    stacks:number; inside:number; outside:number; remainder:number;
    lock:number; anchor:Point; still:number;
    flash?:number; last?:number;
};
export const freshToxin=(p:Point):Toxin=>({
    stacks:0,inside:0,outside:0,remainder:0,lock:0,anchor:{x:p.x,y:p.y},still:0
});
const dist=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.y-q.y);
export function observe(v:Victim,p:Point,ms:number) {
    const a=v.toxin??=freshToxin(p);
    a.lock=Math.max(0,a.lock-ms);
    if(dist(a.anchor,p)>V.radius){
        a.still=0;
        a.anchor={x:p.x,y:p.y};
    }else a.still=Math.min(V.still,a.still+ms);
}
function camp(world:WorldState,p:Point,pad:number){
    const {cx,cy}=regionAt(world,p);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){
        const site=campAt(world,i,j);
        if(site && dist(site,p)<=CAMPS.radius+pad)return true;
    }
    return false;
}
// 按脚底和实际通路检查出口。两条分开的逃生方向避免毒池切断单一窄道。
export function canLob(world:WorldState|undefined, p:Point, enemies:Enemy[], down:Point[]=[]){
    const foot={x:p.x,y:p.y+FOOT};
    if(world && (nearCrossing(world.seed,foot.x,foot.y,V.radius+16) ||
        camp(world,p,V.radius)||camp(world,foot,V.radius)))return false;
    if(down.some(q=>dist(q,p)<V.radius+68))return false;
    for(const e of enemies){
        const w=e.warning;
        if(w && [w,...w.extras??[]].some(q=>dist(q,p)<=w.radius+V.radius+12))return false;
    }
    let first=-1;
    for(let i=0;i<12;i++){
        const angle=i*Math.PI/6;
        const dx=Math.cos(angle),dy=Math.sin(angle);
        let free=true;
        for(let d=7;d<=63;d+=7){
            const q={x:p.x+d*dx,y:p.y+d*dy};
            if(world&&!playerOpen(world,q) ||
              enemies.some(e=>e.hp>0&&!e.arrival&&dist(e,q)<body(e)+12-.001)){
                free=false;break;
            }
        }
        if(free){
            if(first<0)first=i;
            else if(i-first>=3 && i-first<=9)return true;
        }
    }
    return false;
}

export function lockBottle(e:Enemy, s:Waves, enemies:Enemy[], world:WorldState|undefined,
    players:Point[], team:readonly Victim[], visible:(p:Point,q:Point,r:number)=>boolean, down:Point[]){
    if(s.phase!=='fight'||s.bottleDelay)return;
    const limit=s.wave>=31&&players.length>1?2:1;
    if((s.pools?.length??0)+enemies.filter(o=>o.hp>0&&o.bottle).length>=limit)return;
    let best=Infinity,index=-1;
    for(const [i,p] of players.entries()){
        const v=team[i],d=dist(p,e);
        if((e.pursuit && e.pursuit.seat!==(v?.combatSeat??i)) || !v||!v.toxin||v.toxin.lock||(v.shield??0)>0||v.hp===0||
           d<95||d>215||!visible(p,e,-14))continue;
        const score=d-(v.toxin.still>=V.still?300:0);
        if(score>=best||s.pools?.some(q=>Math.hypot(p.x-q.x,p.y+FOOT-q.y)<V.radius*2)||
            !canLob(world,p,enemies,down))continue;
        index=i;best=score;
    }
    if(index<0)return;
    const p=players[index];
    team[index].toxin!.lock=V.interval;
    e.cooldown=V.interval;
    s.bottleDelay=3000;
    e.bottle={target:team[index].combatSeat??index,...(e.pursuit?{seat:e.pursuit.seat}:{}),id:s.bottleId=(s.bottleId??0)+1,x:p.x,y:p.y+FOOT,left:V.wind,from:{x:e.x,y:e.y}};
    return true;
}

export function agePools(s:Waves,ms:number){
    if(s.bottleDelay)s.bottleDelay=Math.max(0,s.bottleDelay-ms);
    if(s.pools?.length){
        // 保留结束时刻供本步所有队员结算最后一次暴露。
        s.pools=s.pools.filter(q=>q.left>0);
        for(const q of s.pools)q.left-=ms;
    }
}
export function dose(a:Toxin, p:Point, pools:Pool[]|undefined,ms:number,hp:number,def:number,seat=0){
    if(a.flash)a.flash=Math.max(0,a.flash-ms);
    let exposure=0;
    for(const q of pools??[]){
        if((q.seat!==undefined&&q.seat!==seat)||Math.hypot(q.x-p.x,q.y-p.y-FOOT)>V.radius)continue;
        exposure=Math.max(exposure,Math.min(q.left+ms,V.duration)-Math.max(0,q.left));
    }
    if(!exposure){
        if(a.inside||a.stacks){
            a.outside+=ms;
            if(a.outside>=1000-1e-7){
                a.inside=0;
                a.outside=Math.max(0,a.outside-1000);
                if(a.stacks)a.stacks--;
                if(!a.stacks)a.remainder=a.outside=0;
            }
        }
        return 0;
    }
    a.outside=0;
    a.inside+=exposure;
    if(a.inside<1000-1e-7)return 0;
    a.inside=Math.max(0,a.inside-1000);
    a.stacks=Math.min(5,a.stacks+1);
    return Math.max(1,Math.round(hp*V.rates[a.stacks-1]*Math.max(.65,200/(200+def))));
}

export function validToxin(a:Toxin|null|undefined){
    return a==null || !!a.anchor && [a.anchor.x,a.anchor.y,a.still,a.lock,a.inside,a.outside,a.remainder].every(Number.isFinite)
        && Number.isInteger(a.stacks)&&a.stacks>=0&&a.stacks<=5&&a.lock>=0&&a.lock<=V.interval
        && a.inside>=0&&a.inside<1000&&a.outside>=0&&a.outside<1000&&a.remainder>=0&&a.remainder<10;
}
export function validPool(q:Pool){
    return !!q?.from && [q.x,q.y,q.from.x,q.from.y,q.left].every(Number.isFinite)
        && q.left>=-50&&q.left<=V.duration+V.flight&&Number.isSafeInteger(q.id);
}
