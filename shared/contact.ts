import { CONTACT as C } from '../configs/contact.ts';
import { WAVES } from '../configs/waves.ts';
import { moveActor, isWalkable, movePlayer, playerOpen } from './navigation.ts';
import type { WorldState } from './world.ts';
import type { Enemy } from './waves.ts';

type Point = { x: number; y: number };
export type ContactState = {
    stun?: number;
    resist?: number;
    recovery?: number;
    basic?: number;
    swing?: { angle: number; left: number; total: number; target: number };
    cuts?: Record<number, number>;
    wounds?: { owner: number; amount: number; left: number; ticks: number }[];
};
export function body(e: Enemy) {
    const r = WAVES.swarm.radius;
    return e.boss
        ? r.boss
        : e.elite
          ? r.elite
          : e.kind === 'jelly'
            ? r.jelly
            : e.kind === 'sprinter'
              ? r.sprinter
              : e.kind === 'shell' || e.kind === 'guard'
                ? r.heavy
                : r.normal;
}
export const solid = (e: Enemy) => e.hp > 0 && !e.arrival;
const dist = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

// 线段与膨胀圆的首次相交。相切和从重叠处向外走都放行。
function entry(x: number, y: number, dx: number, dy: number, r: number) {
    const dot = x * dx + y * dy,
        len = dx * dx + dy * dy;
    if (dot >= -1e-8 || !len) return 1;
    const disc = dot * dot - len * (x * x + y * y - r * r);
    return disc <= 1e-7 ? 1 : Math.max(0, Math.min(1, (-dot - Math.sqrt(disc)) / len));
}
export function constrain(
    e: Enemy,
    x: number,
    y: number,
    players: readonly Point[],
    world?: WorldState,
) {
    if (!solid(e)) return false;
    const r = body(e) + C.hero,
        dx = e.x - x,
        dy = e.y - y;
    let t = 1;
    for (const p of players) t = Math.min(t, entry(x - p.x, y - p.y, dx, dy, r));
    if (t < 1) {
        e.x = x + t * dx;
        e.y = y + t * dy;
        if (world && !isWalkable(world, e)) {
            e.x = x;
            e.y = y;
        }
    }
    for (const p of players) {
        const d = dist(e, p);
        if (d >= r - 1e-6) continue;
        const start = Math.atan2(e.y - p.y, e.x - p.x);
        for (let j = 0; j < 32; j++) {
            const a = start + (Math.ceil(j / 2) * (j % 2 ? 1 : -1) * Math.PI) / 16;
            const q = { x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) };
            if (
                (!world || isWalkable(world, q)) &&
                players.every((o) => dist(q, o) >= r - 1e-6)
            ) {
                e.x = q.x;
                e.y = q.y;
                break;
            }
        }
    }
    return t < 1;
}
export function landing(world: WorldState, at: Point, enemies: Enemy[], fallback: Point) {
    const free = (q: Point) =>
        playerOpen(world, q) &&
        enemies.every((e) => !solid(e) || dist(e, q) >= body(e) + C.hero - 1e-6);
    if (free(at)) return at;
    for (let radius = 2; radius <= 180; radius += 2) {
        for (let i = 0; i < 48; i++) {
            const angle = (i * Math.PI) / 24;
            const q = {
                x: at.x + radius * Math.cos(angle),
                y: at.y + radius * Math.sin(angle),
            };
            if (free(q)) return q;
        }
    }
    return fallback;
}
type Walker = {
    player: Point;
    world: WorldState;
    enemies: Enemy[];
    stuckMs: number;
    pushMs: number;
    anchor?: Point;
};
export function walk(b: Walker, dx: number, dy: number, ms: number) {
    const p = b.player,
        list = b.enemies;
    b.pushMs = Math.max(0, b.pushMs - ms);
    if (!Number.isFinite(dx + dy) || (!dx && !dy)) {
        b.stuckMs = 0;
        b.anchor = undefined;
        return;
    }
    const n = Math.ceil(Math.hypot(dx, dy) / 4);
    if (n > 4096) return;
    let blocked = false;
    for (let i = 0; i < n; i++) {
        let u = dx / n,
            v = dy / n;
        for (let j = 0; j < 3; j++) {
            const q = { x: p.x, y: p.y };
            movePlayer(b.world, q, u, v);
            u = q.x - p.x;
            v = q.y - p.y;
            let hit: Enemy | undefined,
                t = 1;
            for (const e of list) {
                if (!solid(e) || Math.abs(e.x - p.x) > 56 || Math.abs(e.y - p.y) > 56)
                    continue;
                const f = entry(p.x - e.x, p.y - e.y, u, v, C.hero + body(e));
                if (f < t || (f === t && hit && e.id < hit.id)) {
                    t = f;
                    hit = e;
                }
            }
            const dest = { x: p.x + t * u, y: p.y + t * v };
            if (!playerOpen(b.world, dest)) break;
            p.x = dest.x;
            p.y = dest.y;
            if (!hit) break;
            blocked = true;
            const angle = Math.atan2(p.y - hit.y, p.x - hit.x),
                x = Math.cos(angle),
                y = Math.sin(angle);
            const dot = x * u + y * v;
            u = (u - x * dot) * (1 - t);
            v = (v - y * dot) * (1 - t);
        }
    }
    if (!blocked || b.pushMs || !b.anchor || dist(p, b.anchor) >= 4) {
        b.anchor = blocked ? { ...p } : undefined;
        b.stuckMs = 0;
    }
    if (!blocked || b.pushMs || (b.stuckMs += ms) < C.pushWait) return;
    b.stuckMs = 0;
    const near = list.filter((e) => solid(e) && dist(e, p) < body(e) + C.hero + 14);
    // 四周均被封住才允许推挤。
    for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        if (
            !near.some(
                (e) =>
                    entry(
                        p.x - e.x,
                        p.y - e.y,
                        12 * Math.cos(a),
                        12 * Math.sin(a),
                        body(e) + C.hero,
                    ) < 1,
            )
        )
            return;
    }
    const a = Math.atan2(dy, dx);
    for (const e of near.sort((l, r) => l.id - r.id)) {
        if (
            e.elite ||
            e.boss ||
            e.warning ||
            e.cast || e.bottle ||
            (e.x - p.x) * dx + (e.y - p.y) * dy <= 0
        )
            continue;
        const q = { x: e.x, y: e.y };
        moveActor(b.world, q, Math.cos(a) * C.pushDistance, Math.sin(a) * C.pushDistance);
        if (
            dist(q, p) <= dist(e, p) ||
            list.some((o) => o !== e && solid(o) && dist(q, o) < body(o) + body(e))
        )
            continue;
        e.x = q.x;
        e.y = q.y;
        b.pushMs = C.pushDelay;
    }
}

export function directHit(e: Enemy, owner: number, amount: number) {
    if (e.hp <= 0 || amount <= 0) return;
    if (!e.boss && !e.warning && !e.stun && !e.resist) {
        e.stun = e.elite ? C.elite : C.stagger;
        if(e.bottle)delete e.bottle;
        if (e.swing) {
            delete e.swing;
            e.recovery = C.recovery;
        }
    }
    const counts = (e.cuts ??= {});
    counts[owner] = (counts[owner] ?? 0) + 1;
    if (counts[owner] < C.hits) return;
    counts[owner] = 0;
    const wounds = (e.wounds ??= []);
    const mine = wounds.filter((w) => w.owner === owner);
    const w = {
        owner,
        amount: Math.max(
            1,
            Math.floor((amount * (e.boss || e.elite ? C.resistant : C.bleed)) / 10000),
        ),
        left: Number(C.period),
        ticks: C.ticks,
    };
    if (mine.length >= C.layers) {
        w.left = mine[0].left;
        wounds.splice(wounds.indexOf(mine[0]), 1);
    }
    wounds.push(w);
}
