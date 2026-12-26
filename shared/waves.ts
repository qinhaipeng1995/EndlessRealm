import {foot,confine,blockedLine,reachable,zoneY} from './boundaries.ts';
import { CONTACT as K } from '../configs/contact.ts';
import { body, constrain, type ContactState } from './contact.ts';
import { type Pool, type Victim, observe, lockBottle, agePools } from './poison.ts';
import { VENOM, waveBonus, shooterSlots, shooterGap, RANGED } from '../configs/ranged.ts';
import { fly, release, type Cast, type Shooter, type Missile } from './enemyProjectiles.ts';
import { SKILLS } from '../configs/skills.ts';
import { spreadSwarm } from './swarm.ts';
import { planPursuit } from './tactics.ts';
import { FEEDBACK } from '../configs/feedback.ts';
import { ELITES, type Affix } from '../configs/elites.ts';
import { WAVES as C } from '../configs/waves.ts';
import { dangerAt, regionAt, type WorldState } from './world.ts';
import { moveActor, safePoint, bridgeTarget, isWalkable, retiredBridge, BRIDGE_REACH, nearCrossing, FOOT } from './navigation.ts';

type Point = { x: number; y: number };
export type EnemyKind = keyof typeof C.monsters;
export type Enemy = Point &
    ContactState & {
        id: number;
        adRevived?: boolean;
        ranged?: Shooter;
        toxic?:boolean;
        bottle?:Pool;
        aimWait?:number;
        cast?: Cast;
        home?: Point;
        native?: boolean;
        arrival?: number;
        retire?: number; // 旧档撤退标记，首次推进时移除。
        bornWave?: number;
        lootTier?: number;
        chaseSeat?: number;
        pursuit?: { origin: string; seat: number };
        unseenMs?: number;
        age?: number;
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
            type: 'touch' | 'slam' | 'shot' | 'dash' | 'fault' | 'star' | 'sweep' | 'ring';
            radius?: number;
            heading?: number;
            powered?: boolean;
            extras?: Point[];
        };
        warning?: Point & {
            left: number;
            total: number;
            radius: number;
            heading?: number;
            type: 'slam' | 'shot' | 'dash' | 'fault' | 'star' | 'sweep' | 'ring';
            powered?: boolean;
            extras?: Point[];
        };
    };
export type Waves = {
    retries?: number;
    restart?: boolean;
    ground?: import('./hazards.ts').Hazard[];
    renewal?: import('./hazards.ts').GroundCycle;
    pools?:Pool[];
    bottleDelay?:number;
    bottleId?:number;
    combatVersion?: number;
    starts?: Record<number, number>;
    shots?: Missile[];
    waiting?: Enemy[];
    nextShooter?: number;
    lastShooter?: Shooter;
    zone?: number;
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
type Arena = Victim & {
    level?: number;
    wave: number;
    waves: Waves;
    player: Point;
    enemies: Enemy[];
    world?: WorldState;
};
const species = (e: Enemy) =>
    e.boss && e.kind !== 'elder' && e.kind !== 'queen' ? 'king' : e.kind;
export const createWaves = (): Waves => ({
    combatVersion: K.version,
    wave: 0,
    phase: 'fight',
    left: C.fightMs,
    batch: 0,
    serial: 0,
});
export const depthAt = (p: Point) => dangerAt(p) - 1;
const cadence = (wave: number, version?: number) =>
    version && wave <= 3
        ? K.early[wave <= 1 ? 0 : 1]
        : C.cadence.find((b) => wave <= b.until)!.ms;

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
    if(e.toxic && e.ranged==='bean')return {...RANGED.bean,name:VENOM.name};
    if (e.ranged && e.kind === 'jelly' && !e.elite) return RANGED[e.ranged];
    const t = traitOf(e);
    if (t?.kind === 'guard' && e.hp * 2 <= e.max) return blue;
    return t ? variants[e.variant!]! : (C.monsters[species(e)] ?? C.monsters.jelly);
}
export function enemyXp(e: Enemy) {
    return e.boss ? 9 : (e.elite ? 2 : 1) + (traitOf(e)?.xp ?? 0);
}

// 必须在扣血前取样，虚空近卫半血后的下一击才使用换色防御。
export function hitMatchup(e: Enemy, channel: 'physical' | 'elemental') {
    const spec = enemySpec(e);
    const diff = spec[channel] - spec[channel === 'physical' ? 'elemental' : 'physical'];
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
    return base > 0 ? Math.max(1, Math.round((base * 100) / (100 + spec[channel]))) : 0;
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
        if (isWalkable(world, point) && bridgeTarget(world, point, player) === player)
            return point;
        angle += 2.39996;
        point.x = player.x + 152 * Math.cos(angle);
        point.y = player.y + 222 * Math.sin(angle);
    }
    return safePoint(world, point);
}
export const heading = new WeakMap<Point, Point>();
export const views = new WeakMap<
    Point,
    { left: number; right: number; top: number; bottom: number }
