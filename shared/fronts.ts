import type { Battle } from './battle.ts';
import { CHUNK_SIZE, centerOf, type Position } from './world.ts';
import { MAP_PROGRESS as C } from '../configs/mapProgress.ts';
import { RANGED } from '../configs/ranged.ts';
import { foot, safety } from './boundaries.ts';
import { createWaves, stepTeamWaves } from './waves.ts';
import { FRONTS } from '../configs/fronts.ts';
import { WAVES } from '../configs/waves.ts';

export type Front = Pick<Battle, 'wave' | 'waves' | 'enemies'>;
export type Fronts = Record<string, Front>;
export const FRONT_SIZE = FRONTS.chunks * CHUNK_SIZE;
const origin = centerOf(0, 0);
export function frontKey(p: Position) {
    return (
        Math.floor((p.x - origin.x + FRONT_SIZE / 2) / FRONT_SIZE) +
        ',' +
        Math.floor((p.y - origin.y + FRONT_SIZE / 2) / FRONT_SIZE)
    );
}
export const playerFront=(p:Position)=>frontKey(foot(p));
export function capture(b: Front): Front {
    return { wave: b.wave, waves: b.waves, enemies: b.enemies };
}
export function attach(b: Battle, key: string, state: Front) {
    if (b.front && b.front !== key) {
        b.clearCast();
        b.checkpoint++;
    }
    b.front = key;
    b.wave = state.wave;
    b.waves = state.waves;
    b.enemies = state.enemies;
}
export function freshFront(
    b: Battle,
    key = playerFront(b.player),
    group: Battle[] = [b],
    watchers = group,
): Front {
    const state = {
        wave: 1,
        waves: createWaves(),
        enemies: [],
        player: b.player,
        world: b.world,
    };
    const [x, y] = key.split(',').map(Number);
    const u = x < 0 ? -2 * x - 1 : 2 * x,
        v = y < 0 ? -2 * y - 1 : 2 * y;
    state.waves.zone = (((u + v) * (u + v + 1)) / 2 + v) * 1000000;
    state.waves.pressure = Math.min(
        FRONTS.maxPressure,
        FRONTS.outerPressure * Math.max(Math.abs(x), Math.abs(y)),
    );
    stepTeamWaves(
        state,
        0,
        group.map((member) => member.player),
        undefined,
        watchers.map((m) => m.player),
    );
    return capture(state);
}
// 旧档中各区编号均从 1 开始。首次交接前同步修正旧编号和待发攻击。
function upgrade(key: string, state: Front, members: Battle[]) {
    if (state.waves.zone !== undefined) return;
    const [x, y] = key.split(',').map(Number);
    const u = x < 0 ? -2 * x - 1 : 2 * x,
        v = y < 0 ? -2 * y - 1 : 2 * y;
    const zone = (((u + v) * (u + v + 1)) / 2 + v) * 1000000;
    state.waves.zone = zone;
    if (!zone) return;
    for (const b of members)
        if (b.front === key && b.pending) b.pending.id += zone;
    for (const e of state.enemies) e.id += zone;
}
// 休眠区的时钟不再前进，清除旧落点，个人毒层由玩家自己的时钟继续衰减。
function sleepField(s:Front){
    delete s.waves.pools;
    delete s.waves.bottleDelay;
    for(const e of s.enemies)delete e.bottle;
}
export function handoff(
    states: Fronts,
    groups: Map<string, Battle[]>,
    live: Battle[],
) {
    for (const [k,s] of Object.entries(states)){
        upgrade(k,s,live);

    }
    for (const [key, g] of groups) {
        states[key] ??= freshFront(g[0], key, g, live);
    }
    for(const [key,g] of groups) for(const b of g){
        const old=states[b.front];
        if(old && key!==b.front) follow(b,key,old,states[key]);
    }
    for (const [k,s] of Object.entries(states)) {
        const g=groups.get(k);
        if(g)releaseFollowers(s,k,g);
        else {
            if(s.waves.pools||s.waves.bottleDelay)sleepField(s);
            // 远区保持休眠，只处理本帧刚离开的席位。
            for(const b of live)if(b.front===k)releaseFollowers(s,k,[],b.combatSeat);
        }
    }
}

function adjacent(a:string,b:string) {
    const [x,y]=a.split(',').map(Number), [i,j]=b.split(',').map(Number);
    return Math.max(Math.abs(x-i),Math.abs(y-j))<=1;
}

