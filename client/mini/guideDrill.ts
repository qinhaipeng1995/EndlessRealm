import { Battle } from '../../shared/battle.ts';
import { stepWaves, type Enemy } from '../../shared/waves.ts';
import { WAVES } from '../../configs/waves.ts';
import { ELITES } from '../../configs/elites.ts';
import type { BaseJob } from '../../configs/skills.ts';
import { escapeRay } from './bossEscape.ts';
import { MINI } from '../../configs/mini.ts';
import { RANGED } from '../../configs/ranged.ts';
import type { Shooter } from '../../shared/enemyProjectiles.ts';

const STILL = { x: 0, y: 0 },
    NORTH = { x: 0, y: -1 },
    EAST = { x: 1, y: 0 };
const STEP = 20;
const HOLD = 650;

// 隔离的单次攻击。仅推进移动、预警和承伤，不调用自动攻击、掉落或存档。
export class GuideDrill {
    battle: Battle;
    readonly job: BaseJob;
    readonly index: number;
    readonly elite: boolean;
    readonly name: string;
    readonly duration: number;
    readonly direction: string;
    readonly initial: { x: number; y: number };
    dodging = false;
    playing = true;
    hit = false;
    private last?: number;
    private debt = 0;
    readonly rage: boolean;
    private readonly path: typeof STILL;
    manual = false;
    private pointer?: number;
    private origin = { x: 0, y: 0 };
    readonly input = { x: 0, y: 0 };
    target?: Enemy['warning'];
    readonly trail: Float32Array;
    samples = 0;
    feedback = '';
    readonly shooter?: Shooter;
    private finishAt?: number;
    fired = false;
    readonly launch: { x: number; y: number; angle: number };
    get held() {
        return this.pointer !== undefined;
    }
    get ready() {
        return this.manual && !this.playing && !this.resolved;
    }
    begin(id: number, x: number, y: number) {
        if (!this.manual || this.held || this.resolved) return;
        this.pointer = id;
        this.origin.x = x;
        this.origin.y = y;
        this.playing = true;
    }
    move(id: number, x: number, y: number) {
        if (id !== this.pointer || this.resolved) return;
        const dx = x - this.origin.x,
            dy = y - this.origin.y;
        const scale = Math.max(MINI.stickRadius, Math.hypot(dx, dy));
        this.input.x = dx / scale;
        this.input.y = dy / scale;
    }
    release(id?: number) {
        if (id !== undefined && id !== this.pointer) return;
        this.pointer = undefined;
        this.input.x = this.input.y = 0;
    }
    constructor(
        job: BaseJob,
        elite: boolean,
        index: number,
        rage = false,
        shooter?: Shooter,
    ) {
        this.shooter = shooter;
        this.rage = !shooter && !elite && rage;
        this.job = job;
        this.index = index;
        this.elite = elite;
        const kind = WAVES.leaders[index];
        const move = ELITES.moves[ELITES.guide[index]];
        this.name = shooter
            ? RANGED[shooter].name
            : elite
              ? move.name
              : WAVES.monsters[kind].name;
        this.duration = shooter
            ? RANGED[shooter].cast + RANGED.duration
            : elite
              ? move.warning
              : WAVES.attacks[kind].warning;
        this.trail = new Float32Array(
            2 * (1 + Math.ceil(this.duration / STEP)),
        );
        this.battle = this.spawn();
        const attacker = this.battle.enemies[0];
        this.launch = {
            x: attacker.x,
            y: attacker.y,
            angle: attacker.cast?.angle ?? 0,
        };
        // 首领可有多个安全出口，演示必须沿战斗层给出的箭头移动。
        const twin = elite && ELITES.guide[index] === 'twin';
        this.path = escapeRay(this.battle) ?? (twin || (elite && move.type === 'ring') ? EAST : NORTH);
        this.direction = shooter
            ? shooter === 'bean'
                ? '横向移出种子的飞行路线'
                : '避开中线，留意两侧月牙'
            : elite
              ? move.type === 'sweep' ? '向上侧移，越过红扇边缘'
                : move.type === 'ring' ? '贴近或退到圈外'
                : twin
                  ? '向右离开两个落点'
                  : '向上移出红圈'
              : kind === 'queen'
                ? '沿箭头斜走，穿过星落间隙'
                : '沿青色箭头移出红圈';
        this.initial = { ...this.battle.player };
    }
    private spawn() {
        const b = new Battle(this.job, 2026);
        b.started = true;
        b.noDebuff = true;
        // 整体下移，让教学靶脱离晨曦营地安全圈，保留与玩家的相对距离。
        b.player.y += 48;
        b.waves.wave = b.wave = 1;
        b.waves.phase = this.elite || this.shooter ? 'fight' : 'boss';
        b.waves.batch = 100;
        const kind = this.shooter
            ? 'jelly'
            : this.elite
              ? (['shell', 'guard', 'sprinter', 'guard', 'shell'] as const)[this.index]
              : WAVES.leaders[this.index];
        const enemy: Enemy = {
            id: 1,
            x: b.player.x - (this.elite && this.index >= 3 ? 88 : 132),
            y: b.player.y,
            kind,
            boss: !this.elite && !this.shooter,
            ranged: this.shooter,
            elite: this.elite,
            affix: this.elite ? ELITES.guide[this.index] : undefined,
            hp: this.rage ? Math.floor(WAVES.rage.hpThreshold / 100) : 100,
            max: 100,
            depth: 0,
            flash: 0,
            cooldown: 0,
        };
        b.enemies = [enemy];
        b.facing = -1;
        stepWaves(b, 1);
        return b;
    }
    get flightMs() {
        return this.shooter
            ? Math.max(
                  0,
                  Math.min(
                      RANGED.duration,
                      (this.finishAt ?? this.elapsed) -
                          RANGED[this.shooter].cast,
                  ),
              )
            : 0;
    }
    get elapsed() {
        return this.battle.timer;
    }
    get resolved() {
        return this.finishAt !== undefined || this.elapsed >= this.duration;
    }
    replay(manual = false) {
        this.release();
        this.manual = manual;
        this.battle = this.spawn();
        this.target = this.battle.enemies[0].warning;
        this.samples = 0;
        if (manual) this.record();
        this.feedback = '';
        this.finishAt = undefined;
        this.fired = false;
        this.dodging = false;
        this.hit = false;
        this.playing = !manual;
        this.last = undefined;
        this.debt = 0;
    }
    private record() {
        const at = 2 * this.samples;
        const p = this.battle.player;
        if (
            at &&
            this.trail[at - 2] === Math.fround(p.x) &&
            this.trail[at - 1] === Math.fround(p.y)
        )
            return;
        this.trail[at] = p.x;
        this.trail[at + 1] = p.y;
        this.samples++;
    }
    suspend() {
        this.release();
        this.last = undefined;
        if (this.manual && !this.resolved) this.playing = false;
    }
    update(now: number) {
        if (!this.playing) return;
        this.debt += Math.max(0, Math.min(100, now - (this.last ?? now)));
        this.last = now;
        while (this.debt >= STEP && this.playing) {
            this.debt -= STEP;
            const b = this.battle;
            if (this.elapsed >= (this.finishAt ?? this.duration) + HOLD) {
                if (this.dodging || this.manual) {
                    this.playing = false;
                    break;
                }
                this.dodging = true;
                this.hit = false;
                this.finishAt = undefined;
                this.fired = false;
                this.battle = this.spawn();
                continue;
            }
            const moving =
                this.dodging && this.elapsed >= 220 && this.elapsed < 870;
            b.advanceActor(
                STEP,
                this.manual ? this.input : moving ? this.path : STILL,
            );
            if (this.manual && !this.feedback) this.record();
            // 首次命中或整轮飞行结束后保留结算画面，防止第二轮蓄力混入。
            if (this.shooter && this.finishAt !== undefined) continue;
            const damage = stepWaves(b, STEP);
            if (this.shooter) {
                const flying = !!b.waves.shots?.length;
                this.fired ||= flying;
                if (damage || (!b.enemies[0]?.cast && !flying))
                    this.finishAt = this.elapsed;
            }
            if (damage) {
                this.hit = true;
                b.takeHit(damage);
            }
            if (this.manual && this.resolved && !this.feedback) {
                this.release();
                const mark = this.target;
                const secondary =
                    mark &&
                    Math.hypot(b.player.x - mark.x, b.player.y - mark.y) >
                        mark.radius;
                this.feedback = this.shooter
                    ? this.hit
                        ? this.direction
                        : this.fired
                          ? '白线是你的路线，已避开飞行弹'
                          : '离开视野，怪物停止蓄力'
                    : !this.hit
                      ? '白线是你的路线，终点已脱险'
                      : secondary
                        ? '走进了相邻红圈，试试斜移'
                        : this.direction;
            }
        }
    }
}
