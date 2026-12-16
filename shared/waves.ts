import { SKILLS } from '../configs/skills.ts';
import { spreadSwarm } from './swarm.ts';
import { FEEDBACK } from '../configs/feedback.ts';
import { ELITES, type Affix } from '../configs/elites.ts';
import { WAVES as C } from '../configs/waves.ts';
import { dangerAt, regionAt, type WorldState } from './world.ts';
import {
    moveActor,
    safePoint,
    bridgeTarget,
    isWalkable,
} from './navigation.ts';

type Point = { x: number; y: number };
export type EnemyKind = keyof typeof C.monsters;
export type Enemy = Point & {
    id: number;
    kind: EnemyKind;
    boss: boolean;
    elite: boolean;
    affix?: Affix;
    hp: number;
    max: number;
    flash: number;
    slowMs?: number;
    freezeMs?: number;
    cooldown: number;
    depth: number;
    enraged?: boolean;
    casts?: number;
    stalled?: number;
    variant?: number;
    restored?: boolean;
    followUp?: boolean;
    via?: Point;
    strike?: Point & {
        left: number;
        type: 'touch' | 'slam' | 'shot' | 'dash' | 'fault' | 'star';
        powered?: boolean;
        extras?: Point[];
    };
    warning?: Point & {
        left: number;
        total: number;
        radius: number;
        type: 'slam' | 'shot' | 'dash' | 'fault' | 'star';
        powered?: boolean;
        extras?: Point[];
    };
};
type Waves = {
    pressure?: number;
    nextAffixAt?: number;
    splitSize?: number;
    extrasSent?: number;
    wave: number;
    phase: 'fight' | 'rest' | 'boss';
    left: number;
    batch: number;
    serial: number;
};
type Arena = {
    wave: number;
    waves: Waves;
    player: Point;
    enemies: Enemy[];
    world?: WorldState;
};
const species = (e: Enemy) =>
    e.boss && e.kind !== 'elder' && e.kind !== 'queen' ? 'king' : e.kind;
export const createWaves = (): Waves => ({
    wave: 0,
    phase: 'fight',
    left: C.fightMs,
    batch: 0,
    serial: 0,
});
export const depthAt = (p: Point) => dangerAt(p) - 1;
const cadence = (wave: number) => C.cadence.find((b) => wave <= b.until)!.ms;

export function regionTrait(index: number) {
    return Number.isInteger(index) && index > 0 ? C.regions[index] : undefined;
}
function traitOf(e: Enemy) {
    if (!e.variant || e.boss) return;
    const trait = regionTrait(e.variant);
    if (trait?.kind === e.kind) return trait;
}
// 原型值预先合并，避免在每个命中、每帧血条绘制时分配对象。
const variants = C.regions.map((t) => t && { ...C.monsters[t.kind], ...t });
const deep = C.regions[6];
const blue = { ...C.monsters.guard, ...deep, ...deep.alternate };
export function enemySpec(e: Enemy) {
    const t = traitOf(e);
    if (t?.kind === 'guard' && e.hp * 2 <= e.max) return blue;
    return t
        ? variants[e.variant!]!
        : (C.monsters[species(e)] ?? C.monsters.jelly);
}
export function enemyXp(e: Enemy) {
    return e.boss ? 9 : (e.elite ? 2 : 1) + (traitOf(e)?.xp ?? 0);
}

// 必须在扣血前取样，虚空近卫半血后的下一击才使用换色防御。
export function hitMatchup(e: Enemy, channel: 'physical' | 'elemental') {
    const spec = enemySpec(e);
    const diff =
        spec[channel] - spec[channel === 'physical' ? 'elemental' : 'physical'];
    return Math.abs(diff) < FEEDBACK.defenseGap
        ? undefined
        : diff > 0
          ? ('resist' as const)
          : ('weak' as const);
}
export function damageToEnemy(
    e: Enemy,
    base: number,
    channel: 'physical' | 'elemental' = 'physical',
) {
    const spec = enemySpec(e);
    return base > 0
        ? Math.max(1, Math.round((base * 100) / (100 + spec[channel])))
        : 0;
}

