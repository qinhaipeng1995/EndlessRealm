import {
    centerOf,
    CHUNK_SIZE,
    regionAt,
    terrainHash,
    type Position,
    type WorldState,
} from './world.ts';

// 种子、桥带、石路与植被走廊保留原河号。
const ORIGINAL_STEP = 3 * CHUNK_SIZE;
export const RIVER_STEP = 2 * ORIGINAL_STEP;
export const CHANNEL = 36;
export const BRIDGE_STEP = 640;
export const BRIDGE_HALF = 66;
export const BRIDGE_REACH = 29;
export const FOOT = 28;
export const SOLE = 7;
export function deck(seed: number, x: number, y: number) {
    const i = riverIndex(x),
        k = bridgeBand(i, y),
        by = bridgeY(i, k);
    const dx = x - riverX(seed, i, by),
        slope = bridgeSlope(i, k);
    const off = y - by - slope * dx;
    const widening = Math.min(1, Math.max(0, (Math.abs(dx) - 16) / 38));
    return (
        Math.abs(dx) < (Math.abs(slope) > 0.5 ? 59 : 80) &&
        Math.abs(off) <= BRIDGE_HALF * (1 + 0.23 * widening)
    );
}
const plants = [
    [0, 0, 1, 1, 3, 4, 5],
    [0, 3, 3, 3, 4, 5, 5],
    [4, 4, 5, 6, 8],
    [4, 6, 6, 3, 4],
    [4, 4, 5, 6],
    [4, 4, 2, 6, 8],
    [6, 6, 5, 4],
];
const scenery = new Map<number, Map<number, Prop | null>>();
let previousSeed = -1;
type Prop = Position & {
    size: number;
    id: number;
    flip: boolean;
    radius: number;
};

export function riverBase(i: number) {
    return CHUNK_SIZE + i * ORIGINAL_STEP;
}
export function riverIndex(x: number) {
    return 2 * Math.round((x - CHUNK_SIZE) / RIVER_STEP);
}
function oldIndex(x: number) {
    return Math.round((x - CHUNK_SIZE) / ORIGINAL_STEP);
}
export function retiredBridge(x: number) {
    return oldIndex(x) % 2 !== 0;
}
export function riverX(seed: number, i: number, y: number) {
    // 晨曦谷原画的溪水在石桥下斜穿，源头与北侧溪流之间有干地。
    if (i === 0 && y > -290 && y < 820) {
        if (y < -47) return NaN;
        if (y <= 150) return 331 + (y - 90) * 1.37;
        if (y < 200) return 413.2 + (y - 150) * 0.72;
        if (y < 710) return 449.2 + Math.sin((y - 200) / 81) * 9;
        return (
            449.35 + ((riverXNormal(seed, i, 820) - 449.35) * (y - 710)) / 110
        );
    }
    return riverXNormal(seed, i, y);
}
function riverXNormal(seed: number, i: number, y: number) {
    const phase = terrainHash(seed, i, 17) % 300;
    return (
        riverBase(i) + Math.sin((y + phase) / 107) * 26 + Math.sin(y / 47) * 8
    );
}
export function bridgeY(i: number, k: number) {
    return 90 + k * BRIDGE_STEP - i * ORIGINAL_STEP;
}
export function bridgeBand(i: number, y: number) {
    return Math.round((y - 90 + i * ORIGINAL_STEP) / BRIDGE_STEP);
}
export function bridgeSlope(i: number, k: number) {
    return i === 0 && k === 0 ? -0.67 : -0.26;
}
function inRiver(seed: number, x: number, y: number) {
    const i = riverIndex(x);
    if (i === 0 && y < -47 && y > -290) {
        const end = y < -170 ? -290 : -47;
        return (
            Math.abs(y - end) < CHANNEL &&
            (x - riverX(seed, 0, end)) ** 2 + (y - end) ** 2 < CHANNEL * CHANNEL
        );
    }
    if (Math.abs(x - riverBase(i)) > 110 && !(i === 0 && y >= -47 && y <= 150))
        return false;
    const delta = Math.abs(x - riverX(seed, i, y));
    if (!(delta < CHANNEL)) return false;
    return !deck(seed, x, y);
}

