import {
    centerOf,
    CHUNK_SIZE,
    regionAt,
    terrainHash,
    type Position,
    type WorldState,
} from './world.ts';

export const RIVER_STEP = 3 * CHUNK_SIZE;
export const CHANNEL = 36;
export const BRIDGE_STEP = 640;
export const BRIDGE_HALF = 32;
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
    return CHUNK_SIZE + i * RIVER_STEP;
}
export function riverIndex(x: number) {
    return Math.round((x - CHUNK_SIZE) / RIVER_STEP);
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
    return 90 + k * BRIDGE_STEP - i * RIVER_STEP;
}
export function bridgeBand(i: number, y: number) {
    return Math.round((y - 90 + i * RIVER_STEP) / BRIDGE_STEP);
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
    const k = bridgeBand(i, y),
        by = bridgeY(i, k);
    if (Math.abs(y - by) > 65) return true;
    return (
        Math.abs(y - by - bridgeSlope(i, k) * (x - riverX(seed, i, by))) >
        BRIDGE_HALF
    );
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
    if (Math.abs(from.x - x) < CHANNEL && Math.abs(from.y - by) < 66) {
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
    const i = riverIndex(x);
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
    if (Math.abs(x - riverX(world.seed, riverIndex(x), y)) < 97) return null;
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
        id === 3 ? 19 : id === 4 || id === 6 ? 23 : id === 7 ? 27 : 0;
    const c = centerOf(region.cx, region.cy);
    // 预留所有地标可能落点（中心 ±85）以及拾取缓冲，领取后地貌也不会改变。
    if (radius && Math.abs(x - c.x) < 125 && Math.abs(y - c.y) < 125)
        return null;
    if (radius && Math.abs(x - riverX(world.seed, riverIndex(x), y + 30)) < 90)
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
    [30, 103, 24],
    [159, 36, 19],
    [358, 561, 26],
    [337, 516, 20],
    [12, 146, 20],
];
function open(world: WorldState, x: number, y: number) {
    if (inRiver(world.seed, x, y)) return false;
    if (isMeadow(x, y, 28)) {
        for (const [px, py, r] of meadowRocks)
            if ((px - x) ** 2 + (py - y) ** 2 < r * r) return false;
    }
    const p = propAt(world, Math.floor(x / GRID), Math.floor(y / GRID));
    return !p || !p.radius || (x - p.x) ** 2 + (y - p.y) ** 2 >= p.radius ** 2;
}
export function isWalkable(world: WorldState, p: Position): boolean {
    return (
        Number.isFinite(p.x) && Number.isFinite(p.y) && open(world, p.x, p.y)
    );
}
export function safePoint(world: WorldState, p: Position): Position {
    if (isWalkable(world, p)) return { x: p.x, y: p.y };
    for (let r = 4; r <= 112; r += 4) {
        for (let k = 0; k < 16; k++) {
            const a = (k * Math.PI) / 8;
            const x = p.x + r * Math.cos(a),
                y = p.y + r * Math.sin(a);
            if (Number.isFinite(x) && Number.isFinite(y) && open(world, x, y))
                return { x, y };
        }
    }
    return centerOf(0, 0);
}

export function moveActor(
    world: WorldState,
    p: Position,
    dx: number,
    dy: number,
): void {
    if (!isWalkable(world, p)) Object.assign(p, safePoint(world, p));
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    // 仅用于移动，跨区传送使用 safePoint，异常大输入不能造成无限循环。
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4);
    if (n > 4096) return;
    if (!n) return;
    const sx = dx / n,
        sy = dy / n;
    for (let i = 0; i < n; i++) {
        const x = p.x + sx,
            y = p.y + sy;
        if (open(world, x, y)) {
            p.x = x;
            p.y = y;
            continue;
        }
        if (sx && open(world, x, p.y)) p.x = x;
        else if (sy && open(world, p.x, y)) p.y = y;
        else {
            // 斜向撞上圆形障碍时尝试切向分量，不会自动绕开正面阻挡。
            const step = Math.hypot(sx, sy) * 0.55;
            const tx = Math.sign(sx) * step,
                ty = Math.sign(sy) * step;
            const rightX = p.x + (tx - ty) * 0.5,
                rightY = p.y + (ty + tx) * 0.5;
            const leftX = p.x + (tx + ty) * 0.5,
                leftY = p.y + (ty - tx) * 0.5;
            if (open(world, rightX, rightY)) {
                p.x = rightX;
                p.y = rightY;
            } else if (open(world, leftX, leftY)) {
                p.x = leftX;
                p.y = leftY;
            }
        }
    }
}
