import type { Recipe } from './skillValues.ts';
import { Battle } from './battle.ts';
import { RULES } from '../configs/battle.ts';
import { SKILLS, type BaseJob, type Career } from '../configs/skills.ts';

const DUMMIES = [
    [80, 0],
    [146, 0],
    [103, 65],
    [0, 140],
    [0, -130],
    [-140, 0],
    [-128, 103],
    [134, -104],
    [-188, -88],
];
// 合招练习时分开靶位，让贯穿方向、导雷目标和冰火交叠都能逐个看清。
const SWORD_TARGETS = [
    [134, -71],
    [-156, -97],
    [-124, 123],
    [136, 115],
    [46, -132],
    [131, -134],
];
const FIELD_TARGETS = [
    [79, -71],
    [147, -61],
    [103, -137],
    [-104, -113],
    [-105, 30],
    [188, 30],
];
const CLUSTER=[[80,-42],[124,-71],[105,-111],[122,53],[-100,-42],[-116,65]];
const SINGLE=[[83,-45]];
export type PracticeScene = 'cluster' | 'boss';
export function practiceTip(r:Recipe,boss:boolean,jumps:number) {
    if(r.icon==='volta')return boss?'没有其他目标，月轮命中但不导雷':jumps?'向附近目标传导 '+jumps+' 次':r.effect;
    if(r.icon==='glacier'&&boss)return '首领免疫减速，保留原技能伤害';
    return r.effect;
}
const STILL = { x: 0, y: 0 };

// 固定靶位，剑士普攻展示三斩，其余单次施法。只推进角色和技能，跳过刷怪、掉落与世界结算。
export class SkillTrial {
    battle: Battle;
    hits = 0;
    extraHits = 0;
    damage = 0;
    healed = 0;
    readonly skill: number;
    readonly tier: number;
    private readonly careerTrial: boolean;
    private readonly targets: number[][];
    constructor(
        job: BaseJob,
        skill: number,
        tier: number,
        career?: Career,
        awaken = false,
        fusion?: Recipe,
        previewRank?: number,
        scene?: PracticeScene,
    ) {
        this.careerTrial = !!career;
        this.skill = skill;
        this.tier = tier;
        const b = (this.battle = Battle.practice(job, skill, fusion));
        const rank =
            previewRank ??
            (fusion
                ? SKILLS.fusion.thresholds[tier]
                : tier === 0
                  ? 1
                  : RULES.evolution);
        if (fusion?.source === 8) b.frost = rank;
        else if (fusion) b.ranks[fusion.source] = rank;
        if (skill === 2)
            b.ranks[2] = previewRank ?? [0, 1, RULES.evolution][tier];
        else if (skill === 8) b.frost = rank;
        else if (skill === 3) b.extras[0] = rank;
        else b.ranks[skill] = rank;
        const combo = SKILLS.combos.find((c) => c.active === skill);
        if (!previewRank && !fusion && combo && tier === 2)
            b.extras[combo.passive - 3] = 1;
        if (career) {
            b.level = RULES.awakenAt;
            b.promote(career);
            if (b.job !== career || skill !== 2) throw Error('演示职业不匹配');
            b.energy = RULES.chargeMax;
            if (awaken) b.awaken();
        }
        b.started = true;
        b.hp = b.maxHealth - 10;
        this.targets = !fusion
            ? DUMMIES
            : scene ? scene==='boss'?SINGLE:CLUSTER
            : skill === 3
              ? SWORD_TARGETS
              : FIELD_TARGETS;
        b.enemies = this.targets.map(([dx, dy], i) => ({
            ...b.enemies[0],
            kind: fusion&&scene==='boss'?'elder':'jelly',
            elite: false,
            boss: !!fusion&&scene==='boss',
            id: i + 1,
            x: b.player.x + dx,
            y: b.player.y + dy,
            hp: 9999,
            max: 9999,
        }));
    }
    tick() {
        const b = this.battle;
        for (let i = 0; i < b.enemies.length; i++) {
            const e = b.enemies[i];
            e.x = b.player.x + this.targets[i][0];
            e.y = b.player.y + this.targets[i][1];
            if (e.slowMs) e.slowMs = Math.max(0, e.slowMs - 20);
            e.flash = Math.max(0, e.flash - 20);
        }
        b.advanceActor(20, STILL);
        const combo = this.skill === 2 && !b.isMage;
        const interval =
            RULES.attackDelay * (b.ranks[2] >= RULES.evolution ? 0.86 : 1);
        const duration =
            this.skill === 3 && b.frost
                ? 1100
                : this.skill === 1 && b.ranks[0]
                  ? 320
                  : this.skill === 3 && (b.ranks[0] || b.ranks[1])
                    ? 620
                    : this.skill === 8
                      ? SKILLS.ice.interval * (SKILLS.ice.hits - 1)
                      : this.skill === 2
                        ? RULES.windup +
                          (combo ? 40 * Math.ceil(interval / 20) : 0)
                        : 0;
        if (
            this.careerTrial
                ? b.timer <= RULES.rageTime
                : b.timer <= 20 + Math.ceil(duration / 20) * 20
        )
            b.act();
        for (const f of b.effects) {
            if (f.time) continue;
            if (f.kind === 'hit') {
                this.hits++;
                if((f.sourceSkill??0)>=10)this.extraHits++;
                this.damage += f.amount;
            }
            this.healed += f.heal ?? 0;
        }
        return b.timer >= (this.careerTrial ? RULES.rageTime : duration) + 1000;
    }
}