// 每批沿椭圆错位分布，保证离开近战接触区，角色不在地图原点也适用。
function ring(player: Point, angle: number, world?: WorldState) {
    const point = {
        x: player.x + 152 * Math.cos(angle),
        y: player.y + 222 * Math.sin(angle),
    };
    if (!world) return point;
    // 生成时优先留在同岸，避免仅剩一只近战怪时需要先追到屏幕外的桥上。
    for (let i = 0; i < 12; i++) {
        if (
            isWalkable(world, point) &&
            bridgeTarget(world, point, player) === player
        )
            return point;
        angle += 2.39996;
        point.x = player.x + 152 * Math.cos(angle);
        point.y = player.y + 222 * Math.sin(angle);
    }
    return safePoint(world, point);
}
function spawn(a: Arena, first: boolean, allies: number, part: 0 | 1 | 2 = 0) {
    const w = a.wave,
        s = a.waves,
        p = a.player;
    const density = w + (s.pressure ?? 0);
    const depth = depthAt(p);
    const biome = a.world ? regionAt(a.world, p).index : 0;
    const trait = regionTrait(biome);
    const rotation =
        C.rotations[
            Math.min(
                C.rotations.length - 1,
                density - 1 - Math.floor(density / C.bossEvery),
            )
        ];
    const cadenceRatio = cadence(density) / C.cadence[0].ms;
    const extra =
        a.wave >= 2 &&
        cadence(density) >= C.staggerMinMs &&
        part === 1 &&
        !a.enemies.length &&
        (s.extrasSent ?? 0) < C.extraLimit;
    if (extra) s.extrasSent = (s.extrasSent ?? 0) + 1;
    const count =
        part === 2 && s.splitSize
            ? Math.min(C.maxCount, s.splitSize)
            : Math.min(
                  C.maxCount,
                  Math.round(
                      (first
                          ? C.initial + Math.floor((density - 1) * 1.6)
                          : Math.ceil(
                                (4 + Math.floor(density * 0.65)) * cadenceRatio,
                            )) *
                          (1 + C.party.amount * allies),
                  ) + Number(extra),
              );
    const elapsed = C.fightMs - s.left;
    let available =
        w >= ELITES.firstWave &&
        s.phase === 'fight' &&
        elapsed >= (s.nextAffixAt ?? 0) &&
        !a.enemies.some((e) => e.affix && e.hp > 0);
    const offset = s.batch * 2.39996 + w * 0.52;
    if (part === 1) s.splitSize = count;
    else {
        s.batch++;
        delete s.splitSize;
    }
    for (
        let i = part === 2 ? 1 : 0;
        i < count && a.enemies.length < C.maxCount;
        i += part ? 2 : 1
    ) {
        const id = ++s.serial;
        const boss = s.phase === 'boss' && first && i === 0;
        const variant =
            trait && !boss && i % trait.stride === 0 ? biome : undefined;
        const kind =
            variant && trait
                ? trait.kind
                : boss
                  ? C.leaders[(w / C.bossEvery - 1) % C.leaders.length]
                  : rotation[(id - 1) % rotation.length];
        const elite = boss || kind === 'guard' || (w >= 4 && id % 13 === 0);
        // 只给已有的普通近战精英附加招式，保留区域与首领机制。
        let affix: Affix | undefined;
        if (
            available &&
            elite &&
            !variant &&
            kind !== 'spark' &&
            kind !== 'ram'
        ) {
            const index = w - ELITES.firstWave - Math.floor(w / C.bossEvery);
            affix = ELITES.rotation[index % ELITES.rotation.length];
            s.nextAffixAt = elapsed + ELITES.spacingMs;
            available = false;
        }
        const scale = boss
            ? 1 + 0.17 * (w - C.bossEvery)
            : 1 + 0.095 * (density - 1);
        const hp = Math.round(
            C.monsters[kind].hp *
                scale *
                (1 + allies * (boss ? C.party.bossLife : C.party.life)) *
                (1 + 0.16 * Math.sqrt(depth)) *
                (elite && !boss ? 1.45 : 1) *
                (affix ? ELITES.healthScale / 10000 : 1),
        );
        const point = ring(p, offset + (Math.PI * 2 * i) / count, a.world);
        a.enemies.push({
            ...point,
            id,
            boss,
            kind,
            elite,
            hp,
            max: hp,
            flash: 0,
            cooldown: 0,
            depth,
            ...(affix ? { affix } : {}),
            ...(variant ? { variant } : {}),
        });
    }
}
function begin(a: Arena, allies = 0) {
    const s = a.waves;
    s.wave = a.wave;
    s.batch = 0;
    delete s.nextAffixAt;
    delete s.splitSize;
    delete s.extrasSent;
    s.phase = a.wave % C.bossEvery === 0 ? 'boss' : 'fight';
    s.left = s.phase === 'fight' ? C.fightMs : 0;
    if (!a.enemies.length) {
        spawn(a, true, allies);
        return;
    }
    // V0.1 未保存波次时钟。继续当前波，保持已有实例、血量和击杀进度。
    for (const e of a.enemies) {
        s.serial = Math.max(e.id, s.serial);
        e.kind ??= e.boss ? 'king' : 'jelly';
        e.depth ??= depthAt(a.player);
        e.elite ??= e.boss;
        e.cooldown ??= 0;
    }
    s.batch = 1;
}
export function normalizeLegacyWaves(a: Arena) {
    a.waves = createWaves();
    begin(a);
}
function rest(a: Arena) {
    a.waves.phase = 'rest';
    a.waves.left = C.restMs;
    // 倒计时结束仅撤退，不给未击杀的怪物计算任何奖励。
    a.enemies.length = 0;
}
function schedule(a: Arena, ms: number, allies: number) {
    const s = a.waves;
    if (s.wave !== a.wave) begin(a, allies);
    else if (a.enemies.length && !a.enemies[0].kind) normalizeLegacyWaves(a);
    if (s.phase === 'boss') {
        if (!a.enemies.some((e) => e.boss && e.hp > 0)) rest(a);
        return;
    }
    s.left -= ms;
    if (s.phase === 'rest') {
        if (s.left <= 0) {
            a.wave++;
            begin(a, allies);
        }
        return;
    }
    if (s.left <= 0) {
        rest(a);
        return;
    }
    const interval = cadence(a.wave + (s.pressure ?? 0));
    const elapsed = C.fightMs - s.left;
    // 清场后才把后续整批一分为二。首波的开场和首次增援保持完整。
    const stagger = a.wave >= 2 && interval >= C.staggerMinMs;
    // 按出生位奇偶错开同批怪，末尾不预支下一波，旧档跨过半批时间时只补一次。
    // 首波最后六秒也保留一次清场增援，沿用已存档的批次编号防止重复。
    if (
        a.wave === 1 &&
        s.left >= C.introTailMinimumMs &&
        !s.pressure &&
        !a.enemies.length &&
        s.batch * interval === C.fightMs &&
        elapsed >= C.fightMs - interval / 2
    ) {
        spawn(a, false, allies, 1);
        delete s.splitSize;
        s.batch++;
    }
    while (s.batch * interval < C.fightMs) {
        const due = s.batch * interval;
        if (elapsed >= due) spawn(a, false, allies, s.splitSize ? 2 : 0);
        else {
            const cleared =
                a.wave === 1
                    ? a.enemies.length <= C.introThinAt &&
                      s.batch >= C.introFullBatches
                    : !a.enemies.length;
            if (
                (stagger || cleared) &&
                !s.splitSize &&
                elapsed >= due - interval / 2
            )
                spawn(a, false, allies, 1);
            break;
        }
    }
}
function chase(
    e: Enemy,
    p: Point,
    d: number,
    speed: number,
    stop: number,
    ms: number,
    world?: WorldState,
) {
    if (d <= stop) return;
    if (world) {
        // 过桥中线后仍须走到原定桥头。此时按同岸直追会从侧面撞上河岸。
        if (e.via && Math.hypot(e.x - e.via.x, e.y - e.via.y) < 5)
            e.via = undefined;
        const target = e.via ?? bridgeTarget(world, e, p);
        if (target !== p) {
            e.via = target;
            p = target;
            d = Math.hypot(e.x - p.x, e.y - p.y);
            if (!d) return;
            stop = 0;
        }
    }
    const k = Math.min((speed * ms) / 1000, d - stop) / d;
    if (world) {
        const dx = (p.x - e.x) * k,
            dy = (p.y - e.y) * k;
        const x = e.x,
            y = e.y;
        moveActor(world, e, dx, dy);
        // 目标正好在障碍中心线时，沿固定侧向滑行，避免反复左右抖动。
        if (Math.hypot(e.x - x, e.y - y) < (speed * ms) / 5000) {
            const side = e.id % 2 ? 1 : -1;
            moveActor(world, e, -dy * side, dx * side);
            e.stalled = (e.stalled ?? 0) + ms;
        } else e.stalled = 0;
        return;
    }
    e.x += (p.x - e.x) * k;
    e.y += (p.y - e.y) * k;
}
// 固定目标点。冲刺提前 200 ms 发动，玩家看到预警后可走出终点圈。
function resolve(e: Enemy, ms: number, world?: WorldState) {
    const mark = e.warning!;
    if (mark.type === 'dash' && mark.left <= 200) {
        const k = Math.min(1, ms / mark.left);
        if (world) moveActor(world, e, (mark.x - e.x) * k, (mark.y - e.y) * k);
        else {
            e.x += (mark.x - e.x) * k;
            e.y += (mark.y - e.y) * k;
        }
    }
    mark.left -= ms;
    if (mark.left > 0) return;
    e.warning = undefined;
    return mark;
}
function inWarning(e: Enemy, p: Point, mark: NonNullable<Enemy['warning']>) {
    if (mark.type === 'dash' && Math.hypot(e.x - p.x, e.y - p.y) > mark.radius)
        return false;
    return (
        Math.hypot(p.x - mark.x, p.y - mark.y) <= mark.radius ||
        !!mark.extras?.some(
            (q) => Math.hypot(q.x - p.x, q.y - p.y) <= mark.radius,
        )
    );
}

