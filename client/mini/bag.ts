import { batchPreview, gearPreview } from '../../shared/partyActions.ts';
import type { Battle } from '../../shared/battle.ts';
import { GEAR as C } from '../../configs/equipment.ts';
import {
    bagSize,
    comparePiece,
    jobIcon,
    jobName,
    pieceName,
    pieceStats,
    type Piece,
    type Stat,
} from '../../shared/equipment.ts';
import { isUpgrade } from '../gearUpgrade.ts';
import { drawDressed } from './wear.ts';
import { icon } from './icon.ts';
import { pill, label } from './hud.ts';
import { drawForge, hitForge, type ForgeAction } from './forge.ts';
import type { GearCommand } from './gearCommand.ts';
import type { RecentGear } from '../recentGear.ts';

type Tab = 0 | 1 | 2 | 3;
type Touch =
    | 'close'
    | 'sort'
    | 'more'
    | 'try'
    | 'previous'
    | 'next'
    | 'unread'
    | 'toggle'
    | 'lock'
    | ForgeAction
    | { tab: Tab }
    | { item: number };
type Button = { x: number; y: number; w: number; h: number; action: Touch };
const INK = '#18415a',
    TEAL = '#087e7d',
    PAPER = '#fcfff9',
    MUTED = '#4a7080';
const BORDER = [
    '#acbbc0',
    '#55bc79',
    '#4e9ddb',
    '#ae7ae6',
    '#ed8948',
    '#efb632',
];
const TINT = ['#eef4f5', '#dcf7df', '#d5efff', '#f0dfff', '#ffe5c7', '#fff2b6'];
const COUNT = 15;
const keys = ['全部', '武器', '防具', '首饰'];
function matches(p: Piece, tab: Tab) {
    return (
        !tab ||
        (tab === 1
            ? p.slot === 0
            : tab === 2
              ? p.slot >= 1 && p.slot <= 4
              : p.slot >= 5)
    );
}

