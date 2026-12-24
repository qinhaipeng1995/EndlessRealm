import { traffic } from './traffic.ts';
import { TACTICS as C } from '../configs/tactics.ts';
import { bridgeTarget, isWalkable } from './navigation.ts';
import type { Position, WorldState } from './world.ts';
import type { Enemy } from './waves.ts';

type Goal = Position & {
    target: Position;
    role: 'intercept' | 'flank' | 'block' | 'queue';
};
type Trail = {
    player: Position;
    x: number;
    y: number;
    dx: number;
    dy: number;
    ms: number;
    nearby: Enemy[];
    count: number;
};
type Formation = {
    elapsed: number;
    trails: Trail[];
    goals: Map<Enemy, Goal>;
};

// 每个战区独立采样，重连、换区和旧档不继承上一目标的轨迹。
const formations = new WeakMap<object, Formation>();

function eligible(e: Enemy) {
    return !e.ranged && e.kind !== 'spark' && !e.via && !e.strike &&
        !e.warning && !e.freezeMs && !e.stalled;
}

function assign(
    trail: Trail,
    ms: number,
    level: number,
    goals: Map<Enemy, Goal>,
    world?: WorldState,
) {
    const p = trail.player;
    const dx = p.x - trail.x, dy = p.y - trail.y;
    // 最近两段共约 600 ms。急转时仅看新段，以免反向后仍追旧点。
    const aligned = dx * trail.dx + dy * trail.dy > 0;
    const duration = ms + (aligned ? trail.ms : 0);
    const vx = (dx + (aligned ? trail.dx : 0)) / duration;
    const vy = (dy + (aligned ? trail.dy : 0)) / duration;
    trail.x = p.x;
    trail.y = p.y;
    trail.dx = dx;
    trail.dy = dy;
    trail.ms = ms;
    // 静止和传送时只直追。
    if (Math.hypot(dx, dy) > ms * 0.4) {
        trail.ms = trail.dx = trail.dy = 0;
        return;
    }
    const speed = Math.hypot(vx, vy);
    if (speed < 0.025) return;
    const tier = level >= C.tiers[2].level ? C.tiers[2] :
        level >= C.tiers[1].level ? C.tiers[1] : C.tiers[0];
    const quota = (rate: number) => Math.round(trail.count * rate / 10000);
    let cuts = Math.min(tier.limit, quota(tier.intercept));
    let flanks = quota(tier.flank), blocks = quota(tier.block);
    if (!(cuts || flanks || blocks)) return;
    const x = p.x + vx * C.minLeadMs, y = p.y + vy * C.minLeadMs;
    const cost = (e: Enemy) => (e.x - x) ** 2 + (e.y - y) ** 2;
    // 只排序临时引用，优先让本就靠近预测点的怪切入。
    trail.nearby.sort((a, b) => cost(a) - cost(b) || a.id - b.id);
    for (const e of trail.nearby) {
        const ex = e.x - p.x, ey = e.y - p.y;
        const forward = (ex * vx + ey * vy) / speed;
        const heavy = e.kind === 'shell' || e.kind === 'guard';
        let role: Goal['role'];
        if (heavy && blocks && forward > 0) role = 'block';
        else if (!heavy && cuts && forward >= -26) role = 'intercept';
        else if (flanks) role = 'flank';
        else continue;
        const lead = role === 'flank' ? C.minLeadMs / 2 :
            Math.max(C.minLeadMs, Math.min(C.maxLeadMs, forward / speed));
        const side = role === 'flank'
            ? (Math.sign(ey * vx - ex * vy) || (e.id % 2 ? 1 : -1)) * C.flank / speed
            : 0;
        const goal = {
            x: p.x + vx * lead - vy * side,
            y: p.y + vy * lead + vx * side,
            role,
            target: p,
        };
        if (world && (!isWalkable(world, goal) ||
            bridgeTarget(world, e, goal) !== goal ||
            bridgeTarget(world, e, p) !== p)) continue;
        goals.set(e, goal);
        if (role === 'block') blocks--;
        else if (role === 'intercept') cuts--;
        else flanks--;
        if (!(cuts || flanks || blocks)) break;
    }
}

export function planPursuit(
    waves: object,
    enemies: Enemy[],
    players: Position[],
    ms: number,
    world?: WorldState,
    members?: readonly { level: number }[],
    soloLevel = 1,
) {
    let state = formations.get(waves);
    if (!state || state.trails.length !== players.length ||
        state.trails.some((t, i) => t.player !== players[i])) {
        state = {
            elapsed: 0,
            goals: new Map(),
            trails: players.map((player) => ({
                player, x: player.x, y: player.y, dx: 0, dy: 0,
                ms: 0, count: 0, nearby: [],
            })),
        };
        formations.set(waves, state);
        return state.goals;
    }
    state.elapsed += ms;
    if (state.elapsed < C.reviewMs) return state.goals;
    state.goals.clear();
    for (const t of state.trails) {
        t.count = 0;
        t.nearby.length = 0;
    }
    for (const e of enemies) {
        if (e.hp <= 0 || e.boss || e.arrival) continue;
        let best = C.range ** 2;
        let nearest: Trail | undefined;
        for (const t of state.trails) {
            const dd = (t.player.x - e.x) ** 2 + (t.player.y - e.y) ** 2;
            if (dd < best) {
                nearest = t;
                best = dd;
            }
        }
        if (!nearest) continue;
        nearest.count++;
        if (best > 40 ** 2 && eligible(e)) nearest.nearby.push(e);
    }
    const queue=world?traffic(world,enemies,players,state.trails.map(t=>
        Math.hypot(t.x-t.player.x,t.y-t.player.y)<state!.elapsed*.025)):undefined;
    for (const [i, trail] of state.trails.entries()) {
        assign(trail, state.elapsed, members?.[i]?.level ?? soloLevel, state.goals, world);
    }
    if(queue)for(const [e,q] of queue){
        const target=players.reduce((a,p)=>Math.hypot(p.x-e.x,p.y-e.y)<Math.hypot(a.x-e.x,a.y-e.y)?p:a);
        state.goals.set(e,{...q,target,role:'queue'});
    }
    state.elapsed = 0;
    return state.goals;
}
