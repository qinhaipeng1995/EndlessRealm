import { RULES as R } from '../../configs/battle.ts';
import { SKILLS as S } from '../../configs/skills.ts';
import type { Battle } from '../../shared/battle.ts';
import { damageLabel, info, skillLine, jobHint } from '../skillInfo.ts';
import { pill, label } from './hud.ts';
import { icon } from './icon.ts';

const INK = '#164359',
    TEAL = '#087d79',
    MUTED = '#456b79',
    PAPER = '#fcfffa';
const rowY = (row: number) => 251 + 69 * row;
function nextTip(b: Battle, index: number, rank: number) {
    if ((index === 6 && rank >= 6) || (index === 7 && rank >= 8))
        return '已满级';
    return (
        (rank === 0 && index !== 2 ? '学习' : '下级') +
        ' · ' +
        skillLine(b, index, rank + 1)
    );
}

export class SkillBook {
    private selected = 2;
    private readonly advanced: boolean;
    constructor(b: Battle) {
        this.advanced = !b.novice;
    }
    touch(x: number, y: number): 'close' | 'career' | number | undefined {
        if (this.advanced && x >= 23 && x <= 367 && y >= 65 && y <= 135)
            return 'career';
        if (Math.abs(x - 288) <= 29 && Math.abs(y - 35) <= 22) {
            const i = this.selected;
            return (
                S.combos.find((c) => c.active === i || c.passive === i)
                    ?.active ?? 2
            );
        }
        if (Math.abs(x - 348) <= 23 && Math.abs(y - 35) <= 23) return 'close';
        if (x < 23 || x > 367) return;
        if (Math.abs(y - 178) < 30) this.selected = 2;
        for (const [row, pair] of S.combos.entries()) {
            if (Math.abs(y - rowY(row)) <= 30 && Math.abs(x - 195) > 4)
                this.selected = x < 195 ? pair.active : pair.passive;
        }
    }
    draw(
        g: CanvasRenderingContext2D,
        b: Battle,
        images: Record<string, HTMLImageElement>,
    ) {
        const ranks = b.skills;
        const job = b.job;
        const novice = job === '法师' || job === '剑士';
        const advanced = novice ? null : S.branches[job];
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(9,43,58,.72)';
        g.fillRect(-1000, -1000, 2390, 2693);
        pill(g, 10, 6, 370, 681, 26, '#e0f5ee');
        label(g, '技能图鉴', 87, 35, 22, INK);
        label(g, job + ' Lv.' + b.level, 195, 35, 14, TEAL, 113);
        pill(g, 258, 14, 60, 42, 15, TEAL);
        label(g, '演示', 288, 35, 16, PAPER);
        pill(g, 327, 14, 42, 42, 15, PAPER);
        label(g, '×', 348, 35, 24, INK);
        pill(g, 23, 65, 344, 70, 18, '#164e64');
        label(
            g,
            advanced
                ? advanced[0]
                : R.promotionAt + ' 级转职 · ' + b.branches.join(' 或 '),
            advanced ? 162 : 195,
            87,
            15,
            PAPER,
            advanced ? 255 : 318,
        );
        const ready = b.level >= R.awakenAt && advanced;
        label(
            g,
            ready
                ? advanced[1] +
                      ' · ' +
                      (b.awakened > 0
                          ? '觉醒剩余 ' + Math.ceil(b.awakened / 1000) + ' 秒'
                          : '能量 ' +
                            b.energy +
                            ' / ' +
                            R.chargeMax +
                            '，满后手动释放')
                : R.awakenAt +
                      ' 级觉醒 · ' +
                      (advanced ? advanced[1] + ' · ' : '') +
                      '击杀蓄能，满后手动释放',
            advanced ? 162 : 195,
            113,
            13,
            '#ffe59a',
            advanced ? 255 : 321,
        );
        if (advanced) {
            pill(g, 298, 78, 60, 44, 14, '#ffe59a');
            label(g, '试招', 328, 100, 16, INK);
        }
        const tile = (index: number, x: number, y: number) => {
            const [name, evo, , asset] = info(b, index);
            const rank = ranks[index],
                basic = index === 2,
                selected = index === this.selected;
            const evolved = basic ? rank >= R.evolution : b.evolved(index);
            const channel = damageLabel(b, index);
            const mode = basic
                ? channel + '普攻强化'
                : channel
                  ? channel + '自动'
                  : '被动';
            const width = basic ? 344 : 168;
            const left = x - width / 2;
            if (selected) pill(g, left - 3, y - 32, width + 6, 64, 19, TEAL);
            pill(g, left, y - 29, width, 58, 16, evolved ? '#ffedb4' : PAPER);
            icon(g, images.gear, asset, left + 28, y, 40);
            const center = basic ? left + 104 : left + 105;
            label(
                g,
                evolved ? evo : name,
                center,
                y - 10,
                16,
                evolved ? '#8b4c16' : INK,
                110,
            );
            const level = rank ? 'Lv.' + rank : basic ? '未强化' : '未学习';
            label(g, mode + ' · ' + level, center, y + 12, 12, MUTED, 111);
            if (basic)
                label(
                    g,
                    evolved
                        ? '已进化 · 冷却缩短 14%'
                        : '强化至 Lv.' + R.evolution + ' 进化',
                    left + 251,
                    y,
                    14,
                    TEAL,
                    166,
                );
        };
        tile(2, 195, 178);
        for (const [row, c] of S.combos.entries()) {
            tile(c.active, 107, rowY(row));
            tile(c.passive, 283, rowY(row));
        }
        const i = this.selected;
        const pair = S.combos.find((c) => c.active === i || c.passive === i);
        const evolved = pair ? b.evolved(pair.active) : ranks[2] >= R.evolution;
        const [name, evo] = info(b, pair?.active ?? 2);
        pill(g, 23, 502, 344, 169, 20, PAPER);
        label(
            g,
            info(b, i)[0] +
                (jobHint(b, i) ? ' · ' + jobHint(b, i) : '') +
                ' · ' +
                (ranks[i] ? 'Lv.' + ranks[i] : i === 2 ? '未强化' : '未学习'),
            195,
            519,
            14,
            INK,
            323,
        );
        label(
            g,
            '当前 · ' + skillLine(b, i, ranks[i]),
            195,
            542,
            14,
            MUTED,
            320,
        );
        label(g, nextTip(b, i, ranks[i]), 195, 564, 14, TEAL, 320);
        pill(g, 34, 581, 322, 80, 15, evolved ? '#fff0c3' : '#d9f2ee');
        label(
            g,
            (evolved ? '已进化 · ' : '进化 · ') + evo,
            195,
            597,
            16,
            evolved ? '#8f5311' : TEAL,
        );
        label(
            g,
            name +
                ' Lv.' +
                R.evolution +
                (pair ? ' ＋ ' + info(b, pair.passive)[0] + ' Lv.1' : ''),
            195,
            619,
            14,
            INK,
            305,
        );
        label(
            g,
            pair
                ? (b.level < S.unlock ? S.unlock + ' 级开放组合 · ' : '') +
                      pair.description
                : '普攻冷却缩短 14%，无需搭配被动',
            195,
            640,
            13,
            MUTED,
            305,
        );
        g.restore();
    }
}