>();
const standard = { left: 195, right: 195, top: 345, bottom: 348 };
export function visible(p: Point, q: Point, r = 66) {
    const v = views.get(p) ?? standard;
    return (
        q.x >= p.x - v.left - r &&
        q.x <= p.x + v.right + r &&
        q.y >= p.y - v.top - r &&
        q.y <= p.y + v.bottom + r
    );
}
const observers = new WeakMap<Waves, Point[]>();
const NATIVE_PERCENT = 30;
function edge(
    a: Arena,
    id: number,
    r: number,
    speed: number,
    native: boolean,
    flankAngle?: number,
) {
    const p = a.player,
        v = views.get(p) ?? standard,
        h = heading.get(p);
    const moving = h && Math.hypot(h.x, h.y) > 0.05;
    const seed = native ? Math.floor(id / 10) * 10 : id;
    const u = (seed * 0.618033989 + ((a.world?.seed ?? 0) % 997) * 0.382) % 1;
    // 同岸与地形筛选会把前后候选挤到侧面，按实测比例补偿。
    const angle =
        flankAngle ??
        (moving
            ? Math.atan2(h.y, h.x) +
              Math.PI *
                  (u < 0.53
                      ? (u / 0.53 - 0.5) * 0.5
                      : u < 0.81
                        ? (0.25 + ((u - 0.53) / 0.28) * 0.5) * (id % 2 ? 1 : -1)
                        : 0.75 + (u - 0.81) / 0.38)
            : u * Math.PI * 2);
    const pad = r + Math.max(40, Math.min(90, speed * 1.25));
    for (let i = 0; i < 48; i++) {
        const t = angle + i * 2.39996 + (native ? (id % 10) * 0.11 : 0);
        const x = Math.cos(t),
            y = Math.sin(t);
        const d = Math.min(
            ((x < 0 ? v.left : v.right) + pad) / Math.abs(x),
            ((y < 0 ? v.top : v.bottom) + pad) / Math.abs(y),
        );
        const q = { x: p.x + d * x, y: p.y + d * y };
        if ((observers.get(a.waves) ?? [p]).some((o) => visible(o, q, r + 39))) continue;
        if (a.world && (!isWalkable(a.world, q) || bridgeTarget(a.world, q, p) !== p))
            continue;
        if (a.enemies.some((e) => Math.hypot(q.x - e.x, q.y - e.y) < 23)) continue;
        return q;
    }
}
// 只用本波在场和待入场的怪物计算本波配额。
function currentCount(a: Arena) {
    let count = 0;
    for (const e of a.enemies) if (e.hp > 0 && (e.bornWave ?? a.wave) === a.wave) count++;
    if (a.waves.waiting) for (const e of a.waves.waiting) if (e.bornWave === a.wave) count++;
    return count;
}

// 场上已满或找不到安全出生点时保留原编号和数值，逐步从屏外补入。
function admit(a: Arena) {
    const queue = a.waves.waiting;
    if (!queue?.length || a.waves.phase === 'rest') return;
    for (let i = 0; i < 2 && queue.length && a.enemies.length < C.activeLimit; i++) {
        const e = queue[0];
        const q = edge(a, e.id, e.elite ? 88 : 68, enemySpec(e).speed, !!e.native);
        if (!q) break;
        e.x = q.x;
        e.y = q.y;
        e.home = q;
        a.enemies.push(e);
        queue.shift();
    }
    if (!queue.length) delete a.waves.waiting;
}