// 首领半血立即换阶段。已经展示的范围和落点不变，旧招结束后留出收招时间。
export function enterRage(e: Enemy) {
    if (
        !e.boss ||
        e.enraged ||
        e.hp <= 0 ||
        e.hp * 10000 > e.max * C.rage.hpThreshold
    )
        return;
    e.enraged = true;
    e.cooldown = e.warning
        ? e.warning.left + C.rage.recoveryMs
        : Math.min(C.rage.recoveryMs, e.cooldown);
}

// 所有落点在抬手瞬间锁定，客户端直接绘制同一份数据。
function bossPattern(e: Enemy, mark: NonNullable<Enemy['warning']>) {
    const turn = e.casts ?? 0;
    e.casts = turn + 1;
    if (mark.type === 'slam') return;
    const line = mark.type === 'fault';
    const count = line ? 2 : e.enraged ? 4 : 2;
    const angle =
        (line ? Math.atan2(mark.y - e.y, mark.x - e.x) : 0) +
        (turn * Math.PI) / 4;
    const r = line ? mark.radius * 1.6 : 115;
    mark.extras = Array.from({ length: count }, (_, i) => {
        const a = angle + (2 * Math.PI * i) / count;
        return { x: mark.x + Math.cos(a) * r, y: mark.y + Math.sin(a) * r };
    });
}