export class Bag {
    private buttons: Button[] = [];
    private page = 0;
    private tab: Tab = 0;
    private quality = false;
    private selected = 0;
    private preview = '';
    private revision = -1;
    private forge?: ForgeAction;
    private card?: Stat;
    private more = false;
    private trying = false;
    private guardUntil = 0;
    private flashUntil = 0;
    private delta = '';
    get animating() {
        return Date.now() < this.flashUntil;
    }
    private upgradeRevision = -1;
    private upgrades = new Set<number>();
    private message = '';
    private dismissed?: { x: number; y: number; at: number };
    private readonly recent?: RecentGear;
    constructor(b: Battle, focus?: number, recent?: RecentGear) {
        this.recent = recent;
        this.selected =
            focus ??
            this.list(b)[0]?.id ??
            (b.inventory.worn.find(Boolean) || 0);
        this.reveal(b);
    }
    private list(b: Battle) {
        const inv = b.inventory;
        return inv.items
            .filter((p) => !inv.worn.includes(p.id) && matches(p, this.tab))
            .sort(
                (a, b) =>
                    (this.quality ? b.quality - a.quality : 0) || b.id - a.id,
            );
    }
    private reveal(b: Battle) {
        const i = this.list(b).findIndex((p) => p.id === this.selected);
        if (i >= 0) this.page = Math.floor(i / COUNT);
    }
    private item(b: Battle) {
        return b.inventory.items.find((p) => p.id === this.selected);
    }
    result(b: Battle, message: string) {
        if (
            this.delta &&
            ['已穿戴', '已卸下', '装备已更新'].includes(message)
        ) {
            this.flashUntil = Date.now() + 750;
            this.guardUntil = Date.now() + 450;
            this.message = message + ' · ' + this.delta;
        } else this.message = message;
        this.delta = '';
        this.trying = this.more = false;
        if (!this.item(b))
            this.selected =
                this.list(b)[0]?.id ?? (b.inventory.worn.find(Boolean) || 0);
        this.reveal(b);
    }
    touch(
        x: number,
        y: number,
        b: Battle,
        busy = false,
    ): 'close' | GearCommand | undefined {
        const last = this.dismissed;
        if (
            last &&
            Date.now() - last.at < 360 &&
            Math.hypot(x - last.x, y - last.y) < 48
        )
            return;
        this.dismissed = undefined;
        const p = this.item(b);
        const cmd = (action: GearCommand['action']): GearCommand => ({
            action,
            preview: this.forge
                ? this.preview
                : gearPreview(b.inventory, this.selected),
            revision: this.revision,
            id: this.selected,
            card: this.card,
        });
        if (this.forge) {
            if (busy) return;
            const a = hitForge(x, y, b, p, this.forge, this.card);
            if (a === 'confirm' || a === 'cancel')
                this.dismissed = { x, y, at: Date.now() };
            if (a === 'confirm') {
                const c = cmd(this.forge);
                this.forge = undefined;
                this.buttons = [];
                return c;
            }
            if (a === 'cancel') this.forge = undefined;
            else if (a) this.card = a;
            return;
        }
        const a = this.buttons.find(
            (r) => Math.abs(x - r.x) < r.w / 2 && Math.abs(y - r.y) < r.h / 2,
        )?.action;
        if (!a || (busy && a !== 'close')) return;
        this.buttons = [];
        this.message = '';
        this.flashUntil = 0;
        if (a === 'close') return a;
        if (a === 'try') {
            this.trying = !this.trying;
            return;
        }
        if (a === 'more') {
            this.more = !this.more;
            return;
        }
        this.more = this.trying = false;
        if (typeof a === 'object') {
            if ('item' in a) this.selected = a.item;
            else {
                this.tab = a.tab;
                this.page = 0;
                this.selected = this.list(b)[0]?.id ?? 0;
            }
        } else if (a === 'unread') {
            let best: Piece | undefined;
            for (const item of b.inventory.items) {
                if (
                    !this.recent?.ids.has(item.id) ||
                    b.inventory.worn[item.slot] === item.id
                )
                    continue;
                if (
                    !best ||
                    item.quality > best.quality ||
                    (item.quality === best.quality && item.id > best.id)
                )
                    best = item;
            }
            if (best) {
                if (!matches(best, this.tab)) this.tab = 0;
                this.selected = best.id;
                this.reveal(b);
            }
        } else if (a === 'sort') {
            this.quality = !this.quality;
            this.page = 0;
            this.selected = this.list(b)[0]?.id ?? 0;
        } else if (a === 'previous' || a === 'next') {
            this.page += a === 'next' ? 1 : -1;
            this.selected = this.list(b)[COUNT * this.page]?.id ?? 0;
        } else if (a === 'toggle') {
            if (Date.now() < this.guardUntil) return;
            if (
                p &&
                b.inventory.worn[p.slot] === p.id &&
                bagSize(b.inventory) >= C.capacity
            ) {
                this.message = '背包已满，腾出一格后才能卸下';
                return;
            }
            this.delta = p ? comparePiece(b.inventory, p) : '';
            this.guardUntil = Date.now() + 450;
            return cmd(a);
        } else if (a === 'lock') return cmd(a);
        else {
            this.preview =
                a === 'batch'
                    ? batchPreview(b.inventory)
                    : gearPreview(b.inventory, this.selected);
            this.forge = a;
            this.card = undefined;
        }
    }
    draw(
        g: CanvasRenderingContext2D,
        b: Battle,
        images: Record<string, HTMLImageElement>,
    ) {
        if (this.flashUntil && !this.animating) {
            this.message = '';
            this.flashUntil = 0;
        }
        const inv = b.inventory,
            atlas = images.gear;
        const list = this.list(b),
            pages = Math.max(1, Math.ceil(list.length / COUNT));
        const p = this.item(b);
        // 联机中新增掉落会改变排序。保持已展开装备与当前页一致，不自动抢走选中项。
        if (!this.forge && p) {
            const index = list.indexOf(p);
            if (index >= 0) this.page = Math.floor(index / COUNT);
            if (this.recent?.ids.has(p.id)) this.recent.read(p.id);
        }
        this.page = Math.min(this.page, pages - 1);
        this.buttons = [];
        if (!this.forge) this.revision = inv.revision;
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#cee6bb';
        g.fillRect(-1500, -1500, 3390, 3693);
        g.drawImage(images.meadow, -55, -132, 500, 855);
        pill(g, 12, 11, 366, 48, 22, 'rgba(255,255,244,.92)');
        pill(g, 10, 289, 370, 400, 24, 'rgba(247,250,235,.96)');
        if (this.upgradeRevision !== inv.revision) {
            this.upgrades.clear();
            for (const item of inv.items)
                if (!inv.worn.includes(item.id) && isUpgrade(inv, item))
                    this.upgrades.add(item.id);
            this.upgradeRevision = inv.revision;
        }
        const button = (
            x: number,
            y: number,
            w: number,
            h: number,
            t: string,
            a: Touch,
            bg = PAPER,
            fg = INK,
            size = 14,
        ) => {
            pill(g, x - w / 2, y - h / 2, w, h, Math.min(15, h / 2), bg);
            label(g, t, x, y, size, fg, w - 8);
            this.buttons.push({ x, y, w, h, action: a });
        };
        label(g, '角色装备', 60, 35, 17, INK);
        icon(g, atlas, 'coin', 112, 35, 26);
        label(g, String(inv.gold), 163, 36, 15, INK, 70);
        icon(g, atlas, 'stone', 227, 35, 26);
        label(g, String(inv.stones), 267, 36, 15, INK, 49);
        button(348, 36, 43, 43, '×', 'close', PAPER, INK, 26);
        const slot = (x: number, y: number, p?: Piece, empty = '') => {
            const active = p && p.id === this.selected;
            pill(g, x - 25, y - 22, 50, 50, 13, 'rgba(36,72,34,.22)');
            if (active)
                pill(
                    g,
                    x - 28,
                    y - 28,
                    56,
                    56,
                    15,
                    this.animating ? '#ffc332' : TEAL,
                );
            pill(
                g,
                x - 25,
                y - 25,
                50,
                50,
                13,
                p ? BORDER[p.quality] : '#b9dcd7',
            );
            pill(
                g,
                x - 23,
                y - 23,
                46,
                46,
                11,
                p ? TINT[p.quality] : '#eaf4e2dc',
            );
            if (!p) {
                label(g, empty, x, y, 12, MUTED);
                return;
            }
            icon(
                g,
                atlas,
                ['', 'star_', 'jade_'][p.set] + jobIcon(p.slot, b.job),
                x,
                y,
                40,
            );
            if (this.upgrades.has(p.id)) {
                pill(g, x - 24, y + 5, 18, 19, 9, '#138354');
                label(g, '↑', x - 15, y + 14, 15, PAPER);
            }
            if (p.plus) {
                pill(g, x - 24, y - 24, 25, 16, 6, INK);
                label(g, '+' + p.plus, x - 12, y - 16, 11, PAPER);
            }
            if (p.locked) {
                pill(g, x + 6, y + 6, 18, 17, 6, INK);
                label(g, '锁', x + 15, y + 15, 11, PAPER);
            }
            if (this.recent?.ids.has(p.id)) {
                pill(g, x + 5, y - 25, 20, 18, 7, '#bc4827');
                label(g, '新', x + 15, y - 16, 12, PAPER);
            }
            this.buttons.push({ x, y, w: 55, h: 55, action: { item: p.id } });
        };
        for (let i = 0; i < 8; i++) {
            const x = i < 4 ? 49 : 341,
                y = 92 + (i % 4) * 56;
            slot(
                x,
                y,
                inv.items.find((p) => p.id === inv.worn[i]),
                C.slots[i],
            );
        }
        const bounce = this.animating
            ? Math.sin(((this.flashUntil - Date.now()) * Math.PI) / 750)
            : 0;
        g.save();
        g.translate(195, 244);
        g.scale(1, 0.19);
        g.fillStyle = 'rgba(237,252,188,.72)';
        g.beginPath();
        g.arc(0, 0, 89, 0, Math.PI * 2);
        g.fill();
        g.restore();
        drawDressed(
            g,
            b,
            images,
            195,
            176 - 6 * bounce,
            173 + 10 * bounce,
            this.trying ? p : undefined,
        );
        if (p)
            button(
                195,
                83,
                200,
                35,
                b.job +
                    ' Lv.' +
                    b.level +
                    '  ·  ' +
                    (this.trying
                        ? '还原'
                        : inv.worn[p.slot] === p.id
                          ? '预览卸下'
                          : '试穿'),
                'try',
                '#225c4cea',
                PAPER,
            );
        else label(g, b.job + ' Lv.' + b.level, 195, 83, 15, INK);
        pill(g, 81, 253, 228, 33, 16, '#fffef0');
        C.affixes.forEach((k, i) =>
            label(
                g,
                C.labels[k] + ' +' + b.stats[k],
                119 + i * 76,
                270,
                12,
                INK,
                73,
            ),
        );
        const size = bagSize(inv),
            full = size >= C.capacity;
        label(
            g,
            (full ? '已满  ' : '背包  ') + size + '/' + C.capacity,
            81,
            311,
            16,
            full ? '#a9513c' : INK,
        );
        button(
            222,
            311,
            82,
            35,
            this.quality ? '品质优先' : '最新优先',
            'sort',
            PAPER,
            TEAL,
            13,
        );
        button(319, 311, 91, 35, '更多 ›', 'more', PAPER, TEAL, 13);
        keys.forEach((name, i) =>
            button(
                66 + i * 86,
                350,
                81,
                36,
                name,
                { tab: i as Tab },
                this.tab === i ? TEAL : PAPER,
                this.tab === i ? PAPER : MUTED,
            ),
        );
        for (let i = 0; i < COUNT; i++)
            slot(
                57 + (i % 5) * 69,
                398 + Math.floor(i / 5) * 56,
                list[this.page * COUNT + i],
            );
        if (pages > 1) {
            if (this.page) button(68, 555, 81, 36, '上一页', 'previous');
            if (this.page + 1 < pages)
                button(322, 555, 81, 36, '下一页', 'next');
        }
        const unread = this.recent?.ids.size ?? 0;
        if (unread) {
            const page = pages > 1 ? '   ' + (this.page + 1) + '/' + pages : '';
            button(
                195,
                555,
                150,
                36,
                '新装备 ×' + unread + page + '  ›',
                'unread',
                '#ffe08a',
                '#663c12',
                14,
            );
        } else if (pages > 1)
            label(g, this.page + 1 + ' / ' + pages, 195, 555, 14, INK);
        else
            label(
                g,
                list.length ? '点击上方已穿戴装备可查看详情' : '该分类暂无装备',
                195,
                555,
                13,
                MUTED,
            );
        pill(g, 19, 575, 352, 109, 19, PAPER);
        if (p) {
            const worn = inv.worn[p.slot] === p.id,
                stats = pieceStats(p);
            pill(g, 27, 581, 174, 33, 14, TINT[p.quality]);
            pill(g, 31, 588, 5, 19, 3, BORDER[p.quality]);
            label(
                g,
                C.qualities[p.quality] + ' · ' + jobName(pieceName(p), b.job),
                117,
                597,
                15,
                INK,
                155,
            );
            button(
                235,
                598,
                57,
                38,
                p.locked ? '解锁' : '锁定',
                'lock',
                '#e1f0ee',
                TEAL,
                13,
            );
            button(
                315,
                598,
                83,
                39,
                worn
                    ? full
                        ? '满包'
                        : '卸下'
                    : inv.worn[p.slot]
                      ? '替换'
                      : '穿戴',
                'toggle',
                worn && full ? MUTED : TEAL,
                PAPER,
                16,
            );
            const line = C.affixes
                .filter((k) => stats[k])
                .map((k) => C.labels[k] + ' +' + stats[k])
                .join('   ');
            label(g, 'Lv.' + p.level + '   ' + line, 195, 626, 14, INK, 328);
            const equipped = inv.items.find((it) => it.id === inv.worn[p.slot]);
            const count = (set: number) =>
                inv.items.filter(
                    (it) => it.set === set && inv.worn[it.slot] === it.id,
                ).length;
            const pieces = count(p.set);
            const after = worn
                ? pieces - 1
                : equipped?.set === p.set
                  ? pieces
                  : pieces + 1;
            const gains = after > pieces && C.setBonus.some((n) => n === after);
            const oldCount =
                equipped && equipped.set !== p.set ? count(equipped.set) : 0;
            const change =
                pieces === after ? String(pieces) : pieces + '→' + after;
            const setText =
                C.sets[p.set] +
                ' ' +
                change +
                '件' +
                (gains
                    ? '激活'
                    : worn && C.setBonus.some((n) => n === pieces)
                      ? '降档'
                      : '') +
                (equipped && C.setBonus.some((n) => n === oldCount)
                    ? ' · ' + C.sets[equipped.set] + oldCount + '件失效'
                    : '');
            label(
                g,
                setText +
                    '    ' +
                    (p.enchant ? C.cards[p.enchant].name : '未附魔') +
                    '    ' +
                    (p.amount
                        ? C.labels[p.affix] +
                          '词条 +' +
                          C.units[p.affix] * p.amount
                        : '无额外词条'),
                195,
                645,
                13,
                /失效|降档/.test(setText) ? '#af452c' : MUTED,
                328,
            );
            pill(g, 27, 655, 336, 25, 10, '#e0f5ef');
            label(
                g,
                (worn ? '卸下后' : '穿戴后') + '   ' + comparePiece(inv, p),
                195,
                668,
                14,
                TEAL,
                330,
            );
        } else label(g, '拾取装备后，在这里比较属性', 195, 627, 16, MUTED);
        if (this.more) {
            this.buttons = [];
            pill(g, 0, 0, 390, 693, 0, 'rgba(14,46,52,.44)');
            pill(g, 15, 514, 360, 170, 20, PAPER);
            label(
                g,
                p ? jobName(pieceName(p), b.job) : '背包整理',
                95,
                547,
                15,
                INK,
                140,
            );
            button(
                230,
                547,
                105,
                40,
                '批量分解',
                'batch',
                '#ffe8d9',
                '#a54a31',
            );
            button(328, 547, 62, 40, '返回', 'more');
            const worn = p && inv.worn[p.slot] === p.id;
            const actions = !p
                ? []
                : (
                      [
                          'enhance',
                          'enchant',
                          'reroll',
                          'inherit',
                          'salvage',
                      ] as const
                  ).filter(
                      (a) =>
                          b.level >= C.unlock[a] &&
                          (a !== 'inherit' || (!worn && inv.worn[p.slot])) &&
                          (a !== 'salvage' ||
                              (!worn && p.id !== 1 && !p.locked)),
                  );
            const names = {
                enhance: '强化',
                enchant: '附魔',
                reroll: '重铸',
                inherit: '继承',
                salvage: '分解',
            };
            const width = actions.length > 1 ? 336 / actions.length : 96;
            actions.forEach((a, i) =>
                button(
                    actions.length === 1 ? 312 : 27 + width * (i + 0.5),
                    643,
                    width - 5,
                    42,
                    names[a],
                    a,
                    a === 'salvage' ? '#ffe8d9' : '#d9f2ee',
                    a === 'salvage' ? '#a54a31' : TEAL,
                ),
            );
            if (b.level < C.unlock.enhance)
                label(
                    g,
                    C.unlock.enhance + ' 级开启强化与重铸',
                    actions.length ? 145 : 195,
                    644,
                    14,
                    MUTED,
                );
        }
        if (!this.more && this.message) {
            pill(g, 82, 253, 226, 33, 14, INK);
            label(g, this.message, 195, 270, 14, PAPER, 215);
        }
        if (this.forge) drawForge(g, b, p, this.forge, this.card);
        g.restore();
    }
}