function spawn(a: Arena, first: boolean, allies: number, part: 0 | 1 | 2 = 0) {
    const w = a.wave,
        s = a.waves,
        p = a.player;
    const pressure = s.pressure ?? 0;
    const density = w + pressure;
    const depth = depthAt(p);
    const biome = a.world ? regionAt(a.world, p).index : 0;
    const trait = regionTrait(biome);
    const rotation =
        C.rotations[
            Math.min(C.rotations.length - 1, density - 1 - Math.floor(density / C.bossEvery))
        ];
    const cadenceRatio = cadence(density, s.combatVersion) / K.batchBase;
    const outer = pressure > 0;
    let occupied = currentCount(a);
    const cleared =
        !first &&
        part === 1 &&
        !occupied &&
        (outer || (a.wave >= 2 && cadence(density) >= C.staggerMinMs));
    const elapsed = C.fightMs - s.left;
    // 外圈按已过时间释放补怪额度，只有清场后的前半批能消耗。后半批复用存档数量。
    const allowance = outer
        ? Math.min(
              C.growth.outerExtraLimit,
              (1 + Math.floor(elapsed / C.growth.outerBudgetMs)) * C.growth.outerExtraBatch,
          )
        : C.extraLimit;
    const remaining = allowance - (s.extrasSent ?? 0);
    const extra =
        cleared && remaining > 0
            ? Math.min(remaining, outer ? C.growth.outerExtraBatch : 1)
            : 0;
    if (extra) s.extrasSent = (s.extrasSent ?? 0) + extra;
    const count =
        part === 2 && s.splitSize
            ? Math.min(C.waveLimit, s.splitSize)
            : Math.min(
                  C.waveLimit,
                  Math.round(
                      (first
                          ? C.initial + Math.floor((density - 1) * 1.6)
                          : Math.ceil((4 + Math.floor(density * 0.65)) * cadenceRatio)) *
                          (1 + C.party.amount * allies),
                  ) + extra,
              );
    let available =
        density >= ELITES.firstWave &&
        s.phase === 'fight' &&
        elapsed >= (s.nextAffixAt ?? 0) &&
        !a.enemies.some((e) => e.affix && e.hp > 0);
    const limit=shooterSlots(w);
    let rangedCount=0, toxicCount=0;
    for(const set of [a.enemies,s.waiting??[]])for(const e of set){
        if(e.hp<=0)continue;
        if(e.ranged||e.kind==='spark')rangedCount++;
        if(e.toxic)toxicCount++;
    }
    const batch = s.batch;
    const offset = batch * 2.39996 + w * 0.52;
    if (part === 1) s.splitSize = count;
    else {
        s.batch++;
        delete s.splitSize;
    }
    for (
        let i = part === 2 ? 1 : 0;
        i < count && (occupied < C.waveLimit || (first && i === 0 && s.phase === 'boss'));
        i += part ? 2 : 1
    ) {
        const id = ++s.serial;
        const boss = s.phase === 'boss' && first && i === 0;
        const variant = trait && !boss && i % trait.stride === 0 ? biome : undefined;
        let kind =
            variant && trait
                ? trait.kind
                : boss
                  ? C.leaders[(w / C.bossEvery - 1) % C.leaders.length]
                  : rotation[(id - 1) % rotation.length];
        const elite =
            boss || kind === 'guard' || (density >= ELITES.firstWave && id % 13 === 0);
        // 只给已有的普通近战精英附加招式，保留区域与首领机制。
        let affix: Affix | undefined;
        if (available && elite && !variant && kind !== 'spark' && kind !== 'ram') {
            const index = density - ELITES.firstWave - Math.floor(w / C.bossEvery);
            affix = ELITES.rotation[index % ELITES.rotation.length];
            s.nextAffixAt = elapsed + ELITES.spacingMs;
            available = false;
        }
        // 用普通怪名额替换，不额外增加在场总数和精英数。
        let ranged: Shooter | undefined;
        let toxic=false;
        if (!elite && !variant && s.phase === 'fight' && w >= RANGED.firstWave.bean) {
            if(rangedCount<limit && id >= (s.nextShooter??0) &&
                (w<11||kind==='jelly'||kind==='sprinter')){
                // 保留第一只蝙蝠的教学，投手只占原本的射手名额。
                toxic=w>=VENOM.wave && toxicCount<(w>=31&&allies>0?2:1) &&
                    s.lastShooter==='bat';
                ranged= !toxic && w>=RANGED.firstWave.bat && s.lastShooter!=='bat'?'bat':'bean';
                if(toxic)toxicCount++;
                kind='jelly';
            }else if(kind==='spark' && rangedCount>=limit)kind='jelly';
        }
        const scale = boss
            ? 1 +
              C.growth.bossPerWave * (w - C.bossEvery) +
              pressure * C.growth.bossPerPressure
            : 1 +
              C.growth.normalPerWave * (density - 1) +
              (kind === 'shell' || kind === 'guard' || elite
                  ? pressure * C.growth.outerHeavyPerPressure
                  : 0);
        const hp = Math.round(
            (ranged ? RANGED[ranged].hp : C.monsters[kind].hp) *
                scale *
                (1 + allies * (boss ? C.party.bossLife : C.party.life)) *
                (1 + 0.16 * Math.sqrt(depth)) *
                (elite && !boss ? 1.45 : 1) *
                (affix ? ELITES.healthScale / 10000 : 1),
        );
        // 普通战斗批次逐步收成两翼，首领波不动。保留数量、种类、分批和寻路。
        const flank =
            s.phase === 'fight' &&
            w >= 6 &&
            count >= 4 &&
            (w >= 21 || batch % (w >= 11 ? 2 : 3) === 0);
        const lane = (i >> 1) % 2;
        const spread = w >= 31 ? 1.8 : w >= 11 ? 2.1 : 2.45;
        const angle = flank
            ? offset + lane * Math.PI + spread * (i / count - 0.5)
            : offset + (Math.PI * 2 * i) / count;
        const intro = first && w === 1 && !s.zone && !pressure && id <= C.initial;
        const native = !elite && (intro || id % 10 < NATIVE_PERCENT / 10);
        const point = intro
            ? ring(p, offset + (Math.PI * 2 * i) / count, a.world)
            : edge(
                  a,
                  id,
                  boss ? 120 : elite ? 88 : 68,
                  C.monsters[kind].speed,
                  native,
                  flank ? angle : undefined,
              );
        occupied++;
        if (ranged || kind === 'spark') rangedCount++;
        if (ranged) {
            s.nextShooter = id + shooterGap(w);
            s.lastShooter = ranged;
        }
        const location = point ?? ring(p, offset + i, a.world);
        if(a.world)confine(a.world,location,foot(p));
        const enemy: Enemy = {
            ...location,
            bornWave: w,
            lootTier: biome,
            id: (s.zone ?? 0) + id,
            home: location,
            ...(ranged ? { ranged } : {}),
            ...(toxic ? {toxic}:{}),
            native,
            age: intro ? 5000 : 0,
            arrival: elite ? (boss ? 1800 : 1100) : intro ? 0 : (id % 5) * 95,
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
        };
        if (!boss && ((!point && !elite) || a.enemies.length >= C.activeLimit))
            (s.waiting ??= []).push(enemy);
        else a.enemies.push(enemy);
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
    a.waves.left = a.waves.combatVersion && a.wave % C.bossEvery ? K.rest : C.restMs;
    // 波间只暂停增援，存活怪物、已锁定的攻击和弹道照常推进。
}
function schedule(a: Arena, ms: number, allies: number) {
    const s = a.waves;
    if (s.wave !== a.wave || s.restart) {
        delete s.restart;
        begin(a, allies);
    }
    else if (a.enemies.length && !a.enemies[0].kind) normalizeLegacyWaves(a);
    if (s.phase === 'boss') {
        if (!a.enemies.some((e) => e.boss && e.hp > 0)) rest(a);
        else if (ms > 0 && s.waiting?.length) admit(a);
        return;
    }
    s.left -= ms;
    if (s.phase === 'rest') {
        if (s.left <= 0) {
            for (const e of a.enemies) e.bornWave ??= a.wave;
            a.wave++;
            delete s.retries;
            s.combatVersion = K.version;
            s.wave = a.wave;
            s.batch = 0;
            delete s.splitSize;
            delete s.nextAffixAt;
            delete s.extrasSent;
            s.phase = a.wave % C.bossEvery === 0 ? 'boss' : 'fight';
            s.left = s.phase === 'fight' ? C.fightMs : 0;
            spawn(a, true, allies);
        }
        return;
    }
    if (s.left <= 0) {
        rest(a);
        return;
    }
    if (ms > 0 && s.waiting?.length) admit(a);
    const interval = cadence(a.wave + (s.pressure ?? 0), s.combatVersion);
    const elapsed = C.fightMs - s.left;
    // 出生区首波保留完整开场和首次增援，外圈直接沿用对应密度的错峰规则。
    const stagger = (a.wave >= 2 || !!s.pressure) && interval >= C.staggerMinMs;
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
        const due = s.batch * interval - Math.min(2600, interval * 0.45);
        if (elapsed >= due) spawn(a, false, allies, s.splitSize ? 2 : 0);
        else {
            const cleared =
                a.wave === 1 && !s.pressure
                    ? a.enemies.length <= C.introThinAt && s.batch >= C.introFullBatches
                    : !currentCount(a);
            if ((stagger || cleared) && !s.splitSize && elapsed >= due - interval / 2)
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
    local=false,
) {
    if (d <= stop) return;
    if (world&&!local) {
        // 过桥中线后仍须走到原定桥头。此时按同岸直追会从侧面撞上河岸。
        if (e.via && Math.hypot(e.x - e.via.x, e.y - e.via.y) < BRIDGE_REACH) e.via = undefined;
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
function resolve(e: Enemy, ms: number, players: Point[], world?: WorldState) {
    const mark = e.warning!;
    if (mark.type === 'dash' && mark.left <= 200) {
        const x = e.x,
            y = e.y;
        const k = Math.min(1, ms / mark.left);
        if (world) moveActor(world, e, (mark.x - e.x) * k, (mark.y - e.y) * k);
        else {
            e.x += (mark.x - e.x) * k;
            e.y += (mark.y - e.y) * k;
        }
        if (constrain(e, x, y, players, world)) {
            mark.x = e.x;
            mark.y = e.y;
        }
        if (e.x !== x || e.y !== y) mark.heading = Math.atan2(e.y - y, e.x - x);
    }
    mark.left -= ms;
    if (mark.left > 0) return;
    delete e.warning;
    return mark;
}
function inWarning(e: Enemy, p: Point, mark: NonNullable<Enemy['warning']>) {
    if (mark.type === 'ring' || mark.type === 'sweep') {
        const dx = p.x - mark.x, dy = p.y - mark.y;
        const d = Math.hypot(dx, dy);
        if (d > mark.radius + 1e-7) return false;
        if (mark.type === 'ring') return d >= ELITES.moves.ring.inner - 1e-7;
        const a = mark.heading;
        return a !== undefined && dx * Math.cos(a) + dy * Math.sin(a) >=
            d * Math.cos(ELITES.moves.sweep.halfAngle) - 1e-7;
    }
    if (mark.type === 'dash' && Math.hypot(e.x - p.x, e.y - p.y) > mark.radius) return false;
    return (
        Math.hypot(p.x - mark.x, p.y - mark.y) <= mark.radius ||
        !!mark.extras?.some((q) => Math.hypot(q.x - p.x, q.y - p.y) <= mark.radius)
    );
}

// 首领半血立即换阶段。已经展示的范围和落点不变，旧招结束后留出收招时间。
export function enterRage(e: Enemy) {
    if (!e.boss || e.enraged || e.hp <= 0 || e.hp * 10000 > e.max * C.rage.hpThreshold) return;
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
    const angle = (line ? Math.atan2(mark.y - e.y, mark.x - e.x) : 0) + (turn * Math.PI) / 4;
    const r = line ? mark.radius * 1.6 : 115;
    mark.extras = Array.from({ length: count }, (_, i) => {
        const a = angle + (2 * Math.PI * i) / count;
        return { x: mark.x + Math.cos(a) * r, y: mark.y + Math.sin(a) * r };
    });
}

/** 与 Battle.step 同步以 0～50 ms 小步长调用。返回本步最大单次命中，玩家减伤与无敌帧由 Battle 统一处理。 */
// 脚已过线、角色中心仍在上一侧时，近战以角色中心到脚底间最近的部位判定。
function contactPoint(e:Enemy,p:Point) {
    if(e.pursuit || zoneY(p.y)===zoneY(p.y+FOOT))return p;
    return {x:p.x,y:Math.max(p.y,Math.min(e.y,p.y+FOOT))};
}
export function stepWaves(a: Arena, ms: number, sources?: Enemy[]) {
    return stepTeamWaves(a, ms, [a.player], sources)[0];
}
/** 自身计时与位移每步只结算一次；范围攻击按已锁定的落点分别命中所有玩家。 */
export function stepTeamWaves(
    a: Arena,
    ms: number,
    players: Point[],
    sources?: Enemy[],
    watchers = players,
    members?: readonly (Victim & {level:number})[],
    allowToxin=true,
    down:Point[]=[],
    rings:readonly Point[]=[],
) {
    // 逐个玩家记录结算采用的最大伤害来源。同额时保留先命中者。
    if (sources) sources.length = 0;
    const damage: number[] = players.map(() => 0);
    if (!players.length) return damage;
    let allies = -1;
    for (const p of players)
        if (Math.hypot(p.x - a.player.x, p.y - a.player.y) <= C.party.radius) allies++;
    observers.set(a.waves, watchers);
    schedule(a, ms, Math.max(0, allies));
    const anchor=foot(a.player);
    if(a.world)for(const e of a.enemies)confine(a.world,e,anchor,undefined,rings);
    if (ms === 0) return damage;
    const s=a.waves;
    const team=members??[a];
    if(!allowToxin){
        delete s.pools;
        for(const v of team)v.toxin=null;
        for(const set of [a.enemies,s.waiting??[]])for(const e of set){
            delete e.bottle;
            delete e.toxic;
        }
    }else{
        agePools(s,ms);
        for(const [i,v] of team.entries())
            if(v.toxin||a.wave>=VENOM.wave||s.pools?.length||a.enemies.some(e=>e.toxic))observe(v,players[i],ms);
    }
    const shots = (a.waves.shots ??= []);
    if (shots.length) fly(shots, players, ms, damage, sources,a.world,rings,members);
    const goals =
        a.wave > 1
            ? planPursuit(a.waves, a.enemies, players, ms, a.world, members, a.level)
            : undefined;
    let charging = 0;
    // 预留蓄力中的全部弹道。三发扇形和毒瓶都在同一个上限内。
    let reserved=shots.length+(s.pools?.filter(q=>q.left>VENOM.duration).length??0);
    // 先选等候最久的可见射手，不改变数组和伤害同额顺序。
    const ready:Enemy[]=[];
    for (const e of a.enemies) {
        if (e.retire !== undefined) delete e.retire;
        if (e.via && retiredBridge(e.via.x)) delete e.via;
        if (e.ranged && (e.kind !== 'jelly' || e.elite || e.variant)) {
            delete e.ranged;
            delete e.cast;
        }
        if((e.cast||e.bottle) && e.hp>0){
            charging++;
            reserved+=e.cast&&e.ranged?RANGED[e.ranged].spread.length:1;
        }
        else if(e.hp>0 && e.ranged && !e.toxic && !e.arrival && !e.stun && !e.freezeMs &&
            e.cooldown<=ms && players.some(p=>visible(p,e,-14)&&Math.hypot(p.x-e.x,p.y-e.y)<=RANGED.range)){
            e.aimWait=(e.aimWait??0)+ms;
            ready.push(e);
        }else if(e.aimWait)delete e.aimWait;
    }
    const starts = (a.waves.starts ??= {});
    const active: Record<number, number> = {};
    for (const id in starts) starts[+id] = Math.max(0, starts[+id] - ms);
    for (const e of a.enemies)
        if (e.hp > 0 && e.swing) active[e.swing.target] = (active[e.swing.target] ?? 0) + 1;
    let marks = charging+(s.pools?.filter(p=>p.left>VENOM.duration).length??0);
    ready.sort((a,b)=>b.aimWait!-a.aimWait!||a.id-b.id);
    ready.length=Math.min(ready.length,Math.max(0,RANGED.charging-charging));
    for (const e of a.enemies) if (e.warning && e.hp > 0) marks++;
    for (const e of a.enemies) {
        if (e.hp <= 0) continue;
        constrain(e, e.x, e.y, players, a.world);
        const oldX = e.x,
            oldY = e.y;
        try {
            const k = species(e),
                trait = traitOf(e),
                spec = enemySpec(e);
            let target = 0,
                d = Infinity;
            for (let i = 0; i < players.length; i++) {
                const candidate = players[i];
                if(!reachable(e,candidate) || (e.pursuit && e.pursuit.seat!==(members?.[i]?.combatSeat??i)))continue;
                const dist = Math.hypot(candidate.x - e.x, candidate.y - e.y);
                if (dist < d) {
                    target = i;
                    d = dist;
                }
            }
            if(!Number.isFinite(d))continue;
            const p = players[target];
            if(!e.boss)e.chaseSeat=members?.[target]?.combatSeat??target;
            if (e.strike && (e.strike.left -= ms) <= 0) delete e.strike;
            const slowed = Math.min(ms, e.slowMs ?? 0);
            const frozen = Math.min(ms, e.freezeMs ?? 0);
            if (frozen) e.freezeMs = (e.freezeMs ?? 0) - frozen;
            if (slowed) e.slowMs = (e.slowMs ?? 0) - slowed;
            e.flash = Math.max(0, e.flash - ms);
            e.cooldown = Math.max(0, e.cooldown - ms);
            if (e.basic) e.basic = Math.max(0, e.basic - ms);
            if (e.recovery) e.recovery = Math.max(0, e.recovery - ms);
            if (e.resist) e.resist = Math.max(0, e.resist - ms);
            if(e.bottle){
                const q=e.bottle;
                if(e.stun||frozen||s.phase==='boss')delete e.bottle;
                else if((q.left-=ms)<=0){
                    q.left+=VENOM.flight+VENOM.duration;
                    (s.pools??=[]).push(q);
                    delete e.bottle;
                }
                continue;
            }
            if (e.stun) {
                e.stun = Math.max(0, e.stun - ms);
                if (!e.stun) e.resist = K.immune;
                continue;
            }
            if ((e.stalled ?? 0) > 650) {
                delete e.via;
                e.stalled = 0;
            }
            e.age = (e.age ?? 5000) + ms;
            if (
                !e.warning &&
                e.arrival &&
                (!e.elite || players.some((o) => visible(o, e, 10)))
            ) {
                e.arrival = Math.max(0, e.arrival - ms);
                continue;
            }
            if (!e.warning && e.arrival && e.elite) {
                chase(e, p, d, Math.min(145, spec.speed * 2.8), 30, ms - frozen, a.world);
                continue;
            }
            if (!e.warning && !e.boss) {
                if (e.native && e.age < 1150 && d > 185 && e.hp === e.max) {
                    const t = e.age * 0.003 + e.id;
                    if (a.world)
                        moveActor(
                            a.world,
                            e,
                            ms * 0.013 * Math.cos(t),
                            ms * 0.013 * Math.sin(t),
                        );
                    continue;
                }
            }
            if (trait?.kind === 'shell' && !e.restored && e.hp * 2 <= e.max) {
                e.hp = Math.min(e.max, e.hp + Math.ceil((e.max * trait.heal) / 10000));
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
                    (1 + 0.027 * ((e.bornWave ?? a.wave) - 1)) *
                    (e.elite ? 1.08 : 1),
            );
            const baseAttack = Math.round(
                spec.attack *
                    (1 + 0.04 * ((e.bornWave ?? a.wave) - 1) + 0.11 * Math.sqrt(e.depth)
                     + (e.boss?0:waveBonus(e.bornWave??a.wave)*(e.elite||trait ? .5 : 1))) *
                    (e.elite && !e.boss ? 1.3 : 1),
            );
            const heavy =
                !trait && !e.affix && !e.elite && !e.boss && !e.ranged
                    ? k === 'jelly' && a.wave >= K.bounce.wave
                        ? K.bounce
                        : k === 'shell' && a.wave >= K.crush.wave
                          ? K.crush
                          : undefined
                    : undefined;
            const attack = heavy ? Math.round((baseAttack * heavy.power) / 10000) : baseAttack;
            const basic =
                k === 'ram'
                    ? K.ram
                    : k === 'spark'
                      ? K.spark
                      : k === 'shell'
                        ? K.shell
                        : K.light;
            const reach = body(e) + K.hero + K.reach;
            if (e.swing) {
                const swing = e.swing;
                if ((swing.left -= ms - frozen) <= 0) {
                    delete e.swing;
                    e.recovery = K.recovery;
                    const i = players.findIndex(
                        (_, j) => (members?.[j]?.combatSeat ?? j) === swing.target,
                    );
                    if (i < 0||!reachable(e,players[i])) continue;
                    const q = contactPoint(e,players[i]),
                        dx = q.x - e.x,
                        dy = q.y - e.y;
                    e.strike = {
                        x: e.x + reach * Math.cos(swing.angle),
                        y: e.y + reach * Math.sin(swing.angle),
                        type: 'touch',
                        left: 240,
                    };
                    if (
                        Math.hypot(dx, dy) > reach + 1e-6 ||
                        Math.cos(Math.atan2(dy, dx) - swing.angle) < Math.cos(K.halfArc)
                    )
                        continue;
                    if (a.world) {
                        let clear = true;
                        for (let j = 1; j < 12; j++)
                            if (
                                !isWalkable(a.world, {
                                    x: e.x + (dx * j) / 12,
                                    y: e.y + (dy * j) / 12,
                                })
                            ) {
                                clear = false;
                                break;
                            }
                        if (!clear) continue;
                    }
                    e.strike.x = q.x;
                    e.strike.y = q.y;
                    const value = Math.round((baseAttack * basic.power) / 10000);
                    if (value > damage[i]) {
                        damage[i] = value;
                        if (sources) sources[i] = e;
                    }
                }
                continue;
            }
            const goal=goals?.get(e);
            const lane=goal?.role==='queue'&&goal.target===p&&!e.strike?goal:undefined;
            if (e.ranged) {
                const shot = RANGED[e.ranged];
                const seen = visible(p, e, -14);
                if(e.toxic && allowToxin && !e.cast){
                    if(!e.cooldown && !frozen && charging<RANGED.charging && marks<C.warningLimit &&
                        reserved<RANGED.cap &&
                        lockBottle(e,s,a.enemies,a.world,players,team,visible,down)){
                        charging++;marks++;reserved++;continue;
                    }
                    if(!e.cooldown)e.cooldown=250;
                    if(d<95 && d>0)
                        chase(e,{x:2*e.x-p.x,y:2*e.y-p.y},d,speed,0,ms-frozen,a.world,true);
                    else if(lane)chase(e,lane,Math.hypot(lane.x-e.x,lane.y-e.y),speed,5,ms-frozen,a.world,true);
                    else if(d>RANGED.range||!seen||d>174)
                        chase(e,p,d,d>RANGED.range?Math.min(155,speed*2.9):speed,seen?153:26,ms-frozen,a.world);
                    continue;
                }
                if (e.cast) {
                    if (!seen) {
                        delete e.cast;
                    } else if ((e.cast.left -= ms - frozen) <= 0) {
                        release(shots, e, e.cast.angle, attack);
                        delete e.cast;
                        e.cooldown = shot.interval;
                    }
                    continue;
                }
                if (
                    (ready.includes(e)||e.toxic) && seen &&
                    d <= RANGED.range &&
                    !e.cooldown &&
                    !frozen &&
                    charging < RANGED.charging &&
                    marks < C.warningLimit &&
                    reserved + shot.spread.length <= RANGED.cap
                ) {
                    reserved+=shot.spread.length;
                    delete e.aimWait;
                    e.cast = { angle: Math.atan2(p.y - e.y, p.x - e.x), left: shot.cast };
                    charging++;
                    marks++;
                    continue;
                }
                if(lane)chase(e,lane,Math.hypot(lane.x-e.x,lane.y-e.y),speed,5,ms-frozen,a.world,true);
                else chase(
                    e,
                    p,
                    d,
                    d > RANGED.range ? Math.min(155, speed * 2.9) : speed,
                    seen ? RANGED.stop : 26,
                    ms - frozen - (Math.max(0, slowed - frozen) * SKILLS.slowRate) / 10000,
                    a.world,
                );
                continue;
            }
            if (e.boss) enterRage(e);
            if (e.warning) {
                const mark = resolve(e, ms, players, a.world);
                if (mark) {
                    if (!e.boss && !e.followUp) e.recovery = K.recovery;
                    const at = mark.type === 'dash' ? e : mark;
                    e.strike = {
                        x: at.x,
                        y: at.y,
                        type: mark.type,
                        radius: mark.radius,
                        heading: mark.heading,
                        left: 240,
                        extras: mark.extras,
                        powered: mark.powered,
                    };
                    for (let i = 0; i < players.length; i++) {
                        if (attack > damage[i] && reachable(e,players[i])&&(!a.world||!blockedLine(a.world,e,foot(players[i]),rings))&& inWarning(e, players[i], mark)) {
                            damage[i] = attack;
                            if (sources) sources[i] = e;
                        }
                    }
                }
                continue;
            }

            const special =
                e.affix && e.elite && !e.boss && !trait && Object.hasOwn(ELITES.moves, e.affix)
                    ? ELITES.moves[e.affix]
                    : null;
            const pattern =
                (heavy
                    ? { ...heavy, range: heavy.radius, type: 'slam' as const }
                    : undefined) ??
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
                !frozen &&
                !e.recovery &&
                d <= pattern.range &&
                (!('min' in pattern) || (d >= pattern.min && !e.via &&
                    (!a.world || (!nearCrossing(a.world.seed, e.x, e.y, pattern.radius) &&
                        !nearCrossing(a.world.seed, p.x, p.y + FOOT) &&
                        !nearCrossing(a.world.seed, p.x, p.y) &&
                        bridgeTarget(a.world, e, p) === p)))) &&
                !e.cooldown &&
                marks < C.warningLimit
            ) {
                e.warning = {
                    x: heavy || trait?.kind === 'jelly' ? e.x : p.x,
                    y: heavy || trait?.kind === 'jelly' ? e.y : p.y,
                    total: pattern.warning,
                    left: pattern.warning,
                    radius: pattern.radius + (e.enraged ? C.rage.radiusBonus : 0),
                    type: pattern.type,
                };
                if (pattern.type === 'sweep' || pattern.type === 'ring') {
                    e.warning.x = e.x;
                    e.warning.y = e.y;
                    if (pattern.type === 'sweep')
                        e.warning.heading = Math.atan2(p.y - e.y, p.x - e.x);
                }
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
            const stop = Math.max(body(e) + K.hero, k === 'spark' ? 110 : e.boss ? 45 : 26);
            const aim=lane&&d>reach?lane:
                goal?.target===p && goal.role!=='queue' && d>40 && !e.via && !e.stalled && !e.strike ?goal:p;
            chase(
                e,
                aim,
                aim === p ? d : Math.hypot(aim.x - e.x, aim.y - e.y),
                d > 155 ? Math.min(155, speed * 2.9) : speed,
                aim === p ? stop : 0,
                ms - frozen - (Math.max(0, slowed - frozen) * SKILLS.slowRate) / 10000,
                a.world,aim===lane,
            );
            const id = members?.[target]?.combatSeat ?? target;
            const hit = contactPoint(e,p);
            if (
                !e.boss &&
                !e.followUp &&
                !e.basic &&
                !e.recovery &&
                !frozen &&
                !starts[id] &&
                (active[id] ?? 0) < K.simultaneous &&
                Math.hypot(e.x - hit.x, e.y - hit.y) <= reach
            ) {
                e.swing = {
                    target: id,
                    angle: Math.atan2(hit.y - e.y, hit.x - e.x),
                    left: basic.wind,
                    total: basic.wind,
                };
                e.basic = basic.delay;
                starts[id] = K.gap;
                active[id] = (active[id] ?? 0) + 1;
            }
        } finally {
            constrain(e, oldX, oldY, players, a.world);
            if(a.world){
                const prev={x:oldX,y:oldY};
                if(Math.hypot(e.x-oldX,e.y-oldY)>12&&blockedLine(a.world,prev,e,rings)){e.x=oldX;e.y=oldY;}
                confine(a.world,e,anchor,prev,rings);
            }
        }
    }
    for (let i = a.enemies.length - 1; i >= 0; i--) {
        const e = a.enemies[i];
        // 与换波无关，只有持续远离所有观察者才回收普通怪。
        if (
            !e.boss &&
            !e.elite &&
            !e.warning &&
            !e.strike &&
            (e.age ?? 0) > C.pursuit.minAgeMs &&
            watchers.every(
                (p) =>
                    !visible(p, e, 100) &&
                    (p.x - e.x) ** 2 + (p.y - e.y) ** 2 > C.pursuit.distance ** 2,
            )
        ) {
            e.unseenMs = (e.unseenMs ?? 0) + ms;
            if (e.unseenMs > C.pursuit.unseenMs) a.enemies.splice(i, 1);
        } else if (e.unseenMs) e.unseenMs = 0;
    }
    spreadSwarm(a.enemies, ms, a.world, players);
    if(a.world)for(const e of a.enemies)confine(a.world,e,anchor,undefined,rings);
    return damage;
}
