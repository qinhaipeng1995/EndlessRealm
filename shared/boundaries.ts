import type { Battle, Point } from './battle.ts';
import type { WorldState } from './world.ts';
import { regionAt } from './world.ts';
import { campAt, type Camp } from './camps.ts';
import { CAMPS } from '../configs/camps.ts';
import { FRONTS } from '../configs/fronts.ts';
import { CHUNK_SIZE } from './world.ts';
import { FOOT, isWalkable, surface } from './navigation.ts';
import { earnFragments } from './workshop.ts';

export const span = CHUNK_SIZE * FRONTS.chunks;
export const zoneX = (x: number) => Math.floor((x - 195 + span / 2) / span);
export const zoneY = (y: number) => Math.floor((y - 345 + span / 2) / span);
export const inside = (p: Point, q: Point) =>
    zoneX(p.x) === zoneX(q.x) && zoneY(p.y) === zoneY(q.y);
const dist = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
// 安全圈能越过区块接缝。按脚底所在区块缓存所有相交的营地，避免每帧逐敌搜索。
const known = new WeakMap<WorldState, Map<string, Camp[]>>();
export function baseAt(w: WorldState, p: Point) {
    const x = Math.floor(p.x / 390),
        y = Math.floor((p.y - 150) / 390);
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) ||
        Math.max(Math.abs(x),Math.abs(y)) >= Number.MAX_SAFE_INTEGER) return null;
    let cache = known.get(w);
    if (!cache) {
        cache = new Map();
        known.set(w, cache);
    }
    const key = x + ',' + y;
    if (!cache.has(key)) {
        if (cache.size > 128) cache.clear();
        const sites: Camp[] = [];
        const left = x * CHUNK_SIZE, top = y * CHUNK_SIZE + 150, r = CAMPS.radius;
        for (let i = x - 1; i <= x + 1; ++i)
            for (let j = y - 1; j <= y + 1; ++j) {
                const c = campAt(w, i, j);
                if (c && c.x >= left-r && c.x <= left+CHUNK_SIZE+r &&
                    c.y >= top-r && c.y <= top+CHUNK_SIZE+r) sites.push(c);
            }
        cache.set(key, sites);
    }
    for (const c of cache.get(key)!)
        if ((p.x-c.x)**2 + (p.y-c.y)**2 <= CAMPS.radius**2) return c;
    return null;
}
export const foot = (p: Point) => ({ x: p.x, y: p.y + FOOT });
export const ringRadius = 105;
export function spiritHere(b: Battle) {
    const s = b.world.spirit;
    return s &&
        s.until > b.timer &&
        !s.away &&
        !s.fallback &&
        inside(foot(b.player), s) &&
        dist(foot(b.player), s) <= ringRadius
        ? s
        : undefined;
}
export const safety = (b: Battle) => !!(baseAt(b.world, foot(b.player)) || spiritHere(b));
export const station = (b: Battle) =>
    b.hp &&
    (baseAt(b.world, foot(b.player))?.key ||
        (spiritHere(b) ? 'spirit' + b.world.spirit!.until : ''));
export function registerVictory(b: Battle, p: Point, kind: string) {
    const set = earnFragments(b.inventory, regionAt(b.world, p).index, kind);
    const f = foot(b.player);
    const free = (q: Point) =>
        inside(foot(b.player), q) &&
        surface(b.world, q.x, q.y) === 0 &&
        !baseAt(b.world, q) &&
        b.enemies.every(
            (e) =>
                !e.warning ||
                [e.warning, ...(e.warning.extras ?? [])].every(
                    (t) => dist(q, t) > e.warning!.radius + 24,
                ),
        ) &&
        b.lost.chests.every((t) => dist(q, t) > 50) &&
        dist(q, p) > 30;
    let spot: Point | undefined;
    for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
            r = i < 8 ? 55 : 82;
        const q = { x: Math.round(f.x + Math.cos(a) * r), y: Math.round(f.y + Math.sin(a) * r) };
        if (free(q)) {
            spot = q;
            break;
        }
    }
    b.world.spirit = {
        ...(spot ?? f),
        until: b.timer + 60000,
        set,
        wave: b.wave,
        kind: kind === 'elder' || kind === 'queen' ? kind : 'king',
        ...(!spot ? { fallback: true } : {}),
    };
}
export function updateShelter(b: Battle) {
    const s = b.world.spirit;
    if (!s) return;
    if (b.timer >= s.until || (b.wave !== s.wave && b.waves.phase === 'boss')) {
        if (!s.away && !s.fallback && dist(s, foot(b.player)) <= ringRadius)
            b.shield = Math.max(b.shield, 2400);
        delete b.world.spirit;
        return;
    }
    if (!inside(foot(b.player), s) || dist(foot(b.player), s) > ringRadius) s.away = true;
}
// 交接时追兵还在另一侧，允许沿原路径走过接缝。安全圈始终生效。
type Crossing=Point & {pursuit?:{origin:string;seat:number}};
export const reachable=(e:Crossing,p:Point)=>!!e.pursuit ||
    zoneX(e.x)===zoneX(p.x) && zoneY(e.y)===zoneY(p.y+FOOT);
export function confine(
    w: WorldState,
    p: Crossing,
    home: Point,
    prior?: Point,
    rings: readonly Point[] = [],
) {
    const barred = (q: Point) =>
        (!inside(home, q) && (!p.pursuit || Math.abs(zoneX(q.x)-zoneX(home.x))>1 || Math.abs(zoneY(q.y)-zoneY(home.y))>1)) || baseAt(w, q) || rings.some((c) => dist(c, q) <= ringRadius);
    if (!barred(p)) return;
    if (prior && !barred(prior)) {
        // 营地挡住通往桥头的直线时，沿外缘滑动，不跨入安全圈。
        const c = baseAt(w, p);
        if (c) {
            const dx = p.x - prior.x, dy = p.y - prior.y;
            const rx = prior.x - c.x, ry = prior.y - c.y;
            const sign = rx * dy >= ry * dx ? 1 : -1;
            const scale = sign * Math.min(10, Math.hypot(dx, dy)) / Math.hypot(rx, ry);
            const q = { x: prior.x - ry * scale, y: prior.y + rx * scale };
            if (!barred(q) && isWalkable(w, q)) {
                p.x = q.x;
                p.y = q.y;
                return;
            }
        }
        p.x = prior.x;
        p.y = prior.y;
        return;
    }
    const x = 195 + zoneX(home.x) * span,
        y = 345 + zoneY(home.y) * span,
        h = span / 2 - 5;
    const ox = Math.max(x - h, Math.min(x + h, p.x)),
        oy = Math.max(y - h, Math.min(y + h, p.y));
    for (let r = 0; r <= 480; r += 14)
        for (let i = 0; i < (r ? 16 : 1); i++) {
            const a = (i * Math.PI) / 8;
            const q = { x: ox + Math.cos(a) * r, y: oy + Math.sin(a) * r };
            if (!barred(q) && isWalkable(w, q)) {
                p.x = q.x;
                p.y = q.y;
                return;
            }
        }
}
export function blockedLine(w: WorldState, p: Crossing, q: Crossing, rings: readonly Point[] = [], crossing=false) {
    if (!crossing && !p.pursuit && !q.pursuit && !inside(p, q)) return true;
    const steps = Math.ceil(dist(p, q) / 12);
    for (let i = 0; i <= steps; i++) {
        const t = i / (steps || 1),
            at = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
        if (baseAt(w, at) || rings.some((c) => dist(c, at) <= ringRadius)) return true;
    }
    return false;
}