// 毒池和精英范围攻击按外半径保守避让桥面与两端引道。
export function nearCrossing(seed: number, x: number, y: number, reach = 0) {
    const i = riverIndex(x), k = bridgeBand(i, y), by = bridgeY(i, k);
    const dx = x - riverX(seed, i, by), slope = bridgeSlope(i, k);
    if (Math.abs(x - riverX(seed, i, y)) <= CHANNEL + 24) return true;
    if (Math.abs(dx) <= 95 && Math.abs(y - by - slope * dx) <= BRIDGE_HALF * 1.23) return true;
    if (!reach) return false;
    const len = Math.abs(slope) > .5 ? 59 : 80;
    if (Math.abs(dx) > len + reach) return false;
    // 求点到包含桥口的斜平行四边形的最短距离，避免用外接矩形误拦远处的招式。
    for (const side of [-1, 1]) {
        const h = BRIDGE_HALF * 1.23;
        const dy = y - by - side * h;
        const u = Math.max(-len, Math.min(len, (dx + slope * dy) / (1 + slope * slope)));
        if (Math.hypot(dx - u, dy - slope * u) <= reach ||
            Math.hypot(dx - side * len, Math.max(0, Math.abs(y - by - slope * side * len) - h)) <= reach)
            return true;
    }
    return false;
}

export function bridgeTarget(
    world: WorldState,
    from: Position,
    to: Position,
): Position {
    const i = riverIndex(from.x),
        x = riverX(world.seed, i, from.y);
    if (!(Math.abs(x - from.x) < 160)) return to;
    const side = Math.sign(from.x - x);
    const destX = riverX(world.seed, i, to.y);
    if (!Number.isFinite(destX) || Math.abs(to.x - destX) <= CHANNEL) return to;
    const k = bridgeBand(i, from.y),
        by = bridgeY(i, k),
        bx = riverX(world.seed, i, by);
    const slope = bridgeSlope(i, k);
    // 展宽的斜桥边角也可能在水道内。必须按真实桥面走向出口，
    // 避免怪物从下游外角直追同岸目标时撞上桥口与河岸之间的窄水带。
    if (Math.abs(from.x - x) < CHANNEL && deck(world.seed, from.x, from.y)) {
        const exit = Math.sign(to.x - destX) * 70;
        return { x: bx + exit, y: by + slope * exit };
    }
    if (side * (to.x - destX) >= 0) return to;
    const approach = side * 70;
    if (Math.abs(from.y - by - slope * (from.x - bx)) > BRIDGE_HALF * 0.85)
        return { x: bx + approach, y: by + slope * approach };
    return { x: bx - approach, y: by - slope * approach };
}

export function pathY(x: number, band: number, seed: number) {
    const phase = (terrainHash(seed, band, 87) % 600) / 100;
    const i = oldIndex(x);
    const by = bridgeY(i, band),
        bx = riverX(seed, i, by);
    const weight = Math.min(1, Math.max(0, (Math.abs(x - bx) - 65) / 170));
    const raw = 460 - x + band * BRIDGE_STEP + Math.sin(x * 0.011 + phase) * 74;
    return weight * raw + (1 - weight) * (by + bridgeSlope(i, band) * (x - bx));
}
export function isMeadow(x: number, y: number, margin = 0) {
    return (
        x > -8 - margin &&
        x < 398 + margin &&
        y > -5 - margin &&
        y < 699 + margin
    );
}
export const GRID = 96;
function makeProp(world: WorldState, i: number, j: number): Prop | null {
    const hash = terrainHash(world.seed + 49, i, j);
    if (hash % 7 < 3) return null;
    const x = i * GRID + ((hash >>> 10) % 32) + 32,
        y = j * GRID + ((hash >>> 16) % 32) + 32;
    if (isMeadow(x, y, 28)) return null;
    if (Math.abs(x - riverX(world.seed, oldIndex(x), y)) < 97) return null;
    const region = regionAt(world, { x, y });
    const set = plants[region.index];
    const d = Math.abs(
        y - pathY(x, Math.round((y + x - 460) / BRIDGE_STEP), world.seed),
    );
    const id =
        d < 75 ? 1 : hash % 59 === 0 ? 7 : set[(hash >>> 7) % set.length];
    const size =
        id === 7
            ? 95
            : id === 3
              ? 72 + (hash % 33)
              : id === 1
                ? 22 + (hash % 18)
                : 45 + (hash % 30);
    const radius =
        id === 3
            ? size * 0.11
            : id === 4 || id === 6
              ? size * 0.19
              : id === 7
                ? 18
                : 0;
    const c = centerOf(region.cx, region.cy);
    // 预留所有地标可能落点（中心 ±85）以及拾取缓冲，领取后地貌也不会改变。
    if (radius && Math.abs(x - c.x) < 125 && Math.abs(y - c.y) < 125)
        return null;
    if (radius && Math.abs(x - riverX(world.seed, oldIndex(x), y + 30)) < 90)
        return null;
    return { x, y, size, id, flip: !!(hash & 1), radius };
}
export function propAt(world: WorldState, i: number, j: number): Prop | null {
    if (world.seed !== previousSeed || scenery.size > 64) {
        previousSeed = world.seed;
        scenery.clear();
    }
    let row = scenery.get(i);
    if (!row || row.size > 64) {
        row = new Map();
        scenery.set(i, row);
    }
    let p = row.get(j);
    if (p === undefined) {
        p = makeProp(world, i, j);
        row.set(j, p);
    }
    return p;
}
const meadowRocks = [
    [18, 110, 13],
    [161, 32, 15],
    [300, 646, 20],
    [375, 649, 14],
];
function open(world: WorldState, x: number, y: number, pad = 0) {
    if (inRiver(world.seed, x, y)) return false;
    if (isMeadow(x, y, 28)) {
        for (const [px, py, r] of meadowRocks)
            if ((px - x) ** 2 + (py - y) ** 2 < (r + pad) ** 2) return false;
    }
    const p = propAt(world, Math.floor(x / GRID), Math.floor(y / GRID));
    return (
        !p ||
        !p.radius ||
        (x - p.x) ** 2 + (y - p.y) ** 2 >= (p.radius + pad) ** 2
    );
}
export function isWalkable(world: WorldState, p: Position): boolean {
    return (
        Number.isFinite(p.x) && Number.isFinite(p.y) && open(world, p.x, p.y)
    );
}
export function surface(w: WorldState, x: number, y: number) {
    if (inRiver(w.seed, x, y)) return 2;
    if (!open(w, x, y, SOLE)) return 1;
    return deck(w.seed, x, y) ? 3 : 0;
}
export function playerOpen(w: WorldState, p: Position) {
    return (
        Number.isFinite(p.x) &&
        Number.isFinite(p.y) &&
        open(w, p.x, p.y + FOOT, SOLE)
    );
}
export function safePlayer(w: WorldState, p: Position) {
    const foot = safePoint(w, { x: p.x, y: p.y + FOOT }, SOLE);
    return { x: foot.x, y: foot.y - FOOT };
}
export function safePoint(world: WorldState, p: Position, pad = 0): Position {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return centerOf(0, 0);
    if (open(world, p.x, p.y, pad)) return { x: p.x, y: p.y };
    for (let r = 1; r <= 112; r++) {
        for (let k = 0; k < 32; k++) {
            const a = (k * Math.PI) / 16;
            const x = p.x + r * Math.cos(a),
                y = p.y + r * Math.sin(a);
            if (
                Number.isFinite(x) &&
                Number.isFinite(y) &&
                open(world, x, y, pad)
            )
                return { x, y };
        }
    }
    return centerOf(0, 0);
}

