import { regionAt } from './world.ts';
import { safePoint } from './navigation.ts';
import type { WorldState } from './world.ts';
import { GEAR as C } from '../configs/equipment.ts';
import {
    type GearState,
    type Piece,
    bagSize,
    pieceName,
    reserveSword,
    restoreGear,
    rollLoot,
} from './equipment.ts';
type Point = { x: number; y: number };
export type BossKind = 'king' | 'elder' | 'queen';
export type Drop = Point & {
    id: number;
    xp: number;
    piece?: Piece;
    boss?: BossKind;
};
export type BossReceipt = {
    source: BossKind;
    gold: number;
    stones: number;
    card: (typeof C.affixes)[number];
    pieceId?: number;
    quality?: number;
};
const INDEX = new WeakMap<Drops, Map<number, Drop>>();
// 仅缓存当前世界本人的地面首领装备，存档和快照以 cells 为准。
export function bossDrops(d: Drops): ReadonlyMap<number, Drop> {
    let map = INDEX.get(d);
    if (!map) {
        map = new Map();
        for (const bucket of Object.values(d.cells)) {
            for (const it of Object.values(bucket))
                if (it.boss && it.piece) map.set(it.piece.id, it);
        }
        INDEX.set(d, map);
    }
    return map;
}
export type Drops = {
    version: 1;
    next: number;
    cells: Record<string, Record<number, Drop>>;
    fullCooldown: number;
};
const R = C.ground;
export function createDrops(): Drops {
    return { version: 1, next: 1, cells: {}, fullCooldown: 0 };
}
const coord = (n: number) => Math.floor(n / R.cell);
const key = ({ x, y }: Point) => coord(x) + ',' + coord(y);
function insert(d: Drops, item: Drop) {
    const bucket = (d.cells[key(item)] ??= {});
    bucket[item.id] = item;
    if (item.boss && item.piece) INDEX.get(d)?.set(item.piece.id, item);
}
function remove(d: Drops, cell: string, id: number) {
    const bucket = d.cells[cell];
    const piece = bucket[id].piece;
    if (piece && bucket[id].boss) INDEX.get(d)?.delete(piece.id);
    delete bucket[id];
    for (const k in bucket) return;
    delete d.cells[cell];
}
function checkPoint(x: number, y: number) {
    if (
        !Number.isSafeInteger(Math.trunc(x)) ||
        !Number.isSafeInteger(Math.trunc(y))
    )
        throw Error('掉落位置无效');
}
export function restoreDrops(raw: unknown, s: GearState, world?: WorldState) {
    const result = createDrops();
    if (raw === undefined) return result;
    const saved = raw as Drops;
    if (
        !saved ||
        saved.version !== 1 ||
        !Number.isSafeInteger(saved.next) ||
        saved.next < 1 ||
        !saved.cells ||
        typeof saved.cells !== 'object'
    )
        throw Error('掉落存档异常');
    result.next = saved.next;
    const ids = new Set<number>(),
        gearIds = new Set(s.items.map((p) => p.id));
    for (const bucket of Object.values(saved.cells)) {
        for (const it of Object.values(bucket)) {
            if (
                !it ||
                !Number.isSafeInteger(it.id) ||
                it.id < 1 ||
                it.id >= saved.next ||
                ids.has(it.id) ||
                !Number.isSafeInteger(it.xp) ||
                it.xp < 0 ||
                !!it.piece === !!it.xp
            )
                throw Error('掉落记录异常');
            ids.add(it.id);
            checkPoint(it.x, it.y);
            if (it.piece) {
                if (gearIds.has(it.piece.id)) throw Error('装备重复');
                restoreGear({
                    ...s,
                    items: [it.piece],
                    worn: Array(8).fill(0),
                });
                gearIds.add(it.piece.id);
            }
            const copy = structuredClone(it);
            if (
                !copy.piece ||
                !['king', 'elder', 'queen'].includes(copy.boss ?? '')
            )
                delete copy.boss;
            if (world) Object.assign(copy, safePoint(world, it));
            insert(result, copy);
        }
    }
    return result;
}
export function spawnFirstSword(d: Drops, s: GearState, x: number, y: number) {
    checkPoint(x, y);
    const piece = reserveSword(s);
    if (piece) insert(d, { id: d.next++, x, y, piece, xp: 0 });
}
export function spawnDrops(
    d: Drops,
    s: GearState,
    level: number,
    boss: boolean,
    x: number,
    y: number,
    xp: number,
    random = Math.random,
    source?: BossKind,
): BossReceipt | undefined {
    checkPoint(x, y);
    if (!Number.isSafeInteger(xp) || xp < 0) throw Error('掉落经验无效');
    const before =
        boss && source
            ? { gold: s.gold, stones: s.stones, cards: { ...s.cards } }
            : undefined;
    const piece = rollLoot(s, level, boss, random);
    if (piece)
        insert(d, {
            id: d.next++,
            x,
            y,
            piece,
            xp: 0,
            ...(before ? { boss: source } : {}),
        });
    if (xp) insert(d, { id: d.next++, x, y, xp });
    if (before && source) {
        const card = C.affixes.find((k) => s.cards[k] > before.cards[k])!;
        return {
            source,
            gold: s.gold - before.gold,
            stones: s.stones - before.stones,
            card,
            pieceId: piece?.id,
            quality: piece?.quality,
        };
    }
}
// 仅访问视野或拾取圈相交的网格，远处物件不执行逐帧动画、不计时销毁。
export function nearbyDrops(d: Drops, p: Point, radius = 450) {
    const result: Drop[] = [];
    checkPoint(p.x, p.y);
    if (!Number.isFinite(radius) || radius < 0) return result;
    const collect = (bucket: Record<number, Drop>) => {
        for (const k in bucket) {
            const it = bucket[k];
            if ((it.x - p.x) ** 2 + (it.y - p.y) ** 2 <= radius * radius)
                result.push(it);
        }
    };
    if (radius > R.cell * 16) {
        for (const key in d.cells) collect(d.cells[key]);
    } else {
        for (let x = coord(p.x - radius); x <= coord(p.x + radius); x++)
            for (let y = coord(p.y - radius); y <= coord(p.y + radius); y++) {
                const bucket = d.cells[x + ',' + y];
                if (bucket) collect(bucket);
            }
    }
    return result;
}
export function tickDrops(d: Drops, s: GearState, p: Point, ms: number) {
    const result = { xp: 0, labels: [] as string[], picked: [] as number[] };
    if (!Number.isFinite(ms) || ms <= 0) return result;
    d.fullCooldown = Math.max(0, d.fullCooldown - ms);
    const speed = (R.speed * ms) / 1000;
    const nearby = nearbyDrops(d, p, Math.max(R.orbRadius, R.gearRadius));
    // 仅在装备同时到达且空位不足时决定入包顺序，远处高品质掉落不占位。
    let arrivals = 0;
    for (const item of nearby)
        if (
            item.piece &&
            (item.x - p.x) ** 2 + (item.y - p.y) ** 2 <=
                Math.min(R.gearRadius, R.pickup + speed) ** 2
        )
            arrivals++;
    if (arrivals > 1 && arrivals > C.capacity - bagSize(s)) {
        nearby.sort(
            (a, b) =>
                (b.piece?.quality ?? -1) - (a.piece?.quality ?? -1) ||
                a.id - b.id,
        );
    }
    for (const it of nearby) {
        const dx = p.x - it.x,
            dy = p.y - it.y;
        const dist = Math.hypot(dx, dy);
        if (dist > (it.piece ? R.gearRadius : R.orbRadius)) continue;
        if (it.piece && bagSize(s) >= C.capacity) {
            if (!d.fullCooldown) {
                result.labels.push('背包已满，装备保留在地面');
                d.fullCooldown = R.fullCooldown;
            }
            continue;
        }
        const old = key(it);
        if (dist > R.pickup + speed) {
            it.x += (speed * dx) / dist;
            it.y += (speed * dy) / dist;
            if (key(it) !== old) {
                remove(d, old, it.id);
                insert(d, it);
            }
            continue;
        }
        if (it.piece) {
            s.items.push(it.piece);
            s.revision++;
            result.picked.push(it.piece.id);
            result.labels.push(pieceName(it.piece));
        }
        result.xp += it.xp;
        remove(d, old, it.id);
    }
    return result;
}
// 普通战利品按视野裁剪，允许本人找回当前世界已探索的首领装备。
export function visibleDrops(d: Drops, p: Point, world?: WorldState) {
    const part = createDrops();
    part.next = d.next;
    part.fullCooldown = d.fullCooldown;
    for (const it of nearbyDrops(d, p, R.visibleRadius)) insert(part, it);
    if (world)
        for (const item of bossDrops(d).values()) {
            const { cx, cy } = regionAt(world, item);
            if (world.explored[cx + ',' + cy]) insert(part, item);
        }
    return part;
}
