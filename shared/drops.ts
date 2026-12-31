import {counter} from './workshop.ts';
import { regionAt } from './world.ts';
import { safePoint } from './navigation.ts';
import type { WorldState } from './world.ts';
import { GEAR as C } from '../configs/equipment.ts';
import {
    autoGear,
    type GearState,
    type Piece,
    bagSize,
    pieceName,
    reserveSword,
    restoreGear,
    rollLoot,
} from './equipment.ts';
import { planGear, type Decision } from './autoGear.ts';
import { RULES } from '../configs/rules.ts';
type Point = { x: number; y: number };
export type BossKind = 'king' | 'elder' | 'queen';
export type Drop = Point & {
    id: number;
    xp: number;
    piece?: Piece;
    expiresAt?: number;
    autoVersion?: number;
    boss?: BossKind;
};
export type BossReceipt = {
    blank?:number;
    set?:number;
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
    clockMs?: number;
};
const R = C.ground;
export function createDrops(): Drops {
    return { version: 1, next: 1, cells: {}, fullCooldown: 0 };
}
const coord = (n: number) => Math.floor(n / R.cell);
const key = ({ x, y }: Point) => coord(x) + ',' + coord(y);
// 所有新掉落寿命相同，按落地顺序即可处理到期。仅重建索引时遍历存档并排序。
const TIMED = new WeakMap<Drops, Map<number, Drop>>();
function timed(d: Drops) {
    let queue = TIMED.get(d);
    if (!queue) {
        const gear: Drop[] = [];
        for (const cell in d.cells) {
            for (const id in d.cells[cell]) {
                const it = d.cells[cell][id];
                if (!it.piece || it.piece.id === 1) continue;
                it.expiresAt ??= (d.clockMs ?? 0) + R.lifetimeMs;
                gear.push(it);
            }
        }
        gear.sort((a, b) => a.expiresAt! - b.expiresAt!);
        queue = new Map();
        for (const it of gear) queue.set(it.id, it);
        TIMED.set(d, queue);
    }
    return queue;
}
// 场上装备数（含被拾取滚动的件），用于 5 件上限停刷。
export function fieldGear(d: Drops) {
    const ids = new Set<number>();
    for (const cell in d.cells)
        for (const id in d.cells[cell]) {
            const it = d.cells[cell][id];
            if (it.piece) ids.add(it.id);
        }
    for (const it of timed(d).values()) if (it.piece) ids.add(it.id);
    return ids.size;
}
export function dropTime(d: Drops, it: Drop) {
    if (!it.piece || it.piece.id === 1) return Infinity;
    return Math.max(0, (it.expiresAt ?? R.lifetimeMs) - (d.clockMs ?? 0));
}
export function trackedDrop(d: Drops, id: number, pieceId?: number) {
    const it = timed(d).get(id);
    return it && it.piece?.id === pieceId && dropTime(d, it) > 0 ? it : undefined;
}
function insert(d: Drops, item: Drop) {
    if (item.piece && item.piece.id !== 1) {
        item.expiresAt ??= (d.clockMs ?? 0) + R.lifetimeMs;
        TIMED.get(d)?.set(item.id, item);
    }
    const bucket = (d.cells[key(item)] ??= {});
    bucket[item.id] = item;
    if (item.boss && item.piece) INDEX.get(d)?.set(item.piece.id, item);
}
function remove(d: Drops, cell: string, id: number, moving = false) {
    const bucket = d.cells[cell];
    const piece = bucket[id].piece;
    if (piece && !moving) TIMED.get(d)?.delete(id);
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
    if (saved.clockMs !== undefined) {
        if (!Number.isFinite(saved.clockMs) || saved.clockMs < 0 ||
            saved.clockMs > Number.MAX_SAFE_INTEGER - R.lifetimeMs)
            throw Error('掉落计时异常');
        result.clockMs = saved.clockMs;
    }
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
                    swaps: undefined,
                    items: [it.piece],
                    worn: Array(8).fill(0),
                });
                gearIds.add(it.piece.id);
            }
            if (it.autoVersion !== undefined &&
                (!Number.isSafeInteger(it.autoVersion) || it.autoVersion < 1 ||
                    it.autoVersion > autoGear(s).version)) throw Error('装备掉落版本异常');
            const copy = structuredClone(it);
            if (copy.piece && copy.piece.id !== 1) {
                const clock = result.clockMs ?? 0;
                if (copy.expiresAt === undefined) copy.expiresAt = clock + R.lifetimeMs;
                if (!Number.isFinite(copy.expiresAt) || copy.expiresAt < 0 ||
                    copy.expiresAt > clock + R.lifetimeMs)
                    throw Error('装备到期时间异常');
                if (copy.expiresAt <= clock) continue;
            } else delete copy.expiresAt;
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
    if (piece) insert(d, { id: d.next++, x, y, piece, autoVersion: autoGear(s).version, xp: 0 });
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
    rate = 100,
): BossReceipt | undefined {
    checkPoint(x, y);
    if (!Number.isSafeInteger(xp) || xp < 0) throw Error('掉落经验无效');
    const before =
        boss && source
            ? { gold: s.gold, stones: s.stones, cards: { ...s.cards } }
            : undefined;
    let piece = rollLoot(s, level, boss, random, rate);
    if(!boss && rate<100 && s.mapCredit) {
        const units=xp*rate+s.mapCredit.xp;
        xp=Math.floor(units/100);
        s.mapCredit.xp=units%100;
    }
    if(piece&&piece.quality>=3){
        counter(s).blanks[piece.quality-3]++;
        piece=undefined;
    }
    // 场上装备最多 5 件：到顶后不再刷装备，但经验与碎片照常。
    if (piece && fieldGear(d) >= RULES.drops.fieldGearCap) piece = undefined;
    if (piece)
        insert(d, {
            id: d.next++,
            x,
            y,
            piece,
            autoVersion: autoGear(s).version,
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
// 视野和吸附只查相交网格。屏外装备由独立的到期队列处理。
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
// 满包且地上的物品未变化时跳过整套推荐。缓存不写入存档或战斗快照。
const blocked = new WeakMap<Drops, {
    inventory: GearState; revision: number; level: number; job: string; items: Drop[];
}>();
export function tickDrops(d: Drops, s: GearState, p: Point, ms: number, level = 0, job = '', elapsed = ms) {
    const result: {
        xp: number; labels: string[]; picked: number[]; expired?: number; missed?: Piece;
        decisions?: Map<number, Decision>; salvage?: { id: number; count: number };
    } = { xp: 0, labels: [], picked: [] };
    if (!Number.isFinite(ms) || ms <= 0 || !Number.isFinite(elapsed) || elapsed < 0) return result;
    const queue = timed(d);
    const now = (d.clockMs ?? 0) + elapsed;
    if (queue.size) d.clockMs = now;
    let missed: Piece | undefined;
    const sweep = (inclusive: boolean) => {
        for (const it of queue.values()) {
            if (it.expiresAt! > now || (!inclusive && it.expiresAt === now)) break;
            if (!missed && (it.x - p.x) ** 2 + (it.y - p.y) ** 2 <= R.gearRadius ** 2)
                missed = it.piece;
            remove(d, key(it), it.id);
            result.expired = (result.expired ?? 0) + 1;
        }
        if (result.expired) blocked.delete(d);
    };
    // 大步跨过截止时间先清理。正好压线则让已到达的拾取事务先结算。
    if (queue.size) sweep(false);
    d.fullCooldown = Math.max(0, d.fullCooldown - ms);
    const speed = (R.speed * ms) / 1000;
    const nearby = nearbyDrops(d, p, Math.max(R.orbRadius, R.gearRadius));
    const arrivals: Drop[] = [];
    let full = false;
    for (const it of nearby) {
        const dx = p.x - it.x, dy = p.y - it.y;
        const dist = Math.hypot(dx, dy);
        if (dist > (it.piece ? R.gearRadius : R.orbRadius)) continue;
        const old = key(it);
        if (dist > R.pickup + speed) {
            if (it.piece && (!it.autoVersion || level < C.firstLevel) && bagSize(s) >= C.capacity) {
                full = true;
                continue;
            }
            it.x += (speed * dx) / dist;
            it.y += (speed * dy) / dist;
            if (key(it) !== old) {
                remove(d, old, it.id, true);
                insert(d, it);
            }
        } else if (it.piece) arrivals.push(it);
        else {
            result.xp += it.xp;
            remove(d, old, it.id);
        }
    }
    if (arrivals.length) {
        const auto = level >= C.firstLevel && arrivals.some(it => it.autoVersion);
        if (arrivals.length > 1 && (auto || arrivals.length > C.capacity - bagSize(s)))
            arrivals.sort((a, b) => b.piece!.quality - a.piece!.quality || a.id - b.id);
        const cached = blocked.get(d);
        if (cached && cached.inventory === s && cached.revision === s.revision &&
            cached.level === level && cached.job === job && cached.items.length === arrivals.length &&
            arrivals.every((it, i) => cached.items[i] === it)) {
            full = true;
        } else if (!Number.isSafeInteger(s.revision + arrivals.length)) {
            result.labels.push('装备版本已达上限');
        } else {
            const plan = auto ? planGear(s, arrivals, level, job) : undefined;
            let free = C.capacity - bagSize(s);
            // 按分配时的顺序给换下的装备留格，不让同品质的重复件挤掉胜者。
            if (plan) for (const decision of plan.values()) {
                if (decision.action === 'upgrade') free--;
            }
            const left: Drop[] = [];
            for (const it of arrivals) {
                const piece = it.piece!;
                const choice = plan?.get(piece.id);
                if (choice?.action === 'salvage') {
                    s.stones++;
                    (result.salvage ??= { id: piece.id, count: 0 }).count++;
                } else {
                    if (choice?.action === 'fill' || choice?.action === 'upgrade') {
                        const slot = piece.slot, old = s.worn[slot];
                        if (old) {
                            const pairs = s.swaps ??= [];
                            const i = pairs.findIndex(pair => pair.slot === slot);
                            pairs[i < 0 ? pairs.length : i] = { slot, old, current: piece.id };
                        }
                        s.worn[slot] = piece.id;
                    } else if (free <= 0) {
                        left.push(it);
                        continue;
                    } else free--;
                    s.items.push(piece);
                    result.picked.push(piece.id);
                    result.labels.push(pieceName(piece));
                }
                s.revision++;
                remove(d, key(it), it.id);
            }
            if (plan?.size) result.decisions = plan;
            if (left.length) {
                full = true;
                blocked.set(d, { inventory: s, revision: s.revision, level, job, items: left });
            } else blocked.delete(d);
        }
    }
    if (queue.size) sweep(true);
    if (missed && bagSize(s) >= C.capacity) {
        result.missed = missed;
        if (!d.fullCooldown) {
            result.labels.push(pieceName(missed) + '已消失，未获得材料');
            d.fullCooldown = R.fullCooldown;
        }
    } else if (full && !d.fullCooldown) {
        result.labels.push('背包已满，腾出空位再拾取');
        d.fullCooldown = R.fullCooldown;
    }
    return result;
}
// 普通战利品按视野裁剪，允许本人找回当前世界已探索的首领装备。
export function visibleDrops(d: Drops, p: Point, world?: WorldState) {
    const part = createDrops();
    part.next = d.next;
    part.fullCooldown = d.fullCooldown;
    part.clockMs = d.clockMs;
    for (const it of nearbyDrops(d, p, R.visibleRadius)) insert(part, it);
    if (world)
        for (const item of bossDrops(d).values()) {
            const { cx, cy } = regionAt(world, item);
            if (world.explored[cx + ',' + cy]) insert(part, item);
        }
    return part;
}
