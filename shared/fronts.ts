import type { Battle } from './battle.ts';
import { CHUNK_SIZE, centerOf, type Position } from './world.ts';
import { visible, createWaves, stepTeamWaves } from './waves.ts';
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
    key = frontKey(b.player),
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
        if(!groups.has(k)&&(s.waves.pools||s.waves.bottleDelay))sleepField(s);
    }
    for (const [key, g] of groups) {
        states[key] ??= freshFront(g[0], key, g, live);
    }
}
export function soloFront(b: Battle) {
    const key = frontKey(b.player);
    if (!b.front) b.front = key;
    upgrade(b.front, b, [b]);
    if (b.front === key) return;
    sleepField(b);
    b.resting[b.front] = capture(b);
    const state = b.resting[key] ?? freshFront(b);

    delete b.resting[key];
    attach(b, key, state);
}
// 战区独立推进，跨界不再携带追兵和已锁定的攻击。
export function frontGroups(live:Battle[]){
    const groups=new Map<string,Battle[]>();
    for(const b of live){const k=frontKey(b.player);const group=groups.get(k)??[];group.push(b);groups.set(k,group);}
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
    const key = frontKey(p);
    if (key === (b.front || frontKey(b.player))) return b.enemies;
    return (teams.get(b) ?? b.resting)[key]?.enemies ?? [];
}
export function relocated(b: Battle, from: Position) {
    b.chillMs=b.lavaMs=b.groundHit=0;b.stepFrom=undefined;b.inMud=false;b.exitAngle=undefined;delete b.world.danger;
    if (!b.front) b.front = frontKey(from);
    const team = teams.get(b);
    if (!team) {
        // 营地传送和复活直接切换快照。保存成功前不改动原战区的实体或时钟。
        const key = frontKey(b.player);
        if (key === b.front) return;
        sleepField(b);
        b.resting[b.front] = capture(b);
        const state = b.resting[key] ?? freshFront(b);
        delete b.resting[key];
        attach(b, key, state);
        return;
    }
    team[b.front] ??= capture(b);
    const key = frontKey(b.player);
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
