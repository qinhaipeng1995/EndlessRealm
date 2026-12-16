import type { Battle } from './battle.ts';
import { CHUNK_SIZE, centerOf, type Position } from './world.ts';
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
export function capture(b: Front): Front {
    return { wave: b.wave, waves: b.waves, enemies: b.enemies };
}
export function attach(b: Battle, key: string, state: Front) {
    if (b.front && b.front !== key) {
        b.clearCast();
        b.effects = [];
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
): Front {
    const state = {
        wave: 1,
        waves: createWaves(),
        enemies: [],
        player: b.player,
        world: b.world,
    };
    const [x, y] = key.split(',').map(Number);
    state.waves.pressure = Math.min(
        FRONTS.maxPressure,
        FRONTS.outerPressure * Math.max(Math.abs(x), Math.abs(y)),
    );
    stepTeamWaves(
        state,
        0,
        group.map((member) => member.player),
    );
    return capture(state);
}
export function soloFront(b: Battle) {
    const key = frontKey(b.player);
    if (!b.front) b.front = key;
    if (b.front === key) return;
    b.resting[b.front] = capture(b);
    const state = b.resting[key] ?? freshFront(b);
    delete b.resting[key];
    attach(b, key, state);
}
// 边界两侧处于协作距离内的队友视为同组。先按距离合并，再按区域合并，避免同一时钟推进两次。
export function frontGroups(live: Battle[]) {
    const groups = new Map<string, Battle[]>();
    const remaining = new Set(live);
    for (const first of live) {
        if (!remaining.delete(first)) continue;
        const cluster = [first];
        for (const a of cluster)
            for (const b of remaining) {
                if (
                    Math.hypot(
                        a.player.x - b.player.x,
                        a.player.y - b.player.y,
                    ) > WAVES.party.radius
                )
                    continue;
                remaining.delete(b);
                cluster.push(b);
            }
        const home =
            cluster.find((b) => frontKey(b.player) === b.front) ?? first;
        const key = frontKey(home.player);
        const group = groups.get(key) ?? [];
        group.push(...cluster);
        groups.set(key, group);
    }
    return groups;
}
const teams = new WeakMap<Battle, Fronts>();
export function linkFronts(b: Battle, fronts: Fronts) {
    teams.set(b, fronts);
}
export function enemiesAt(b: Battle, p: Position) {
    const key = frontKey(p);
    if (key === (b.front || frontKey(b.player))) return b.enemies;
    return (teams.get(b) ?? b.resting)[key]?.enemies ?? [];
}
export function relocated(b: Battle, from: Position) {
    if (!b.front) b.front = frontKey(from);
    const team = teams.get(b);
    if (!team) {
        soloFront(b);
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
