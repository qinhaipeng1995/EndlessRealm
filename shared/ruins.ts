import { RUINS as C } from '../configs/ruins.ts';
import {
    centerOf,
    regionAt,
    terrainHash,
    type WorldState,
    type Position,
} from './world.ts';
import { isWalkable } from './navigation.ts';
import { landmarkAt } from './landmarks.ts';
import { campAt } from './camps.ts';
import type { Battle } from './battle.ts';

export type Ruin = {
    key: string;
    clue: Position;
    gate: Position;
    west: Position;
    east: Position;
    gold: number;
    stones: number;
};
const layouts = new Map<string, Ruin>();
const separation = (a: Position, b: Position) =>
    Math.hypot(a.x - b.x, a.y - b.y);
const near = (a: Position, b: Position) => separation(a, b) <= C.radius;
function site(seed: number, cx: number, cy: number, gate: boolean) {
    // 仅查询未领取的原始地标，领取、换人或重连不会移动遗迹。
    const w: WorldState = { seed, explored: {} };
    const c = centerOf(cx, cy),
        camp = campAt(w, cx, cy),
        landmark = landmarkAt(w, cx, cy);
    let best = c,
        score = -Infinity;
    const dir = terrainHash(seed, cx, cy) % 2 ? 1 : -1;
    for (const dy of [92, -92, 0, 52, -52]) {
        for (const dx of gate ? [0, -24, 24] : [-78, 78, 0]) {
            const p = { x: c.x + dir * dx, y: c.y + dir * dy };
            const points = gate
                ? [
                      p,
                      ...[-1, 1].map((sign) => ({
                          x: p.x + sign * C.sealOffset,
                          y: p.y + 12,
                      })),
                  ]
                : [p];
            let value = Infinity;
            for (const point of points) {
                if (!isWalkable(w, point)) {
                    value = -Infinity;
                    break;
                }
                if (landmark)
                    value = Math.min(value, separation(point, landmark));
                if (camp) value = Math.min(value, separation(point, camp) - 22);
            }
            if (value > score) {
                score = value;
                best = p;
            }
        }
    }
    return { point: best, score };
}
function layout(world: WorldState, cx: number, cy: number) {
    const key = cx + ',' + cy;
    const id = world.seed + '/' + key;
    const cached = layouts.get(id);
    if (cached) return cached;
    const h = terrainHash(world.seed ^ 0x57a2, cx, cy);
    const clue = site(world.seed, cx, cy, false).point;
    const dx = cx + Math.sign(cx),
        dy = h & 1 ? 1 : -1;
    const first = site(world.seed, dx, cy + dy, true);
    const other =
        first.score < 86 ? site(world.seed, dx, cy - dy, true) : first;
    const gate = (other.score > first.score ? other : first).point;
    const depth = Math.min(C.maxDanger, regionAt(world, gate).danger);
    const result = {
        key,
        clue,
        gate,
        west: { x: gate.x - C.sealOffset, y: gate.y + 12 },
        east: { x: gate.x + C.sealOffset, y: gate.y + 12 },
        gold: C.baseGold + C.stepGold * depth,
        stones: C.baseStones + Math.floor(depth / 3),
    };
    if (layouts.size >= 96) layouts.delete(layouts.keys().next().value!);
    layouts.set(id, result);
    return result;
}
// 一处石碑对应一个相邻区块内的遗迹。按所在区块反查，不扫描已探索世界。
export function ruinAt(w: WorldState, cx: number, cy: number) {
    if (!Number.isSafeInteger(cx) || !Number.isSafeInteger(cy)) return;
    const m = Math.abs(cx) % C.interval;
    if (m === 1 && cy % C.interval === 0) return layout(w, cx, cy);
    if (m !== 2) return;
    const row = Math.round(cy / C.interval) * C.interval;
    if (Math.abs(cy - row) !== 1) return;
    const r = layout(w, cx - Math.sign(cx), row);
    if (regionAt(w, r.gate).cy === cy) return r;
}
export function ruinStage(w: WorldState, r: Ruin) {
    return w.ruins?.[r.key] ?? 0;
}
export function ruinTarget(w: WorldState, r: Ruin) {
    switch (ruinStage(w, r)) {
        case 0:
            return r.clue;
        case 1:
        case 5:
            return r.west;
        case 3:
            return r.east;
        case 7:
            return r.gate;
    }
}
export function advanceRuin(b: Battle) {
    if (!b.started || b.level < C.unlock || b.hp <= 0) return;
    const w = b.world,
        p = b.player;
    const { cx, cy } = regionAt(w, p);
    const r = ruinAt(w, cx, cy);
    if (!r) return;
    const stage = ruinStage(w, r);
    const prior = ruinTarget(w, r);
    if (!prior) return;
    let next: number, label: string;
    if (!stage) {
        if (!near(p, r.clue)) return;
        next = 1;
        label = '发现遗迹 · 点亮两枚星印';
    } else if (stage === 7) {
        if (!near(p, r.gate)) return;
        next = 8;
        label = '秘匣 · 金币 +' + r.gold + '　强化石 +' + r.stones;
    } else {
        const bit = near(p, r.west) ? 2 : near(p, r.east) ? 4 : 0;
        if (!bit || stage & bit) return;
        next = stage | bit;
        label = next === 7 ? '封印解除 · 靠近秘匣' : '星印 1/2 · 点亮另一侧';
    }
    (w.ruins ??= {})[r.key] = next;
    if (next === 8) {
        b.journal.gold+=r.gold;
        b.journal.stones+=r.stones;
        b.inventory.gold += r.gold;
        b.inventory.stones += r.stones;
        b.inventory.revision++;
    }
    // 仅续接本次导航。打开地图以外的自主探索不覆盖委托、遗失箱或手动路标。
    if (
        w.waypoint ? near(w.waypoint, prior) || near(w.waypoint, p) : !w.patrol
    ) {
        const target = ruinTarget(w, r);
        if (target) w.waypoint = { ...target };
        else delete w.waypoint;
    }
    b.checkpoint++;
    return label;
}
