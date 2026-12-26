import { TERRAIN_DANGER as C } from '../configs/hazards.ts';
import { NEARBY as N } from '../configs/hazards.ts';
import { VENOM } from '../configs/ranged.ts';
import type { Battle, Point } from './battle.ts';
import { regionAt, terrainHash, type WorldState } from './world.ts';
import { foot, safety, zoneX, zoneY } from './boundaries.ts';
import { campAt } from './camps.ts';
import { ruinAt } from './ruins.ts';
import { landmarkAt } from './landmarks.ts';
import { nearCrossing, surface, riverIndex, riverX, FOOT } from './navigation.ts';

export type Danger = keyof typeof C.rules;
export type Hazard = Point & {
    kind: Danger;
    hidden: boolean;
    phase: 'idle' | 'warn' | 'active' | 'spent';
    left: number;
    warned: number;
    hit: number;
    blocked?: boolean;
    used?: boolean;
    owner?: number;
    wait?: number;
    appear?: number;
    fade?: number;
    zone?: number;
};
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const hash = (seed: number, x: number, y: number, salt: number) =>
    terrainHash(seed ^ 0x712f43d5 ^ C.version ^ salt, x, y);
const directions = Array.from({ length: 16 }, (_, i) => ({
    x: Math.cos((i * Math.PI) / 8),
    y: Math.sin((i * Math.PI) / 8),
}));
const offset = (p: Point, v: Point, n: number) => ({ x: p.x + v.x * n, y: p.y + v.y * n });
const sustained = (t: Hazard) => t.kind === 'lava' || t.kind === 'mud';
const periodic = (t: Hazard) => !t.hidden && (t.kind === 'vent' || t.kind === 'spike');
export const visibleHazard = (t: Hazard) =>
    !t.blocked && t.phase !== 'spent' && (!t.hidden || t.phase !== 'idle');