/** 与 Battle.step 同步以 0～50 ms 小步长调用。返回本步最大单次命中，玩家减伤与无敌帧由 Battle 统一处理。 */
export function stepWaves(a: Arena, ms: number) {
    return stepTeamWaves(a, ms, [a.player])[0];
}
/** 自身计时与位移每步只结算一次；范围攻击按已锁定的落点分别命中所有玩家。 */
export function stepTeamWaves(a: Arena, ms: number, players: Point[]) {
    const damage: number[] = players.map(() => 0);
    if (!players.length) return damage;
    let allies = -1;
    for (const p of players)
        if (Math.hypot(p.x - a.player.x, p.y - a.player.y) <= C.party.radius)
            allies++;
    schedule(a, ms, Math.max(0, allies));
    if (ms === 0) return damage;
    let marks = 0;
    for (const e of a.enemies) if (e.warning && e.hp > 0) marks++;
    for (const e of a.enemies) {
        if (e.hp <= 0) continue;
        const k = species(e),
            trait = traitOf(e),
            spec = enemySpec(e);
        let target = 0,
            d = Infinity;
        for (let i = 0; i < players.length; i++) {
            const candidate = players[i];
            const dist = Math.hypot(candidate.x - e.x, candidate.y - e.y);
            if (dist < d) {
                target = i;
                d = dist;
            }
        }
        const p = players[target];
        if (e.strike && (e.strike.left -= ms) <= 0) delete e.strike;
        const slowed = Math.min(ms, e.slowMs ?? 0);
        const frozen = Math.min(ms, e.freezeMs ?? 0);
        if (frozen) e.freezeMs = (e.freezeMs ?? 0) - frozen;
        if (slowed) e.slowMs = (e.slowMs ?? 0) - slowed;
        e.flash = Math.max(0, e.flash - ms);
        e.cooldown = Math.max(0, e.cooldown - ms);
        if (d > C.leash || (e.stalled ?? 0) > 1800) {
            Object.assign(e, ring(p, e.id * 2.39996 + a.waves.batch, a.world));
            e.warning = undefined;
            delete e.strike;
            e.cooldown = 750;
            e.stalled = 0;
            e.via = undefined;
            continue;
        }
        if (trait?.kind === 'shell' && !e.restored && e.hp * 2 <= e.max) {
            e.hp = Math.min(
                e.max,
                e.hp + Math.ceil((e.max * trait.heal) / 10000),
            );
            e.restored = true;
        }
        const scale =
            trait?.kind === 'sprinter' && d > trait.burstRange
                ? trait.burstSpeed / 10000
                : trait?.kind === 'guard' && e.hp * 2 <= e.max
                  ? trait.rageSpeed / 10000
                  : 1;
        const speed = Math.min(
            128,
            spec.speed *
                scale *
                (1 + 0.027 * (a.wave - 1)) *
                (e.elite ? 1.08 : 1),
        );
        const attack = Math.round(
            spec.attack *
                (1 + 0.04 * (a.wave - 1) + 0.11 * Math.sqrt(e.depth)) *
                (e.elite && !e.boss ? 1.3 : 1),
        );
        if (e.boss) enterRage(e);
        if (e.warning) {
            const mark = resolve(e, ms, a.world);
            if (mark) {
                const at = mark.type === 'dash' ? e : mark;
                e.strike = {
                    x: at.x,
                    y: at.y,
                    type: mark.type,
                    left: 240,
                    extras: mark.extras,
                    powered: mark.powered,
                };
                for (let i = 0; i < players.length; i++) {
                    if (inWarning(e, players[i], mark))
                        damage[i] = Math.max(damage[i], attack);
                }
            }
            continue;
        }

        const special =
            e.affix &&
            e.elite &&
            !e.boss &&
            !trait &&
            Object.hasOwn(ELITES.moves, e.affix)
                ? ELITES.moves[e.affix]
                : null;
        const pattern =
            special ??
            (trait && 'pattern' in trait
                ? trait.pattern
                : k === 'spark' ||
                    k === 'ram' ||
                    k === 'king' ||
                    k === 'elder' ||
                    k === 'queen'
                  ? C.attacks[k]
                  : null);
        if (
            pattern &&
            d <= pattern.range &&
            !e.cooldown &&
            marks < C.warningLimit
        ) {
            e.warning = {
                x: trait?.kind === 'jelly' ? e.x : p.x,
                y: trait?.kind === 'jelly' ? e.y : p.y,
                total: pattern.warning,
                left: pattern.warning,
                radius: pattern.radius + (e.enraged ? C.rage.radiusBonus : 0),
                type: pattern.type,
            };
            if (e.boss) {
                e.warning.powered = !!e.enraged;
                bossPattern(e, e.warning);
            }
            if (special === ELITES.moves.twin) {
                // 与追击方向垂直，朝向一经锁定就不再随玩家移动。
                const side = (e.id % 2 ? 1 : -1) * ELITES.moves.twin.offset;
                e.warning.extras = [
                    {
                        x: p.x - (d ? (p.y - e.y) / d : 0) * side,
                        y: p.y + (d ? (p.x - e.x) / d : 1) * side,
                    },
                ];
            }
            e.cooldown = e.enraged
                ? Math.round((pattern.interval * C.rage.intervalScale) / 10000)
                : pattern.interval;
            if (trait?.kind === 'ram') {
                e.followUp = !e.followUp;
                if (e.followUp) e.cooldown = trait.followUp;
            }
            marks++;
            continue;
        }
        const stop = k === 'spark' ? 110 : e.boss ? 45 : 26;
        chase(
            e,
            p,
            d,
            speed,
            stop,
            ms - frozen - (Math.max(0, slowed - frozen) * SKILLS.slowRate) / 10000,
            a.world,
        );
        if (
            !pattern &&
            !e.cooldown &&
            (d <= stop || Math.hypot(e.x - p.x, e.y - p.y) <= stop + 1e-8)
        ) {
            e.strike = { x: p.x, y: p.y, type: 'touch', left: 240 };
            e.cooldown = 950;
            damage[target] = Math.max(damage[target], attack);
        }
    }
    spreadSwarm(a.enemies, ms, a.world);
    return damage;
}
