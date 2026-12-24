import { type Recipe } from '../../shared/skillValues.ts';
import { STAGES } from '../fusionInfo.ts';
import { SkillTrial, practiceTip } from '../../shared/skillTrial.ts';
import { SKILLS, type BaseJob, type Career } from '../../configs/skills.ts';
import { RULES } from '../../configs/battle.ts';
import { info, skillLine, jobHint } from '../skillInfo.ts';
import { drawField } from './field.ts';
import { icon } from './icon.ts';
import { pill, label } from './hud.ts';

const SLOTS = [2, ...SKILLS.automatic];
const INK = '#164359',
    TEAL = '#087d79',
    WHITE = '#fcfffa';

export class SkillDemo {
    private trial: SkillTrial;
    get previewJob() { return this.trial.battle.job; }
    private last?: number;
    private debt = 0;
    private slow = true;
    playing = true;
    private awake = true;
    private readonly branches: Career[];
    private readonly job: BaseJob;
    private career?: Career;
    private fusion?: Recipe;
    private rank?: number;
    private boss = false;
    constructor(job: BaseJob, skill: number, career?: Career, fusion?: Recipe) {
        this.job = job;
        this.career = career;
        this.fusion = fusion;
        this.trial = new SkillTrial(job, skill, 2, career, this.awake, fusion,undefined,'cluster');
        this.branches = this.trial.battle.branches;
        if (career) this.slow = false;
    }
    private replay(skill = this.trial.skill, tier = this.trial.tier) {
        this.trial = new SkillTrial(
            this.job,
            skill,
            tier,
            this.career,
            this.awake,
            this.fusion,
            this.rank,
            this.boss?'boss':'cluster',
        );
        this.debt = 0;
        this.last = undefined;
        this.playing = true;
    }
    update(now: number) {
        if (!this.playing) return;
        this.debt +=
            Math.max(0, Math.min(100, now - (this.last ?? now))) *
            (this.slow ? 0.5 : 1);
        this.last = now;
        while (this.debt >= 20) {
            this.debt -= 20;
            if (this.trial.tick()) {
                this.replay();
                break;
            }
        }
    }
    touch(x: number, y: number) {
        if (Math.abs(x - 348) <= 23 && Math.abs(y - 35) <= 23) return 'close';
        if(this.fusion&&y>=141&&y<189&&x>=23&&x<=367){
            this.boss=x>=195;
            this.replay();
            return;
        }
        if (this.career && x >= 24 && x <= 366 && Math.abs(x - 195) > 4) {
            if (Math.abs(y - 100) <= 36) {
                this.career = this.branches[x < 195 ? 0 : 1];
                this.replay();
                return;
            }
            if (Math.abs(y - 506) <= 22) {
                this.awake = x > 195;
                this.replay();
                return;
            }
        }
        if (this.fusion && y >= 63 && y <= 136 && x >= 24 && x <= 366) {
            const id = Math.min(5, Math.floor((x - 24) / 57));
            this.fusion = SKILLS.fusion.recipes[id];
            this.replay(this.fusion.carrier);
            return;
        }
        if (
            !this.career &&
            !this.fusion &&
            y >= 539 &&
            y <= 581 &&
            x >= 25 &&
            x < 365
        ) {
            this.rank = 1 + Math.floor((x - 25) / 68);
            this.replay(this.trial.skill, 1);
            return;
        }
        if (!this.career && !this.fusion)
            for (const [i, id] of SLOTS.entries()) {
                if (
                    Math.abs(x - 57 - 69 * i) <= 32 &&
                    Math.abs(y - 100) <= 36
                ) {
                    this.rank = undefined;
                    this.replay(id);
                }
            }
        for (let i = 0; i < 3; i++) {
            if (Math.abs(x - 82 - 113 * i) > 54) continue;
            if (!this.career && Math.abs(y - 506) <= 22) {
                this.rank = undefined;
                this.replay(this.trial.skill, i);
            }
            if (Math.abs(y - 614) <= 22) {
                if (!i) this.replay();
                else if (i === 1) this.slow = !this.slow;
                else {
                    this.playing = !this.playing;
                    this.last = undefined;
                }
            }
        }
    }
    draw(
        g: CanvasRenderingContext2D,
        images: Record<string, HTMLImageElement>,
        online: boolean,
    ) {
        const { battle: b, skill, tier, damage, hits, healed } = this.trial;
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#163e50';
        g.fillRect(-1000, -1000, 2390, 2693);
        pill(g, 10, 6, 370, 681, 26, '#e0f5ee');
        label(g, this.career ? '职业试招' : '技能演示', 87, 35, 22, INK);
        label(
            g,
            online ? '组队战斗仍在继续' : '独立试炼 · 不消耗技能点',
            231,
            35,
            13,
            online ? '#b54732' : TEAL,
            178,
        );
        pill(g, 327, 14, 42, 42, 15, WHITE);
        label(g, '×', 348, 35, 24, INK);
        if (this.career) {
            this.branches.forEach((branch, i) => {
                const x = 108 + 174 * i,
                    selected = this.career === branch;
                pill(g, x - 83, 63, 166, 73, 16, selected ? TEAL : WHITE);
                label(g, branch, x, 86, 18, selected ? WHITE : INK);
                label(
                    g,
                    SKILLS.branches[branch][1],
                    x,
                    115,
                    14,
                    selected ? '#ffebaa' : TEAL,
                );
                const state = Boolean(i) === this.awake;
                pill(g, x - 83, 484, 166, 44, 14, state ? TEAL : WHITE);
                label(g, i ? '觉醒' : '常态', x, 506, 16, state ? WHITE : INK);
            });
        } else if (this.fusion) {
            for (const [i, recipe] of SKILLS.fusion.recipes.entries()) {
                const x = 52 + 57 * i,
                    active = recipe === this.fusion;
                pill(g, x - 26, 63, 52, 73, 13, active ? TEAL : WHITE);
                icon(g, images.gear, recipe.icon, x, 87, 38);
                label(g, recipe.name, x, 119, 12, active ? WHITE : INK, 49);
            }
        } else
            SLOTS.forEach((id, i) => {
                const [name, , , asset] = info(b, id),
                    x = 57 + 69 * i,
                    active = id === skill;
                pill(g, x - 32, 63, 64, 73, 15, active ? TEAL : WHITE);
                icon(g, images.gear, asset, x, 87, 40);
                label(g, name, x, 120, 13, active ? WHITE : INK, 59);
            });
        g.save();
        if(this.fusion){
            pill(g,23,141,344,48,15,'#c4e5db');
            for(let i=0;i<2;i++){
                const on=Boolean(i)===this.boss;
                if(on)pill(g,26+170*i,144,168,42,13,TEAL);
                label(g,i?'单个首领':'密集小怪',110+170*i,165,16,on?WHITE:INK);
            }
            pill(g,24,196,342,278,18,INK);
        }else pill(g, 24, 145, 342, 325, 19, INK);
        g.clip();
        if (this.fusion) {
            g.translate(179,345);
            g.scale(.94,.94);
        } else {
            g.translate(195, 307);
            g.scale(0.665, 0.665);
        }
        g.translate(-195, -345);
        drawField(g, b, images, b.timer);
        g.restore();
        pill(g, 39, 428, 312, 32, 16, 'rgba(10,48,56,.86)');
        label(
            g,
            this.fusion?'本轮命中 '+hits+' 次　　总伤害 '+damage:'命中 ' + hits + ' 次     伤害 ' + damage + '     回复 ' + healed,
            195,
            444,
            15,
            WHITE,
        );
        const lv = 'Lv.' + RULES.evolution;
        const tiers = this.fusion
            ? STAGES.slice(1)
            : skill === 2
              ? ['基础', 'Lv.1', lv]
              : ['Lv.1', lv, '组合进化'];
        const controls = [
            '重播',
            this.slow ? '0.5 倍速' : '1 倍速',
            this.playing ? '暂停' : '继续',
        ];
        for (let i = 0; i < 3; i++) {
            const x = 82 + i * 113;
            if (!this.career) {
                pill(
                    g,
                    x - 53,
                    484,
                    106,
                    44,
                    14,
                    !this.rank && i === tier ? TEAL : WHITE,
                );
                label(
                    g,
                    tiers[i],
                    x,
                    506,
                    16,
                    !this.rank && i === tier ? WHITE : INK,
                );
            }
            pill(g, x - 53, 592, 106, 44, 14, WHITE);
            label(g, controls[i], x, 614, 16, TEAL);
        }
        if (this.career) {
            const left = Math.max(0, RULES.rageTime - b.timer);
            const title = this.awake
                ? SKILLS.branches[this.career][1]
                : '常态攻击';
            label(
                g,
                title +
                    ' · ' +
                    (left ? (left / 1000).toFixed(1) + ' 秒' : '本轮结束'),
                195,
                550,
                17,
                INK,
            );
            label(g, SKILLS.branches[this.career][0], 195, 574, 14, TEAL, 332);
            label(
                g,
                '同一组固定靶 · 数据仅供比较 · 不消耗角色能量',
                195,
                661,
                13,
                INK,
                330,
            );
            g.restore();
            return;
        }
        if (this.fusion) {
            const r = this.fusion,
                n = SKILLS.fusion.thresholds[tier];
            label(g, r.name + ' · ' + tiers[tier], 195, 550, 17, INK);
            label(
                g,
                info(b, r.source)[0] +
                    ' ' +
                    n +
                    ' 级 ＋ ' +
                    info(b, r.carrier)[0] +
                    ' ' +
                    n +
                    ' 级',
                195,
                661,
                14,
                TEAL,
            );
            label(
                g,
                practiceTip(r,this.boss,this.trial.extraHits),
                195,
                574,
                14,
                TEAL,
                330,
            );
            g.restore();
            return;
        }
        for (let i = 1; i <= 5; i++) {
            const x = 59 + (i - 1) * 68;
            pill(g, x - 31, 538, 62, 43, 13, this.rank === i ? TEAL : WHITE);
            label(g, i + ' 级', x, 559, 15, this.rank === i ? WHITE : INK);
        }
        const [name, evo] = info(b, skill);
        const title = this.rank
            ? name + ' · ' + this.rank + ' 级'
            : tier === 2
              ? evo
              : name + ' · ' + tiers[tier];
        label(
            g,
            title + '　' + skillLine(b, skill, b.skills[skill]),
            195,
            659,
            13,
            INK,
            334,
        );
        g.restore();
    }
}
