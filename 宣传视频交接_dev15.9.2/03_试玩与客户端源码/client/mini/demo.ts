import { SkillTrial } from '../../shared/skillTrial.ts';
import { SKILLS, type BaseJob } from '../../configs/skills.ts';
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
    private last?: number;
    private debt = 0;
    private slow = true;
    playing = true;
    constructor(
        private job: BaseJob,
        skill: number,
    ) {
        this.trial = new SkillTrial(job, skill, 2);
    }
    private replay(skill = this.trial.skill, tier = this.trial.tier) {
        this.trial = new SkillTrial(this.job, skill, tier);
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
        for (const [i, id] of SLOTS.entries()) {
            if (Math.abs(x - 57 - 69 * i) <= 32 && Math.abs(y - 100) <= 36)
                this.replay(id);
        }
        for (let i = 0; i < 3; i++) {
            if (Math.abs(x - 82 - 113 * i) > 54) continue;
            if (Math.abs(y - 506) <= 22) this.replay(this.trial.skill, i);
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
        label(g, '技能演示', 87, 35, 22, INK);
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
        SLOTS.forEach((id, i) => {
            const [name, , , asset] = info(b, id),
                x = 57 + 69 * i,
                active = id === skill;
            pill(g, x - 32, 63, 64, 73, 15, active ? TEAL : WHITE);
            icon(g, images.gear, asset, x, 87, 40);
            label(g, name, x, 120, 13, active ? WHITE : INK, 59);
        });
        g.save();
        pill(g, 24, 145, 342, 325, 19, INK);
        g.clip();
        g.translate(195, 307);
        g.scale(0.665, 0.665);
        g.translate(-195, -345);
        drawField(g, b, images, b.timer);
        g.restore();
        pill(g, 39, 428, 312, 32, 16, 'rgba(10,48,56,.86)');
        label(
            g,
            '命中 ' + hits + ' 次     伤害 ' + damage + '     回复 ' + healed,
            195,
            444,
            15,
            WHITE,
        );
        const lv = 'Lv.' + RULES.evolution;
        const tiers =
            skill === 2 ? ['基础', 'Lv.1', lv] : ['Lv.1', lv, '组合进化'];
        const controls = [
            '重播',
            this.slow ? '0.5 倍速' : '1 倍速',
            this.playing ? '暂停' : '继续',
        ];
        for (let i = 0; i < 3; i++) {
            const x = 82 + i * 113;
            pill(g, x - 53, 484, 106, 44, 14, i === tier ? TEAL : WHITE);
            label(g, tiers[i], x, 506, 16, i === tier ? WHITE : INK);
            pill(g, x - 53, 592, 106, 44, 14, WHITE);
            label(g, controls[i], x, 614, 16, TEAL);
        }
        const pair = SKILLS.combos.find((c) => c.active === skill);
        const [name, evo] = info(b, skill);
        label(
            g,
            tier === 2
                ? evo +
                      (pair
                          ? ' · ' +
                            name +
                            ' ' +
                            lv +
                            ' ＋ ' +
                            info(b, pair.passive)[0]
                          : ' · ' + lv)
                : name + ' · ' + tiers[tier],
            195,
            550,
            16,
            INK,
            336,
        );
        label(g, skillLine(b, skill, b.skills[skill]), 195, 574, 14, TEAL, 334);
        label(g, jobHint(b, skill), 195, 661, 13, INK);
        g.restore();
    }
}