// 回到出生区后恢复普通索敌。失去主人且仍在外区的追兵按脱离处理，不发击杀或掉落。
function releaseFollowers(s:Front,key:string,group:Battle[],departed?:number) {
    for(let i=s.enemies.length-1;i>=0;i--){
        const e=s.enemies[i], p=e.pursuit;
        if(!p) continue;
        if(key===p.origin && frontKey(e)===key) delete e.pursuit;
        else if(departed!==undefined ? p.seat===departed : !group.some(b=>b.combatSeat===p.seat && b.hp && !safety(b)))
            s.enemies.splice(i,1);
    }
}
// 只交接已锁定过线者的实体。先移出，再挂入，源区和目标区都尚未推进本帧。
function follow(b:Battle,key:string,old:Front,next:Front) {
    if(!b.hp || safety(b) || !adjacent(b.front,key))return;
    const seat=b.combatSeat;
    const distance=(q:Position)=>Math.hypot(q.x-b.player.x,q.y-b.player.y);
    let budget=C.followers-next.enemies.filter(e=>e.pursuit?.seat===seat).length;
    const targets=old.enemies.filter(e=>!e.boss && e.hp>0 && !e.arrival &&
        (e.pursuit?.seat??e.chaseSeat)===seat && distance(e)<=C.followRadius &&
        (!e.pursuit || adjacent(e.pursuit.origin,key)));
    targets.sort((a,c)=>distance(a)-distance(c)||a.id-c.id);
    const src=old.waves, dst=next.waves;
    let used=(dst.pools?.length??0)+next.enemies.filter(e=>e.bottle).length;
    for(const e of targets) {
        if(budget<=0 || next.enemies.length>=WAVES.activeLimit)break;
        if(e.bottle && used>=2 || next.enemies.some(v=>v.id===e.id)) continue;
        const origin=e.pursuit?.origin??b.front;
        old.enemies.splice(old.enemies.indexOf(e),1);
        e.pursuit={origin,seat};
        if(e.bottle) {
            used++;
            e.bottle.seat=seat;
            dst.bottleId=Math.max(dst.bottleId??0,e.bottle.id);
        }
        next.enemies.push(e);
        budget--;
    }
    // 贴边的飞弹、已投出的毒瓶在新战区继续倒计时，不重置前摇。
    for(const q of [...(src.pools??[])]) {
        if(used>=2 || distance(q)>C.followRadius || (q.seat??q.target??seat)!==seat)continue;
        src.pools!.splice(src.pools!.indexOf(q),1);
        q.seat=seat;
        dst.bottleId=Math.max(dst.bottleId??0,q.id);
        (dst.pools??=[]).push(q);
        used++;
    }
    for(const q of [...(src.shots??[])]) {
        if((dst.shots?.length??0)>=RANGED.cap || distance(q)>C.followRadius ||
            !q.source || q.source.boss || q.source.chaseSeat!==seat)continue;
        const origin=q.source.pursuit?.origin??b.front;
        if(!adjacent(origin,key))continue;
        src.shots!.splice(src.shots!.indexOf(q),1);
        q.source.pursuit={origin,seat};
        (dst.shots??=[]).push(q);
    }
    if(src.bottleDelay)dst.bottleDelay=Math.max(dst.bottleDelay??0,src.bottleDelay);
}
export function soloFront(b: Battle) {
    const key = playerFront(b.player);
    if (!b.front) b.front = key;
    upgrade(b.front, b, [b]);
    if (b.front === key) {
        releaseFollowers(b,key,[b]);
        return;
    }
    const state = b.resting[key] ?? freshFront(b);
    upgrade(key,state,[]);
    follow(b,key,b,state);
    releaseFollowers(b,b.front,[]);
    releaseFollowers(state,key,[b]);
    sleepField(b);
    b.resting[b.front] = capture(b);

    delete b.resting[key];
    attach(b, key, state);
}
// 按脚底分组，交接后每个战区仅推进一次。
export function frontGroups(live:Battle[]){
    const groups=new Map<string,Battle[]>();
    for(const b of live){const k=playerFront(b.player);const group=groups.get(k)??[];group.push(b);groups.set(k,group);}
    return groups;
}
const teams = new WeakMap<Battle, Fronts>();
export function linkedFront(b: Battle) {
    return teams.has(b);
}
export function linkFronts(b: Battle, fronts: Fronts) {
    teams.set(b, fronts);
}
export function enemiesAt(b: Battle, p: Position) {
    const key = playerFront(p);
    if (key === (b.front || playerFront(b.player))) return b.enemies;
    return (teams.get(b) ?? b.resting)[key]?.enemies ?? [];
}
export function relocated(b: Battle, from: Position) {
    b.chillMs=b.lavaMs=b.groundHit=0;b.stepFrom=undefined;b.inMud=false;b.exitAngle=undefined;delete b.world.danger;
    if (!b.front) b.front = playerFront(from);
    const team = teams.get(b);
    releaseFollowers(b,b.front,[],b.combatSeat);
    if (!team) {
        // 营地传送和复活直接切换快照。保存成功前不改动原战区的实体或时钟。
        const key = playerFront(b.player);
        if (key === b.front) return;
        sleepField(b);
        b.resting[b.front] = capture(b);
        const state = b.resting[key] ?? freshFront(b);
        delete b.resting[key];
        attach(b, key, state);
        return;
    }
    team[b.front] ??= capture(b);
    const key = playerFront(b.player);
    if (key !== b.front) attach(b, key, (team[key] ??= freshFront(b)));
}
export type FrontReport = Record<
    string,
    { wave: number; phase: Front['waves']['phase']; health?: number }
>;
export function reportFronts(states: Fronts): FrontReport {
    const output: FrontReport = {};
    for (const [key, state] of Object.entries(states)) {
        const boss = state.enemies.find((e) => e.boss && e.hp > 0);
        output[key] = {
            wave: state.wave,
            phase: state.waves.phase,
            health: boss ? Math.ceil((boss.hp * 100) / boss.max) : undefined,
        };
    }
    return output;
}
