import type { Battle } from '../../shared/battle.ts';
import {
    discoveredCamps,
    itinerary,
    nearbyCamp,
    patrolInfo,
    type Camp,
} from '../../shared/camps.ts';
import { dangerAt, type Position } from '../../shared/world.ts';
import { GEAR } from '../../configs/equipment.ts';
import { label, pill } from './hud.ts';
import { icon } from './icon.ts';

export type CampAction =
    | 'close'
    | 'accept'
    | 'turnIn'
    | { target: Position }
    | { travel: string };

const INK = '#18415a';
const MUTED = '#456c77';
const PAPER = '#fcfff9';
const TEAL = '#087e7d';
const MINT = '#d9f2ee';
const ROWS = 4;
const rowY = (i: number) => 362 + i * 71;
const target = ({ x, y }: Position): CampAction => ({ target: { x, y } });
const blocked = (b: Battle) => b.waves.phase === 'boss' || !!b.warning;

// 面板打开时离线战斗暂停，营地顺序固定，翻页时无需重新遍历探索记录。
export class CampPanel {
    private readonly camps: Camp[];
    private readonly pages: number;
    private page = 0;
    constructor(b: Battle) {
        const d = (c: Camp) => Math.hypot(b.player.x - c.x, b.player.y - c.y);
        this.camps = discoveredCamps(b.world).sort((a, b) => d(a) - d(b));
        this.pages = Math.max(1, Math.ceil(this.camps.length / ROWS));
    }
    private quest(b: Battle) {
        const active = patrolInfo(b.world);
        const here = nearbyCamp(b);
        const camp =
            active?.camp ?? this.camps.find((c) => !b.world.completed?.[c.key]);
        if (!camp) return;
        const route = active ?? itinerary(b.world, camp);
        const local = here?.key === camp.key;
        const action: CampAction = active
            ? active.done && local
                ? 'turnIn'
                : target(active.target)
            : local
              ? 'accept'
              : target(camp);
        const text =
            action === 'turnIn'
                ? '领取巡查奖励'
                : action === 'accept'
                  ? '接取巡查委托'
                  : active?.done
                    ? '导航回委托营地'
                    : active
                      ? '追踪烽火'
                      : '导航到委托营地';
        const detail = active?.done
            ? '两处烽火已守住，回原营地领取奖励'
            : active?.stage === 2
              ? '在金圈内击败怪物  ' + active.kills + ' / ' + route.goal
              : active
                ? '点亮烽火  ' + active.stage + ' / 2  ·  再守住第二处烽火'
                : '点亮两处烽火，在金圈内击败 ' + route.goal + ' 只怪物';
        return { camp, route, action, text, detail };
    }
    touch(x: number, y: number, b: Battle): CampAction | undefined {
        const hit = (cx: number, cy: number, w: number, h = 44) =>
            Math.abs(cx - x) <= w / 2 && Math.abs(cy - y) <= h / 2;
        if (hit(347, 37, 44)) return 'close';
        if (hit(195, 234, 306)) return this.quest(b)?.action;
        if (hit(82, 649, 96) && this.page > 0) {
            this.page--;
            return;
        }
        if (hit(308, 649, 96) && this.page + 1 < this.pages) {
            this.page++;
            return;
        }
        const here = nearbyCamp(b);
        for (let i = 0; i < ROWS; i++) {
            const c = this.camps[this.page * ROWS + i];
            if (!c || c.key === here?.key) continue;
            if (hit(253, rowY(i), 64)) return target(c);
            if (hit(325, rowY(i), 64) && here && !blocked(b))
                return { travel: c.key };
        }
    }
    draw(
        g: CanvasRenderingContext2D,
        b: Battle,
        images: Record<string, HTMLImageElement>,
    ) {
        const here = nearbyCamp(b);
        const quest = this.quest(b);
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const button = (
            x: number,
            y: number,
            w: number,
            text: string,
            primary = false,
            enabled = true,
        ) => {
            pill(
                g,
                x - w / 2,
                y - 22,
                w,
                44,
                16,
                !enabled ? '#e4ebeb' : primary ? TEAL : MINT,
            );
            label(
                g,
                text,
                x,
                y,
                w > 100 ? 16 : 14,
                !enabled ? '#637983' : primary ? PAPER : TEAL,
                w - 6,
            );
        };
        const sprite = (index: number, x: number, y: number, size: number) => {
            const img = images.camp,
                tile = img.width / 2;
            g.drawImage(
                img,
                (index % 2) * tile,
                Math.floor(index / 2) * tile,
                tile,
                tile,
                x - size / 2,
                y - size / 2,
                size,
                size,
            );
        };
        g.fillStyle = 'rgba(6,37,52,.68)';
        g.fillRect(-1500, -1500, 3390, 3693);
        pill(g, 10, 6, 370, 682, 27, '#e5f6f2');
        label(g, '营地驿站', 79, 37, 21, INK);
        label(
            g,
            '已发现 ' + this.camps.length + ' 座',
            240,
            37,
            14,
            MUTED,
            143,
        );
        pill(g, 325, 15, 44, 44, 19, PAPER);
        label(g, '×', 347, 37, 26, INK);
        pill(g, 22, 69, 346, 200, 21, PAPER);
        if (quest) {
            const { route, camp, detail, text } = quest;
            sprite(2, 66, 111, 65);
            label(g, camp.name + '  ·  巡查', 225, 98, 17, INK, 244);
            label(g, detail, 225, 128, 13, MUTED, 246);
            pill(g, 42, 155, 306, 42, 13, '#fff1cd');
            const card = GEAR.cards[route.card];
            icon(g, images.gear, 'coin', 68, 176, 25);
            label(g, String(route.gold), 109, 176, 15, INK, 48);
            icon(g, images.gear, 'stone', 160, 176, 26);
            label(g, String(route.stones), 194, 176, 15, INK, 33);
            icon(g, images.gear, card.icon, 242, 176, 24);
            label(g, card.name, 296, 176, 14, INK);
            button(195, 234, 306, text, true);
        } else {
            sprite(3, 195, 122, 80);
            label(g, '已发现营地的巡查全部完成', 195, 188, 17, INK);
            label(g, '探索新营地，寻找新的委托', 195, 225, 14, MUTED);
        }
        label(
            g,
            !here
                ? '抵达营地后，可传送到其他已发现营地'
                : blocked(b)
                  ? '首领战期间无法传送'
                  : (b.world.nextProtection ?? 0) > b.timer
                    ? '传送保护冷却中，本次传送不会刷新护盾'
                    : '选择目的地，传送后获得短时保护',
            195,
            297,
            14,
            MUTED,
            330,
        );
        for (let i = 0; i < ROWS; i++) {
            const c = this.camps[this.page * ROWS + i];
            if (!c) break;
            const y = rowY(i),
                local = c.key === here?.key;
            pill(g, 22, y - 32, 346, 64, 17, local ? '#c7e9dd' : PAPER);
            sprite(0, 52, y, 53);
            label(g, c.name, 145, y - 11, 15, INK, 135);
            label(
                g,
                '危险 ' + dangerAt(c) + '   (' + c.cx + ', ' + c.cy + ')',
                145,
                y + 12,
                12,
                MUTED,
                135,
            );
            if (local) label(g, '当前所在', 289, y, 15, TEAL);
            else {
                button(253, y, 64, '导航');
                button(325, y, 64, '传送', true, !!here && !blocked(b));
            }
        }
        if (this.pages > 1) {
            button(82, 649, 96, '上一页', false, this.page > 0);
            button(308, 649, 96, '下一页', false, this.page + 1 < this.pages);
            label(g, this.page + 1 + ' / ' + this.pages, 195, 649, 14, INK);
        } else label(g, '沿烽火前进，沿途发现新营地', 195, 649, 14, MUTED);
        g.restore();
    }
}