// 旧世界只冻结升级前的探索记录。以后同一地块的候选与探索顺序无关。
export function migrateGround(w: WorldState) {
    if (!w.ground) w.ground = { version: C.version, skip: { ...w.explored } };
    return w.ground;
}
// 读取阶段只校验记录，不重新抽点。畸形记录交给原存档保护处理。
export function validateGround(b: Battle) {
    const meta = migrateGround(b.world);
    if (
        !meta.skip ||
        typeof meta.skip !== 'object' ||
        Array.isArray(meta.skip) ||
        !Number.isSafeInteger(meta.version)
    )
        throw Error('地面机关版本异常');
    for (const f of [b, ...Object.values(b.resting ?? {})]) {
        const traps = f.waves?.ground;
        const c = f.waves?.renewal;
        if (
            c &&
            (!Number.isSafeInteger(c.serial) ||
                c.serial < 0 ||
                !Number.isFinite(c.retry) ||
                !Array.isArray(c.retired) ||
                c.retired.length > 256 ||
                c.retired.some(
                    (p) =>
                        !p ||
                        ![p.x, p.y, p.left].every(Number.isFinite) ||
                        p.left < 0 ||
                        p.left > N.clearMs,
                ))
        )
            throw Error('机关补充进度异常');
        if (traps === undefined) continue;
        if (
            !Array.isArray(traps) ||
            traps.length > N.cap ||
            traps.some(
                (t) =>
                    !t ||
                    !Object.hasOwn(C.rules, t.kind) ||
                    !['idle', 'warn', 'active', 'spent'].includes(t.phase) ||
                    typeof t.hidden !== 'boolean' ||
                    ![t.x, t.y, t.left].every(Number.isFinite) ||
                    ![t.appear ?? 0, t.fade ?? 0, t.wait ?? 0].every(
                        (v) => Number.isFinite(v) && v >= 0 && v <= N.maxMs,
                    ) ||
                    t.left < 0 ||
                    t.left > C.period ||
                    ![t.warned, t.hit].every((m) => Number.isInteger(m) && m >= 0 && m < 32),
            )
        )
            throw Error('地面机关状态异常');
    }
    b.groundHit = 0;
    b.stepFrom = undefined;
    b.exitAngle = undefined;
    if (![b.lavaMs, b.chillMs, b.noteMs].every(Number.isFinite)) throw Error('地形时间异常');
    delete b.world.danger;
}
export function safeSite(w: WorldState, p: Point, x: number, y: number) {
    if (
        nearCrossing(w.seed, p.x, p.y, 99) ||
        Math.abs(p.x - riverX(w.seed, riverIndex(p.x), p.y)) < 161 ||
        surface(w, p.x, p.y)
    )
        return false;
    for (let a = x - 1; a <= x + 1; a++)
        for (let b = y - 1; b <= y + 1; b++) {
            const camp = campAt(w, a, b),
                ruin = ruinAt(w, a, b),
                mark = landmarkAt({ ...w, claimed: undefined }, a, b);
            if (
                (camp && dist(camp, p) < 194) ||
                (mark && dist(mark, p) < 127) ||
                (ruin && [ruin.west, ruin.east, ruin.clue, ruin.gate].some((q) => dist(q, p) < 127))
            )
                return false;
        }
    // 留出含鞋底宽度的环路，避免两侧均为死角。地形装饰允许缺少一个方向。
    let open = 0;
    for (const v of directions) {
        let ok = true;
        for (let d = 8; d <= 88; d += 8) {
            const s = offset(p, v, d);
            if (surface(w, s.x, s.y)) {
                ok = false;
                break;
            }
        }
        if (ok) open++;
    }
    return open >= 14;
}
export type GroundCycle = {
    serial: number;
    retry: number;
    retired: (Point & { left: number })[];
};
export function rollDanger(region: number, roll: number): Danger | undefined {
    return N.tables[region]?.find((row) => roll < row[1])?.[0];
}
export function quota(w: WorldState, p: Point) {
    const r = regionAt(w, p),
        [min, max] = N.zones[r.index];
    return min + (hash(w.seed, r.cx, r.cy, 183) % (max - min + 1));
}
type Context = { team: Battle[]; all: readonly Battle[]; traps: Hazard[]; cycle: GroundCycle };
function random(ctx: Context) {
    const { cycle, team } = ctx;
    const p = team[0].player;
    const key = hash(team[0].world.seed, zoneX(p.x), zoneY(foot(p).y), N.version * 1709);
    const serial = cycle.serial++;
    let i = 0;
    return () => terrainHash(key, serial, i++) / 4294967296;
}
function renew(ctx: Context, t: Hazard) {
    if (t.wait !== undefined) return;
    const r = random(ctx);
    t.phase = 'spent';
    t.warned = t.hit = t.left = 0;
    t.wait = N.minMs + Math.floor(r() * (N.maxMs - N.minMs + 1));
    ctx.cycle.retired.push({ x: t.x, y: t.y, left: N.clearMs });
    ctx.team[0].checkpoint++;
}
function target(b: Battle) {
    return (
        b.hp > 0 &&
        b.groundReady &&
        !b.shield &&
        !safety(b) &&
        regionAt(b.world, foot(b.player)).index > 0
    );
}
function direction(b: Battle, r: () => number) {
    const a = b.stepFrom,
        p = foot(b.player);
    if (!a || dist(a, p) < 0.001) return r() * Math.PI * 2;
    const heading = Math.atan2(p.y - a.y, p.x - a.x),
        choice = r() * 10000;
    const side = choice < N.front ? 0 : choice < N.front + N.side ? (r() < 0.5 ? 1 : -1) : 2;
    return heading + ((side + r() - 0.5) * Math.PI) / 2;
}
function here(t: Hazard, p: Point, seat: number) {
    if (t.phase === 'spent') return t.owner === seat;
    return dist(t, p) <= N.radius;
}
function propose(ctx: Context, b: Battle, replace?: Hazard) {
    const { all, traps, team, cycle } = ctx;
    const p = foot(b.player),
        w = b.world,
        r = regionAt(w, p);
    const kindTeam = team.filter((q) => target(q) && dist(foot(q.player), p) < N.radius);
    const count = traps.filter(
        (t) =>
            t !== replace &&
            (here(t, p, b.combatSeat) ||
                (t.phase === 'spent' && kindTeam.some((m) => m.combatSeat === t.owner))),
    );
    if (count.length >= quota(w, p)) return;
    const rand = random(ctx);
    const maxHidden = N.zones[r.index][2];
    for (let i = 0; i < 32; i++) {
        const angle = direction(b, rand);
        const d =
            i < 20 ? N.inner + (N.main - N.inner) * rand() : N.main + (N.radius - N.main) * rand();
        const q = {
            x: Math.round(p.x + Math.cos(angle) * d),
            y: Math.round(p.y + Math.sin(angle) * d),
        };
        const cell = regionAt(w, q);
        if (
            cell.index !== r.index ||
            dist(p, q) < N.inner ||
            dist(p, q) > N.radius ||
            migrateGround(w).skip[cell.cx + ',' + cell.cy] ||
            zoneX(q.x - 96) !== zoneX(b.player.x) ||
            zoneX(q.x + 96) !== zoneX(b.player.x) ||
            zoneY(q.y - 112) !== zoneY(foot(b.player).y) ||
            zoneY(q.y + 96) !== zoneY(foot(b.player).y)
        )
            continue;
        if (
            traps.some((t) => t.phase !== 'spent' && dist(t, q) < N.gap) ||
            cycle.retired.some((h) => dist(h, q) < N.clearRadius) ||
            all.some((m) => dist(foot(m.player), q) < N.safe || obstruction(m, q)) ||
            covered(b, q) ||
            b.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - q.x, e.y + FOOT - q.y) < 64)
        )
            continue;
        if (!safeSite(w, q, cell.cx, cell.cy)) continue;
        const other = team.filter(
            (m) => m !== b && target(m) && dist(foot(m.player), q) <= N.radius,
        );
        if (
            other.some(
                (m) =>
                    traps.filter((t) => t !== replace && here(t, foot(m.player), m.combatSeat))
                        .length >= quota(w, foot(m.player)),
            )
        )
            continue;
        const kind = rollDanger(cell.index, rand() * 10000);
        if (!kind) continue;
        const hidden =
            (kind === 'ice' || kind === 'rock' || kind === 'spike') &&
            rand() * 10000 < N.conceal &&
            count.filter((t) => t.hidden && t.phase !== 'spent').length < maxHidden &&
            other.every(
                (m) =>
                    traps.filter(
                        (t) =>
                            t.hidden && t.phase !== 'spent' && dist(foot(m.player), t) <= N.radius,
                    ).length < N.zones[regionAt(w, foot(m.player)).index][2],
            );
        const t: Hazard = {
            ...q,
            kind,
            phase: 'idle',
            hidden,
            left: 0,
            warned: 0,
            hit: 0,
            owner: b.combatSeat,
            zone: cell.index,
            appear: hidden ? 0 : N.appear,
        };
        if (periodic(t)) t.left = Math.floor(rand() * (C.warmup + 1));
        return t;
    }
}
function dispatch(ctx: Context, ms: number) {
    const { cycle, team, traps } = ctx;
    for (let i = cycle.retired.length - 1; i >= 0; i--)
        if ((cycle.retired[i].left -= ms) <= 0) cycle.retired.splice(i, 1);
    const paused = team[0].enemies.some(
        (e) => e.hp > 0 && e.boss && (e.warning || (e.strike && e.strike.type !== 'touch')),
    );
    if (paused) return;
    for (let i = traps.length - 1; i >= 0; i--) {
        const t = traps[i];
        if (
            t.phase === 'idle' &&
            !t.used &&
            team.every((b) => dist(foot(b.player), t) > N.recycle)
        ) {
            traps.splice(i, 1);
            continue;
        }
        if (t.phase !== 'spent') continue;
        if (t.wait === undefined) {
            traps.splice(i, 1);
            continue;
        }
        t.wait = Math.max(0, t.wait - ms);
        if (t.wait > 0) continue;
        const owner = team.find((b) => b.combatSeat === t.owner);
        const b = owner ?? team.find(target);
        if (!b || !target(b)) {
            t.wait = N.retry;
            continue;
        }
        const next = propose(ctx, b, t);
        if (next) {
            traps[i] = next;
            b.checkpoint++;
        } else t.wait = N.retry;
    }
    // 初次进区或走远后按附近实际名额补齐。等待中的原件占用名额，禁止绕过 3～6 秒。
    cycle.retry -= ms;
    if (cycle.retry > 0) return;
    cycle.retry = N.retry;
    for (const b of team) {
        if (!target(b)) continue;
        const p = foot(b.player);
        let total = quota(b.world, p);
        while (total-- > 0 && traps.length < N.cap) {
            const next = propose(ctx, b);
            if (!next) break;
            traps.push(next);
            b.checkpoint++;
        }
    }
}
function crosses(a: Point, b: Point, c: Point, r: number) {
    const x = b.x - a.x,
        y = b.y - a.y;
    if (!(x || y) || dist(a, c) <= r) return false;
    const f = Math.max(0, Math.min(1, ((c.x - a.x) * x + (c.y - a.y) * y) / (x * x + y * y)));
    return Math.hypot(a.x + x * f - c.x, a.y + y * f - c.y) <= r;
}
function covered(b: Battle, t: Point) {
    return (
        b.waves.pools?.some((q) => dist(t, q) < VENOM.radius + 78) ||
        b.enemies.some((e) => {
            const m = e.warning ?? e.strike;
            if (!m || e.hp <= 0 || m.type === 'touch') return false;
            return [m, ...(m.extras ?? [])].some((q) => dist(t, q) < (m.radius ?? 30) + 76);
        })
    );
}
function escape(b: Battle, t: Hazard, initial: boolean) {
    const p = foot(b.player),
        rule = C.rules[t.kind],
        d = dist(t, p);
    const available =
        ((rule.warn - C.reserved - b.staggerMs) *
            b.moveSpeed *
            (b.chillMs > 0 || b.inMud ? C.slow : 1)) /
        1000;
    const limit = initial ? Math.min(C.maxExit, available) : C.maxExit;
    const vec = { x: (p.x - t.x) / (d || 1), y: (p.y - t.y) / (d || 1) };
    for (const v of d ? [vec, ...directions] : directions) {
        for (let n = 4; n <= limit; n += 3) {
            const q = offset(p, v, n);
            if (
                surface(b.world, q.x, q.y) ||
                b.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - q.x, e.y + FOOT - q.y) < 27)
            )
                break;
            if (dist(t, q) > rule.radius + 5) return Math.atan2(v.y, v.x);
        }
    }
    return undefined;
}
function finish(t: Hazard) {
    if (periodic(t)) {
        const r = C.rules[t.kind];
        t.left +=
            C.period - (t.phase === 'active' ? r.active + r.warn : t.phase === 'warn' ? r.warn : 0);
        t.phase = 'idle';
    } else {
        t.phase = 'spent';
        t.left = 0;
    }
    t.warned = t.hit = 0;
}
function harm(b: Battle, t: Hazard) {
    if (b.shield > 0 || safety(b) || !b.hp) return;
    if (t.kind === 'ice') {
        b.chillMs = C.chill;
        return;
    }
    const rule = C.rules[t.kind],
        amount = Math.round((b.maxHealth * rule.loss) / 100);
    if (amount > b.groundHit) {
        b.groundHit = amount;
        b.groundName = rule.name;
    }
}
function obstruction(b: Battle, t: Point) {
    const s = b.world.spirit;
    return !!(
        (s && s.until > b.timer && dist(s, t) < 197) ||
        b.lost.chests.some((q) => dist(q, t) < 125)
    );
}
export function advanceGround(group: Battle[], ms: number, all: readonly Battle[] = group) {
    const team = group.filter((b) => {
        if (b.groundReady && migrateGround(b.world).version === C.version) return true;
        b.groundHit = b.lavaMs = b.chillMs = 0;
        b.inMud = false;
        b.exitAngle = undefined;
        delete b.world.danger;
        return false;
    });
    if (!team.length) return;
    const a = team[0];
    const traps = (a.waves.ground ??= []);
    const cycle = (a.waves.renewal ??= { serial: 0, retry: 0, retired: [] });
    const ctx = { team, all, traps, cycle };
    const mask = team.reduce((m, b) => m | (1 << b.combatSeat), 0);
    for (const b of team) {
        b.groundHit = 0;
        b.inMud = false;
        b.exitAngle = undefined;
        b.chillMs = Math.max(0, b.chillMs - ms);
        if (
            !traps.some(
                (t) =>
                    t.kind === 'lava' &&
                    t.phase !== 'spent' &&
                    !t.fade &&
                    dist(foot(b.player), t) <= C.rules.lava.radius,
            )
        )
            b.lavaMs = 0;
    }
    // 先推进上一步已经存在的等待。新完成的机关不会提前扣掉本步时间。
    dispatch(ctx, ms);
    for (const t of traps) {
        if (t.phase === 'spent') continue;
        if (t.appear) {
            t.appear = Math.max(0, t.appear - ms);
            continue;
        }
        if (t.fade) {
            t.fade = Math.max(0, t.fade - ms);
            if (!t.fade) renew(ctx, t);
            continue;
        }
        const r = C.rules[t.kind];
        const near = team.filter((b) => dist(t, foot(b.player)) <= r.radius);
        const conflict = all.some((b) => obstruction(b, t)) || covered(a, t);
        t.warned &= mask;
        const witness = near.find((b) => !safety(b) && b.shield <= 0);
        if (sustained(t)) {
            t.blocked = conflict;
            if (witness && !conflict) {
                t.used = true;
                t.owner = witness.combatSeat;
            }
            if (t.used && !near.length) {
                t.fade = N.fade;
                continue;
            }
            for (const b of near) {
                if (conflict || safety(b) || b.shield > 0) {
                    b.lavaMs = 0;
                    continue;
                }
                if (t.kind === 'mud') b.inMud = true;
                else if ((b.lavaMs += ms) >= r.warn) {
                    b.lavaMs -= C.lavaTick;
                    harm(b, t);
                }
            }
            continue;
        }
        const idle = t.phase === 'idle';
        if (periodic(t) && witness && !conflict) {
            t.used = true;
            t.owner = witness.combatSeat;
        }
        if (idle) {
            if (periodic(t)) {
                if ((t.left -= ms) > 1e-7) continue;
            } else {
                const actor = team.find(
                    (b) =>
                        !safety(b) &&
                        !b.shield &&
                        (t.hidden
                            ? b.stepFrom && crosses(b.stepFrom, foot(b.player), t, 22)
                            : dist(t, foot(b.player)) < 108),
                );
                if (!actor) continue;
                t.used = true;
                t.owner = actor.combatSeat;
            }
            t.phase = 'warn';
            t.left = r.warn;
            t.hit = 0;
            t.warned = team.reduce(
                (m, b) => (b.shield > 0 || safety(b) ? m : m | (1 << b.combatSeat)),
                0,
            );
            a.checkpoint++;
        }
        const exits = near.map((b) => escape(b, t, idle));
        if (conflict || exits.some((v) => v === undefined)) {
            if (t.used) renew(ctx, t);
            else finish(t);
            continue;
        }
        if (!idle) t.left -= ms;
        if (t.phase === 'warn' && t.left > 1e-7) {
            near.forEach((b, i) => (b.exitAngle = exits[i]));
            continue;
        }
        const impact = t.phase === 'warn';
        if (impact) {
            t.phase = 'active';
            t.left += r.active;
        }
        if (impact || t.kind === 'spike' || t.kind === 'vent') {
            for (const b of near) {
                const bit = 1 << b.combatSeat;
                if (!(t.warned & bit) || t.hit & bit) continue;
                t.hit |= bit;
                harm(b, t);
            }
        }
        if (t.left <= 1e-7) {
            if (t.used) renew(ctx, t);
            else finish(t);
        }
    }
    const danger = traps
        .filter((t) => visibleHazard(t) && !t.fade)
        .map((t) => ({ x: t.x, y: t.y, r: C.rules[t.kind].radius }));
    for (const b of team) {
        b.world.danger = danger.length ? danger : undefined;
        b.stepFrom = undefined;
    }
}
