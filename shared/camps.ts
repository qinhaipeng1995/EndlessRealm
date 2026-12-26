import {baseAt,foot,spiritHere} from './boundaries.ts';
import { enemiesAt, relocated } from './fronts.ts';
import { CAMPS as C } from '../configs/camps.ts';
import {
    centerOf,
    terrainHash,
    regionAt,
    type Position,
    type WorldState,
} from './world.ts';
import { mapTier } from '../configs/mapProgress.ts';
import { landmarkAt } from './landmarks.ts';
import { playerOpen, surface, safePlayer, safePoint, FOOT } from './navigation.ts';
import type { Battle } from './battle.ts';
export type Camp = Position & {
    name: string;
    cx: number;
    cy: number;
    key: string;
};
const key = (x: number, y: number) => x + ',' + y;
const near = (a: Position, b: Position, r: number) =>
    Math.hypot(a.x - b.x, a.y - b.y) <= r;
function nativeCamp(world: WorldState, cx: number, cy: number): Camp | null {
    if (!Number.isSafeInteger(cx) || !Number.isSafeInteger(cy)) return null;
    const d = Math.max(Math.abs(cx), Math.abs(cy));
    if (d === 1 || (d === 2 && cx * cy !== 0)) return null;
    if (d > 2) {
        const i = Math.floor(cx / 4),
            j = Math.floor(cy / 4),
            h = terrainHash(world.seed ^ 0x46ed, i, j);
        if (cx !== 4 * i + (h % 4) || cy !== 4 * j + ((h >>> 8) % 4))
            return null;
    }
    const center = centerOf(cx, cy);
    const { name } = regionAt(world, center);
    const spot = safePoint(
        world,
        d === 0 ? { x: 94, y: 241 } : { x: center.x, y: center.y - 87 },
    );
    return { ...spot, cx, cy, key: key(cx, cy), name: d===0?'晨曦营地':name + '营地' };
}
// 只在目标地域确实没有原生营地时补入口。按种子缓存，图鉴、寻路和安全圈共享同一坐标。
const gateways = new Map<number, Map<number, Camp>>();
function gate(w: WorldState, tier: number): Camp {
    let table=gateways.get(w.seed);
    if (!table) {
        if(gateways.size>=64) gateways.clear();
        gateways.set(w.seed,table=new Map());
    }
    const cached=table.get(tier);
    if(cached) return cached;
    const r=tier*2;
    let first:Camp|undefined,score=Infinity;
    for(let x=-r-1;x<=r+1;x++) for(let y=-r-1;y<=r+1;y++) {
        const d=Math.max(Math.abs(x),Math.abs(y));
        if(d<r-1 || d>12)continue;
        const c=nativeCamp(w,x,y);
        if(!c || regionAt(w,c).index!==tier)continue;
        const dist=d*1000 + terrainHash(w.seed,x,y)%991;
        if(dist<score) { first=c;score=dist; }
    }
    if(!first) {
        const center=centerOf(r,0);
        // 地标可能尚未拾取，不能因领取状态或重连而换址。
        const marker=landmarkAt({seed:w.seed,explored:{}},r,0);
        const y=center.y+(marker && marker.y<center.y?87:-87);
        const pos=safePoint(w,{x:center.x,y});
        first={...pos,cx:r,cy:0,key:key(r,0),name:regionAt(w,center).name+'营地'};
    }
    table.set(tier,first);
    return first;
}
export function campAt(world:WorldState,cx:number,cy:number):Camp|null {
    const c=nativeCamp(world,cx,cy);
    if(c || cy!==0 || cx<4 || cx>12 || cx%2!==0 || !Number.isSafeInteger(cx))return c;
    const alt=gate(world,cx/2);
    return alt.cx===cx && alt.cy===cy ? alt : null;
}
export function discoveredCamps(world: WorldState): Camp[] {
    return Object.keys(world.explored).flatMap((id) => {
        const [x, y] = id.split(',').map(Number);
        const c = campAt(world, x, y);
        return c ? [c] : [];
    });
}
export function campVisible(_b:Battle){return true;}
export function nearbyCamp(b: Battle){return b.hp?baseAt(b.world,foot(b.player)):null;}
export function byKey(w: WorldState, id: string) {
    if (!w.explored[id]) return null;
    const [x, y] = id.split(',').map(Number);
    const c = campAt(w, x, y);
    return c?.key === id ? c : null;
}
export function boundCamp(b:Battle){
    return b.world.boundCamp ? byKey(b.world,b.world.boundCamp) : null;
}
export function reviveCamp(b:Battle,home=false,bound=false){
    const w=b.world, tier=mapTier(b.level);
    if(home) return campAt(w,0,0)!;
    const pinned=boundCamp(b);
    if(pinned && (bound || regionAt(w,pinned).index===tier))return pinned;
    if(!tier)return campAt(w,0,0)!;
    let best:Camp|undefined, score=Infinity;
    for(const id in w.explored){
        const [x,y]=id.split(',').map(Number);
        if(regionAt(w,centerOf(x,y)).index!==tier)continue;
        const c=byKey(w,id);
        if(!c)continue;
        const d=Math.hypot(c.x-b.player.x,c.y-b.player.y);
        if(d<score){best=c;score=d;}
    }
    return best??gate(w,tier);
}
export function campLanding(b:Battle,c:Camp){
    const w=b.world, mark=landmarkAt(w,c.cx,c.cy);
    for(const r of [0,44,80]) for(let j=0;j<(r?12:1);j++){
        const a=j*Math.PI/6, p={x:c.x+Math.cos(a)*r,y:c.y-FOOT+Math.sin(a)*r};
        if(playerOpen(w,p) && surface(w,p.x,p.y+FOOT)===0 &&
            (!mark||!near(mark,p,34)) && !b.lost.chests.some(t=>near(t,p,55)) &&
            baseAt(w,foot(p))?.key===c.key) return p;
    }
    return safePlayer(w,{x:c.x,y:c.y-FOOT});
}
export function reviveSpot(b:Battle,home=false,bound=false){
    return campLanding(b,reviveCamp(b,home,bound));
}
import {landing} from './contact.ts';
export function travel(b: Battle, id: string) {
    const from = nearbyCamp(b),
        dest = byKey(b.world, id);
    if (
        (!from && !spiritHere(b)&&!(b.world.spirit?.fallback&&!b.world.spirit.away&&b.world.spirit.until>b.timer)) ||
        !dest ||
        (from && b.waves.phase==='boss') ||
        dest.key === from?.key ||
        (!from && !b.world.spirit)
    )
        return false;
    const previous = b.player;
    b.player = { x: dest.x, y: dest.y - 28 };
    b.player = safePlayer(b.world, b.player);
    b.player = landing(b.world, b.player, enemiesAt(b, b.player), previous);
    if (b.player === previous) return false;
    // 传送已离开复活营地，剩余保护按原规则在新地点消耗。
    b.shieldCamp = undefined;
    relocated(b, previous);
    b.toxin=null;
    b.clearCast();
    if (b.timer >= (b.world.nextProtection ?? 0)) {
        b.shield = Math.max(b.shield, C.shield);
        b.world.nextProtection = b.timer + 30000;
    }
    delete b.world.spirit;
    delete b.world.waypoint;
    b.effects = [];
    b.checkpoint++;
    return true;
}
export function itinerary(world: WorldState, camp: Camp) {
    const h = terrainHash(world.seed ^ 0x456ccd, camp.cx, camp.cy);
    const turn = h & 1 ? 1 : -1;
    const [dx, dy] =
        camp.cx === 0 && camp.cy === 0
            ? [turn, 0]
            : Math.abs(camp.cx) > Math.abs(camp.cy)
              ? [Math.sign(camp.cx), 0]
              : [0, Math.sign(camp.cy)];
    const signal = (i: number) => {
        const center = centerOf(camp.cx + dx * i, camp.cy + dy * i);
        return safePoint(world, { x: center.x, y: center.y + 115 });
    };
    const depth = Math.min(C.cap, regionAt(world, camp).danger);
    return {
        points: [signal(1), signal(2)],
        goal: C.baseKills + depth * 2,
        gold: C.baseGold + 40 * depth,
        stones: C.baseStones + depth,
        card: (['attack', 'defense', 'hp'] as const)[(h >>> 4) % 3],
    };
}
export function patrolInfo(world: WorldState) {
    const q = world.patrol;
    if (!q) return;
    const camp = byKey(world, q.home);
    if (
        !camp ||
        world.completed?.[camp.key] ||
        ![0, 1, 2].includes(q.stage) ||
        !Number.isSafeInteger(q.kills) ||
        q.kills < 0
    )
        throw Error('委托存档异常');
    const route = itinerary(world, camp);
    const done = q.stage === 2 && q.kills >= route.goal;
    return {
        ...route,
        ...q,
        camp,
        done,
        target: done
            ? { x: camp.x, y: camp.y }
            : route.points[Math.min(1, q.stage)],
    };
}
export function acceptPatrol(b: Battle) {
    const c = nearbyCamp(b);
    if (!c || b.world.patrol || b.world.completed?.[c.key]) return false;
    b.world.patrol = { home: c.key, stage: 0, kills: 0 };
    b.world.waypoint = itinerary(b.world, c).points[0];
    b.checkpoint++;
    return true;
}
export function advancePatrol(b: Battle, kills: number) {
    const w = b.world,
        q = w.patrol;
    if (!q || !b.hp) return;
    const info = patrolInfo(w)!;
    if (info.done) return;
    const previous = q.stage;
    if (q.stage < 2 && near(b.player, info.target, C.signalRadius)) q.stage++;
    if (q.stage === 2 && previous === 2 && near(b.player, info.points[1], 185))
        q.kills = Math.min(info.goal, q.kills + kills);
    if (previous === q.stage && q.kills < info.goal) {
        if (q.stage === 2 && !w.waypoint && !near(b.player, info.target, 185))
            w.waypoint = info.target;
        return;
    }
    const next = patrolInfo(w)!;
    w.waypoint = next.target;
    b.checkpoint++;
    return next.done
        ? '巡查完成 · 返回营地'
        : q.stage === 1
          ? '烽火已点亮 · 前往下一处'
          : '守住烽火 · 击败附近怪物';
}
export function turnIn(b: Battle) {
    const info = patrolInfo(b.world);
    if (!info?.done || nearbyCamp(b)?.key !== info.home) return false;
    const inv = b.inventory;
    b.journal.gold+=info.gold;
    b.journal.stones+=info.stones;
    inv.gold += info.gold;
    inv.stones += info.stones;
    inv.cards[info.card]++;
    inv.revision++;
    (b.world.completed ??= {})[info.home] = true;
    delete b.world.patrol;
    delete b.world.waypoint;
    b.checkpoint++;
    return true;
}
