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
        if (b.pending && !state.enemies.some((e) => e.id === b.pending?.id))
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
// 交接先摘除后插入，同一实体只属于一个时钟。
function follow(from: Front, to: Front, group: Battle[], stay: Battle[] = []) {
    for (let i = from.enemies.length - 1; i >= 0; i--) {
        const e = from.enemies[i];
        const close = (b: Battle) =>
            visible(b.player, e, 94) ||
            (!!e.warning && visible(b.player, e.warning, 150));
        if (e.boss || !group.some(close) || stay.some(close)) continue;
        from.enemies.splice(i, 1);
        delete e.cuts;delete e.wounds;delete e.swing;
        to.enemies.push(e);
    }
}
function neighbors(b: Battle) {
    const keys = new Set<string>();
    for (const x of [-FRONT_SIZE, 0, FRONT_SIZE])
        for (const y of [-FRONT_SIZE, 0, FRONT_SIZE])
            keys.add(frontKey({ x: b.player.x + x, y: b.player.y + y }));
    return keys;
}
function prepare(b: Battle, states: Fronts, live: Battle[]) {
    const p = b.player;
    for (const [x, y] of [
        [220, 0],
        [-220, 0],
        [0, 220],
        [0, -220],
    ]) {
        const key = frontKey({ x: p.x + x, y: p.y + y });
        if (key !== b.front && key !== frontKey(p) && !states[key])
            states[key] = freshFront(b, key, [b], live);
    }
}
export function handoff(
    states: Fronts,
    groups: Map<string, Battle[]>,
    live: Battle[],
) {
    for (const [k, s] of Object.entries(states)) upgrade(k, s, live);
    for (const [key, g] of groups) {
        const next = (states[key] ??= freshFront(g[0], key, g, live));
        for (const b of g) {
            prepare(b, states, live);
            for (const k of neighbors(b))
                if (k !== key && !groups.has(k) && states[k])
                    follow(states[k], next, g);
            if (b.front !== key && states[b.front])
                follow(states[b.front], next, g, groups.get(b.front));
        }
    }
}
export function soloFront(b: Battle) {
    const key = frontKey(b.player);
    if (!b.front) b.front = key;
    upgrade(b.front, b, [b]);
    const nearby = neighbors(b);
    for (const k of nearby)
        if (b.resting[k]) upgrade(k, b.resting[k], []);
    if (
        b.front === key ||
        b.enemies.some(
            (e) =>
                e.boss &&
                (visible(b.player, e, 150) ||
                    (!!e.warning && visible(b.player, e.warning, 150))),
        )
    ) {
        prepare(b, b.resting, [b]);
        for (const k of nearby)
            if (b.resting[k]) follow(b.resting[k], b, [b]);
        return;
    }

    b.resting[b.front] = capture(b);
    const state = b.resting[key] ?? freshFront(b);
    follow(b, state, [b]);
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
                    ) > WAVES.party.radius &&
                    (Math.abs(a.player.x - b.player.x) > 540 ||
                        Math.abs(a.player.y - b.player.y) > 845)
                )
                    continue;
                remaining.delete(b);
                cluster.push(b);
            }
        const home =
            cluster.find((b) => frontKey(b.player) === b.front) ?? first;
        const key =
            home.front &&
            home.enemies.some(
                (e) =>
                    e.boss &&
                    cluster.some(
                        (b) =>
                            visible(b.player, e, 150) ||
                            (!!e.warning && visible(b.player, e.warning, 150)),
                    ),
            )
                ? home.front
                : frontKey(home.player);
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
        // 营地传送和复活直接切换快照。保存成功前不改动原战区的实体或时钟。
        const key = frontKey(b.player);
        if (key === b.front) return;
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