export function movePlayer(w: WorldState, p: Position, dx: number, dy: number) {
    const foot = { x: p.x, y: p.y + FOOT };
    moveActor(w, foot, dx, dy, SOLE);
    p.x = foot.x;
    p.y = foot.y - FOOT;
}

const SLIDES = [0.262, -0.262, 0.524, -0.524, 0.785, -0.785, 1.047, -1.047, 1.309, -1.309]
    .map(a => ({ c: Math.cos(a), s: Math.sin(a) }));

export function moveActor(
    world: WorldState,
    p: Position,
    dx: number,
    dy: number,
    pad = 0,
): void {
    if (
        !Number.isFinite(p.x) ||
        !Number.isFinite(p.y) ||
        !open(world, p.x, p.y, pad)
    )
        Object.assign(p, safePoint(world, p, pad));
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    // 仅用于移动，跨区传送使用 safePoint，异常大输入不能造成无限循环。
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4);
    if (n > 4096) return;
    if (!n) return;
    const length = Math.hypot(dx, dy) / n;
    for (let j = 0; j < n; j++) {
        let sx = dx / n,
            sy = dy / n;
        // 仅在沿桥推进且接近桥口时辅助，反向或纵向输入立即释放。
        if (pad && Math.abs(sy) < Math.abs(sx) * 0.15) {
            const i = riverIndex(p.x),
                k = bridgeBand(i, p.y),
                by = bridgeY(i, k);
            const ax = p.x - riverX(world.seed, i, by),
                slope = bridgeSlope(i, k);
            const error = p.y - by - slope * ax;
            if (
                Math.abs(ax) < 90 &&
                Math.abs(error) < 58 &&
                ax * Math.sign(sx) < 48 &&
                (sy * sx <= 0 || Math.abs(sy) < 0.12 * Math.abs(sx))
            ) {
                const bend = Math.max(
                    -0.66,
                    Math.min(0.66, slope * Math.sign(sx) - error * 0.022),
                );
                sy = (length * bend) / Math.hypot(1, bend);
                sx = Math.sign(sx) * Math.sqrt(length * length - sy * sy);
            }
        }
        if (open(world, p.x + sx, p.y + sy, pad)) {
            p.x += sx;
            p.y += sy;
            continue;
        }
        // 找到朝前且可行的最近切向，不叠加速度。
        for (const {c,s} of SLIDES) {
            const x = p.x + (sx * c - sy * s) * c,
                y = p.y + (sx * s + sy * c) * c;
            if (open(world, x, y, pad)) {
                p.x = x;
                p.y = y;
                break;
            }
        }
    }
}
