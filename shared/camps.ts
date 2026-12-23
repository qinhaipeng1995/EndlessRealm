import { enemiesAt, relocated } from './fronts.ts';
import { CAMPS as C } from '../configs/camps.ts';
import {
    centerOf,
    terrainHash,
    regionAt,
    type Position,
    type WorldState,
} from './world.ts';
import { safePlayer, safePoint } from './navigation.ts';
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
export function campAt(world: WorldState, cx: number, cy: number): Camp | null {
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
    return { ...spot, cx, cy, key: key(cx, cy), name: name + '营地' };
}
export function discoveredCamps(world: WorldState): Camp[] {
    return Object.keys(world.explored).flatMap((id) => {
        const [x, y] = id.split(',').map(Number);
        const c = campAt(world, x, y);
        return c ? [c] : [];
    });
}
export function campVisible(b: Battle) {
    return (
        b.level >= C.unlock ||
        !!b.world.explored['1,0'] ||
        !!b.world.explored['-1,0'] ||
        !!b.world.explored['0,1'] ||
        !!b.world.explored['0,-1'] ||
        regionAt(b.world, b.player).danger > 1
    );
}
export function nearbyCamp(b: Battle) {
    if (!b.hp || !b.started || !campVisible(b)) return null;
    const { cx, cy } = regionAt(b.world, b.player);
    const camp = campAt(b.world, cx, cy);
    return camp && near(b.player, camp, C.radius) ? camp : null;
}
function byKey(w: WorldState, id: string) {
    if (!w.explored[id]) return null;
    const [x, y] = id.split(',').map(Number);
    const c = campAt(w, x, y);
    return c?.key === id ? c : null;
}
export function reviveSpot(b: Battle, random = Math.random) {
    const candidates = discoveredCamps(b.world).filter(
        (c) => regionAt(b.world, c).danger <= 1 + Math.floor(b.level / 4),
    );
    const options = [
        centerOf(0, 0),
        { x: 300, y: 490 },
        ...candidates.map(({ x, y }) => ({ x, y })),
    ]
        .map((p) => safePlayer(b.world, p))
        .filter(
            (p) =>
                enemiesAt(b, p).every(
                    (e) =>
                        !near(e, p, 100) &&
                        (!e.warning ||
                            [e.warning, ...(e.warning.extras ?? [])].every(
                                (t) => !near(t, p, e.warning!.radius + 10),
                            )),
                ) && !b.lost.chests.some((c) => near(p, c, 70)),
        );
    return options[Math.floor(random() * options.length)] ?? centerOf(0, 0);
}
import {landing} from './contact.ts';
export function travel(b: Battle, id: string) {
    const from = nearbyCamp(b),
        dest = byKey(b.world, id);
    if (
        !from ||
        !dest ||
        dest.key === from.key ||
        b.waves.phase === 'boss' ||
        b.warning
    )
        return false;
    const previous = b.player;
    b.player = { x: dest.x, y: dest.y + 32 };
    b.player = safePlayer(b.world, b.player);
    b.player = landing(b.world, b.player, enemiesAt(b, b.player), previous);
    if (b.player === previous) return false;
    relocated(b, previous);
    b.clearCast();
    if (b.timer >= (b.world.nextProtection ?? 0)) {
        b.shield = Math.max(b.shield, C.shield);
        b.world.nextProtection = b.timer + 30000;
    }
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
