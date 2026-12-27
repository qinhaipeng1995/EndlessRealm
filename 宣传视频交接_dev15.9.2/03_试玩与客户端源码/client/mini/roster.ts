import type { Battle } from '../../shared/battle.ts';
import { RULES } from '../../configs/battle.ts';
import { SKILLS, type BaseJob } from '../../configs/skills.ts';
import { icon } from './icon.ts';
import { drawDressed } from './wear.ts';
import { label, pill } from './hud.ts';

const INK = '#173e55';
const PAPER = '#fffef4';
const JOBS = ['剑士', '法师'] as const;
const PANEL_Y = 129;
const COLOR = { 剑士: '#057c76', 法师: '#6250aa' };
const CENTER = { 剑士: 105, 法师: 285 };

export class Roster {
    private selected: BaseJob;
    private active?: BaseJob;
    private heroes: Record<BaseJob, Battle>;

    constructor(sword: Battle, mage: Battle, active: BaseJob | undefined) {
        this.heroes = { 剑士: sword, 法师: mage };
        this.active = active;
        this.selected = active ?? '剑士';
    }

    touch(x: number, y: number): BaseJob | 'close' | undefined {
        if (this.active && Math.hypot(x - 348, y - 43) <= 24) return 'close';
        if (Math.abs(x - 195) <= 144 && Math.abs(y - 583) <= 30)
            return this.selected;
        if (y < PANEL_Y || y > 374) return;
        for (const job of JOBS)
            if (Math.abs(x - CENTER[job]) <= 83) this.selected = job;
    }

    draw(
        g: CanvasRenderingContext2D,
        images: Record<string, HTMLImageElement>,
    ) {
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        // 使用出生地背景覆盖旧战场，不让原角色或伤害数字进入预览。
        g.fillStyle = '#133f50';
        g.fillRect(-1200, -1200, 2790, 3093);
        g.drawImage(images.meadow, -134, -210, 658, 1113);
        const sky = g.createLinearGradient(0, -80, 0, 720);
        sky.addColorStop(0, 'rgba(8,60,78,.78)');
        sky.addColorStop(0.46, 'rgba(10,90,79,.31)');
        sky.addColorStop(1, 'rgba(10,48,69,.92)');
        g.fillStyle = sky;
        g.fillRect(-1200, -1200, 2790, 3093);
        label(g, '无 尽 荒 境', 195, 34, 14, '#fff2ac');
        label(g, '选择冒险者', 195, 72, 30, PAPER);
        label(g, '轻触角色查看职业路线', 195, 104, 14, '#e4fff4');
        if (this.active) {
            pill(g, 326, 21, 44, 44, 22, 'rgba(20,55,70,.72)');
            label(g, '×', 348, 43, 24, PAPER);
        }

        for (const job of JOBS) {
            const b = this.heroes[job],
                x = CENTER[job];
            const mage = job === '法师',
                chosen = this.selected === job;
            const y = PANEL_Y + (chosen ? 0 : 7);
            pill(g, x - 83, y + 5, 166, 238, 25, 'rgba(8,48,56,.36)');
            pill(g, x - 83, y, 166, 238, 25, chosen ? '#ffdc78' : '#dae8e3');
            pill(g, x - 79, y + 4, 158, 230, 21, PAPER);
            pill(g, x - 74, y + 9, 148, 150, 17, mage ? '#e5defc' : '#ceeee2');
            pill(g, x - 64, y + 18, 76, 24, 12, COLOR[job]);
            label(
                g,
                b.started ? 'Lv.' + b.level : '新角色',
                x - 26,
                y + 30,
                13,
                PAPER,
                68,
            );
            if (chosen) {
                pill(g, x + 38, y + 16, 28, 28, 14, COLOR[job]);
                g.beginPath();
                g.moveTo(x + 45, y + 30);
                g.lineTo(x + 50, y + 35);
                g.lineTo(x + 59, y + 25);
                g.lineWidth = 3;
                g.strokeStyle = PAPER;
                g.stroke();
            }
            g.save();
            g.translate(x, y + 100);
            if (mage) g.scale(-1, 1);
            drawDressed(g, b, images, 0, 0, 119);
            g.restore();
            label(g, b.job, x, y + 182, 20, INK, 148);
            label(
                g,
                mage ? '远程星弹 · 元素爆破' : '近战横扫 · 物理斩击',
                x,
                y + 211,
                13,
                COLOR[job],
                146,
            );
        }

        const selected = this.heroes[this.selected];
        const accent = COLOR[this.selected];
        pill(g, 22, 393, 346, 139, 22, '#f8fff9');
        const title = selected.novice
            ? RULES.promotionAt + ' 级转职 · ' + RULES.awakenAt + ' 级觉醒'
            : selected.job +
              ' · ' +
              SKILLS.branches[selected.job as keyof typeof SKILLS.branches][1];
        label(g, title, 195, 417, 16, accent, 305);
        selected.branches.forEach((job, i) => {
            const y = 458 + 42 * i;
            const [description] = SKILLS.branches[job];
            icon(
                g,
                images.gear,
                selected.isMage ? (i ? 'star' : 'bolt') : i ? 'wind' : 'fire',
                53,
                y,
                31,
            );
            g.textAlign = 'left';
            label(
                g,
                job + (job === selected.job ? '  ·  当前职业' : ''),
                78,
                y - 9,
                14,
                INK,
                270,
            );
            label(g, description, 78, y + 9, 12, '#456471', 273);
            g.textAlign = 'center';
        });
        pill(g, 51, 558, 288, 58, 29, '#bf7f33');
        pill(g, 51, 553, 288, 58, 29, '#ffdb78');
        label(
            g,
            (selected.started ? '继续冒险' : '开启冒险') +
                '  ·  ' +
                selected.job,
            195,
            583,
            20,
            '#563615',
            262,
        );
        label(
            g,
            '剑士与法师各自保存等级、装备和探索进度',
            195,
            646,
            14,
            PAPER,
            346,
        );
        g.restore();
    }
}
