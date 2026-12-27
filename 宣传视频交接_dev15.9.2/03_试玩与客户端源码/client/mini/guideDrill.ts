import { Battle } from '../../shared/battle.ts';
import { stepWaves, type Enemy } from '../../shared/waves.ts';
import { WAVES } from '../../configs/waves.ts';
import { ELITES } from '../../configs/elites.ts';
import type { BaseJob } from '../../configs/skills.ts';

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
    constructor(job: BaseJob, elite: boolean, index: number) {
        this.job = job;
        this.index = index;
        this.elite = elite;
        const kind = WAVES.leaders[index];
        const move = ELITES.moves[ELITES.rotation[index]];
        this.name = elite ? move.name : WAVES.monsters[kind].name;
        this.duration = elite ? move.warning : WAVES.attacks[kind].warning;
        this.direction =
            elite && index === 1 ? '向右离开两个落点' : '向上移出红圈';
        this.battle = this.spawn();
        this.initial = { ...this.battle.player };
    }
    private spawn() {
        const b = new Battle(this.job, 2026);
        b.started = true;
        b.waves.wave = b.wave = 1;
        b.waves.phase = this.elite ? 'fight' : 'boss';
        b.waves.batch = 100;
        const kind = this.elite
            ? (['jelly', 'guard', 'sprinter'] as const)[this.index]
            : WAVES.leaders[this.index];
        const enemy: Enemy = {
            id: 1,
            x: b.player.x - 132,
            y: b.player.y,
            kind,
            boss: !this.elite,
            elite: this.elite,
            affix: this.elite ? ELITES.rotation[this.index] : undefined,
            hp: 100,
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
    get elapsed() {
        return this.battle.timer;
    }
    get resolved() {
        return this.elapsed >= this.duration;
    }
    replay() {
        this.battle = this.spawn();
        this.dodging = false;
        this.hit = false;
        this.playing = true;
        this.last = undefined;
        this.debt = 0;
    }
    suspend() {
        this.last = undefined;
    }
    update(now: number) {
        if (!this.playing) return;
        this.debt += Math.max(0, Math.min(100, now - (this.last ?? now)));
        this.last = now;
        while (this.debt >= STEP && this.playing) {
            this.debt -= STEP;
            const b = this.battle;
            if (this.elapsed >= this.duration + HOLD) {
                if (this.dodging) {
                    this.playing = false;
                    break;
                }
                this.dodging = true;
                this.hit = false;
                this.battle = this.spawn();
                continue;
            }
            const moving =
                this.dodging && this.elapsed >= 220 && this.elapsed < 870;
            b.advanceActor(
                STEP,
                moving
                    ? this.elite && this.index === 1
                        ? EAST
                        : NORTH
                    : STILL,
            );
            const damage = stepWaves(b, STEP);
            if (damage) {
                this.hit = true;
                b.takeHit(damage);
            }
        }
    }
}
