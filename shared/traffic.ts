import type {Enemy} from './waves.ts';
import type {WorldState,Position as Point} from './world.ts';
import {body} from './contact.ts';
import {bridgeTarget,bridgeY,bridgeBand,bridgeSlope,riverX,riverIndex,deck,FOOT,isWalkable} from './navigation.ts';

type RecordStep={target:Point;range:number;idle:number;side?:Point;hold:number};
const memory=new WeakMap<Enemy,RecordStep>();
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const tile=(p:Point)=>Math.floor(p.x/64)+65536*Math.floor(p.y/64);
const offset=(p:Point,d:number,a:number)=>({x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)});
function clear(w:WorldState,e:Point,q:Point){
    const count=Math.ceil(distance(e,q)/10);
    for(let i=1;i<=count;i++)if(!isWalkable(w,{x:e.x+(q.x-e.x)*i/count,y:e.y+(q.y-e.y)*i/count}))return false;
    return true;
}

// 只在战术采样点分配临时位置。不写入存档，不移动实体，不改出招顺序。
export function traffic(w:WorldState, enemies:Enemy[], players:Point[], stationary:boolean[]){
    const grid=new Map<number,Enemy[]>(), plans=new Map<Enemy,Point>();
    const packs=players.map(()=>[] as Enemy[]);
    for(const e of enemies){
        if(e.hp<=0||e.arrival)continue;
        const k=tile(e);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k)!.push(e);
        if(e.boss||e.cast||e.bottle||e.stun||e.freezeMs||e.warning||e.swing||e.strike){
            memory.delete(e);continue;
        }
        let best=480,index=-1;
        for(const [i,p] of players.entries()){
            const d=distance(e,p);
            if(d<best){best=d;index=i}
        }
        if(index>=0)packs[index].push(e);
    }
    function neighbor(e:Enemy){
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)
            if(grid.get(tile(e)+j*65536+i)?.some(o=>o!==e&&distance(e,o)<=60))return true;
        return false;
    }
    for(const [i,p] of players.entries()){
        const list=packs[i];
        if(!list.length)continue;
        const river=riverIndex(p.x), k=bridgeBand(river,p.y+FOOT),by=bridgeY(river,k);
        const bx=riverX(w.seed,river,by),slope=bridgeSlope(river,k);
        const on=deck(w.seed,p.x,p.y+FOOT);
        const occupied:{pt:Point;r:number}[]=[];
        const crowd=stationary[i]&&list.length>=5&&!on;
        if(crowd)list.sort((a,b)=>distance(a,p)-distance(b,p)||a.id-b.id);
        for(const e of list){
            const d=distance(e,p),r=body(e);
            if(d<=r+18){
                occupied.push({pt:e,r});memory.delete(e);continue;
            }
            const via=e.via;
            if(via && !on && bridgeTarget(w,e,p)===p && clear(w,e,p))delete e.via;
            const dest=e.via??p;
            const range=distance(e,dest)+(e.via?distance(e.via,p):0);
            let m=memory.get(e);
            if(!m||m.target!==p){
                m={target:p,range,idle:0,hold:0};memory.set(e,m);
            }else{
                m.idle=m.range-range<8?m.idle+300:0;
                m.range=range;
                m.hold=Math.max(0,m.hold-300);
            }
            const shore=Math.sign(e.x-riverX(w.seed,river,e.y));
            if(e.ranged||e.kind==='spark'){
                if(on&&shore&&!deck(w.seed,e.x,e.y)){
                    // 守桥时射手在本岸偏侧找射位，不去挤桥头。
                    const q={x:bx+shore*133,y:by+((e.id&1)?60:-60)};
                    if(isWalkable(w,q)&&clear(w,e,q)&&distance(q,p)<=215){
                        delete e.via;
                        plans.set(e,q);
                    }
                }
                continue;
            }
            if(on && shore && !deck(w.seed,e.x,e.y) && d>75){
                const x=shore*70;
                if(!e.via && (list.length>=5||!clear(w,e,p))){
                    const q={x:bx+x,y:by+x*slope};
                    if(distance(q,e)>30 && isWalkable(w,q))e.via=q;
                }
            }
            if(e.elite||e.kind==='shell'||e.kind==='guard')continue;
            if(m.hold&&m.side&&distance(e,m.side)>8){
                plans.set(e,m.side);continue;
            }
            if(m.idle>=900 && neighbor(e)){
                const angle=Math.atan2(dest.y-e.y,dest.x-e.x);
                for(const side of [1,-1]){
                    const q=offset(e,38,angle+side*(e.id%2?1:-1)*1.14);
                    if(!clear(w,e,q)||occupied.some(o=>distance(o.pt,q)<r+o.r))continue;
                    m.side=q;m.hold=600;m.idle=0;
                    plans.set(e,q);break;
                }
            }
            if(plans.has(e))continue;
            if(e.via){
                // 同向重叠时才分道，窄角和不可行走的侧道保留中线。
                if(neighbor(e)&&Math.abs(e.x-bx)<110 && Math.abs(e.y-by-slope*(e.x-bx))<70){
                    const q={x:e.via.x,y:e.via.y+Math.sign(e.via.x-e.x)*22};
                    if(distance(e,q)>29 && clear(w,e,q))plans.set(e,q);
                }
                continue;
            }
            if(!crowd||d>155||d<42||bridgeTarget(w,e,p)!==p)continue;
            const base=Math.round(Math.atan2(e.y-p.y,e.x-p.x)*4/Math.PI);
            // 两圈各八个方向，至少留一个缺口。后排等候，不抢前排的近身位。
            for(const ring of [r+14,72]){
                if(occupied.length>=14)break; // 其余单位沿原路线排队
                for(const delta of [0,1,-1,2,-2]){
                    const q=offset(p,ring,(base+delta)*Math.PI/4);
                    if(occupied.some(o=>distance(o.pt,q)<o.r+r)||!clear(w,e,q))continue;
                    if(ring>50&&distance(e,p)<60)continue;
                    plans.set(e,q);occupied.push({pt:q,r});break;
                }
                if(plans.has(e))break;
            }
        }
    }
    return plans;
}
