import { gearPreview } from '../../shared/partyActions.ts';
import type { Quick } from '../../shared/loadout.ts';
import { QuickBag } from './quickBag.ts';
import type { Battle } from '../../shared/battle.ts';
import { GEAR as C } from '../../configs/equipment.ts';
import {
    bagSize,
    armorName,
    mastery,
    masteryCount,
    comparePiece,
    gearStats,
    jobName,
    pieceName,
    pieceStats,
    type Piece,
    type Stat,
} from '../../shared/equipment.ts';
import { JADE_ORDER, wardrobeCell } from '../wardrobeItems.ts';
import { drawDressed } from './wear.ts';
import { icon } from './icon.ts';
import { pill, label } from './hud.ts';
import { drawForge, hitForge, type ForgeAction } from './forge.ts';
import type { GearCommand } from './gearCommand.ts';
import type { Fitting } from './fitting.ts';
import type { RecentGear } from '../recentGear.ts';

type Tab = 0 | 1 | 2 | 3;
type Touch =
    | 'outfit'
    | 'close'
    | 'fold'
    | 'sort'
    | 'more'
    | 'try'
    | 'view'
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
    private quick?: QuickBag;
    private qualityFilter = -1;
    private slotFilter = -1;
    private job = '';
    private level = -1;
    quickMessage = '';
    private buttons: Button[] = [];
    private page = 0;
    private tab: Tab = 0;
    private quality = false;
    private selected = 0;
    private preview = '';
    private revision = -1;
    private forge?: ForgeAction;
    private card?: Stat;
    private expanded = false;
    private more = false;
    private trying = false;
    private guardUntil = 0;
    private flashUntil = 0;
    private delta = '';
    private sparkling = false;
    private model = false;
    private flat = false;
    private angle: number;
    private drag?: {
        id: number;
        x: number;
        y: number;
        angle: number;
        moved: boolean;
        sheet?: boolean;
    };
    private sheetY = Infinity;
    private turnTop = 103;
    private turnBottom = 316;
    private fold() {
        this.expanded = this.trying = false;
        this.buttons = [];
    }
    get rotating() {
        return !!this.drag;
    }
    private repeatedTap(x: number, y: number) {
        const last = this.dismissed;
        if (
            last &&
            Date.now() - last.at < 360 &&
            Math.hypot(x - last.x, y - last.y) < 48
        )
            return true;
        return false;
    }
    startTurn(id: number, x: number, y: number) {
        if (this.quick) return false;
        if (this.drag || this.repeatedTap(x, y)) return true;
        if (
            !this.more &&
            !this.forge &&
            y >= this.sheetY &&
            y < this.sheetY + 121 &&
            x >= 0 &&
            x <= 390 &&
            !(x >= 343 && y < this.sheetY + 42)
        ) {
            this.drag = {
                id,
                x,
                y,
                angle: this.angle,
                moved: false,
                sheet: true,
            };
            return true;
        }
        if (
            this.more ||
            this.forge ||
            x < 92 ||
            x > 298 ||
            y < this.turnTop ||
            y > this.turnBottom
        )
            return false;
        this.drag = { id, x, y, angle: this.angle, moved: false };
        return true;
    }
    turn(id: number, x: number, y: number, end = false) {
        const start = this.drag;
        if (!start || id !== start.id) return;
        const dx = x - start.x;
        if (start.sheet) {
            if (end) {
                if (y - start.y > Math.max(30, Math.abs(dx))) this.fold();
                this.cancelTurn();
            }
            return;
        }
        if (Math.hypot(dx, y - start.y) > 7) start.moved = true;
        if (start.moved && this.model) this.angle = start.angle + dx * 0.029;
        if (end) {
            if (!start.moved && this.selected) {
                this.trying = !this.trying;
                this.expanded = true;
            }
            this.cancelTurn();
        }
    }
    cancelTurn() {
        this.drag = undefined;
    }
    get isTrying() {
        return this.trying;
    }
    get idleEffects() {
        return (this.model || this.sparkling) && !this.more && !this.forge && !this.quick;
    }
    get animating() {
        return Date.now() < this.flashUntil;
    }
    private upgradeRevision = -1;
    private comparedId = -1;
    private totals = { attack: 0, defense: 0, hp: 0 };
    private future = this.totals;
    private upgrades = new Set<number>();
    private message = '';
    private dismissed?: { x: number; y: number; at: number };
    private readonly recent?: RecentGear;
    constructor(b: Battle, focus?: number, recent?: RecentGear) {
        this.angle = b.isMage ? -0.29 : 0.32;
        this.expanded = !!focus || b.inventory.items.length <= 1;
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
        const quick = !!this.quickMessage;
        this.quickMessage = '';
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
        if (quick && !this.expanded) {
            const list = this.list(b);
            this.page = Math.min(this.page, Math.max(0, Math.ceil(list.length / COUNT) - 1));
            if (Math.floor(list.findIndex(item => item.id === this.selected) / COUNT) !== this.page)
                this.selected = list[this.page * COUNT]?.id ?? (b.inventory.worn.find(Boolean) || 0);
            return;
        }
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
    ): 'close' | GearCommand | Quick | undefined {
        if (this.repeatedTap(x, y)) return;
        this.dismissed = undefined;
        if (this.quick) {
            if (busy) return;
            const command = this.quick.touch(x, y, b);
            if (!command) return;
            this.quickMessage = command === 'cancel' ? '' : this.quick.success;
            if (this.quick.mode === 'recycle') {
                this.qualityFilter = this.quick.quality;
                this.slotFilter = this.quick.slot;
            }
            this.quick = undefined;
            this.buttons = [];
            this.dismissed = { x, y, at: Date.now() };
            return command === 'cancel' ? undefined : command;
        }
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
        if (a === 'fold') {
            this.fold();
            return;
        }
        if (a === 'close') return a;
        if (a === 'view') {
            this.flat = !this.flat;
            return;
        }
        if (a === 'try') {
            this.expanded = true;
            this.trying = !this.trying;
            return;
        }
        if (a === 'more') {
            this.more = !this.more;
            return;
        }
        this.more = this.trying = false;
        if (a === 'outfit' || a === 'batch') {
            this.quick = a === 'outfit' ? new QuickBag(b, 'balanced') :
                new QuickBag(b, 'recycle', this.qualityFilter, this.slotFilter);
            return;
        }
        if (typeof a === 'object') {
            if ('item' in a) {
                this.expanded = true;
                this.selected = a.item;
            } else {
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
                this.expanded = true;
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
            if (p && p.level > b.level && b.inventory.worn[p.slot] !== p.id) {
                this.message = '需要 Lv.' + p.level + ' · 当前 Lv.' + b.level;
                return;
            }
            this.delta = p ? comparePiece(b.inventory, p, b.job) : '';
            this.guardUntil = Date.now() + 450;
            return cmd(a);
        } else if (a === 'lock') return cmd(a);
        else {
            this.preview = gearPreview(b.inventory, this.selected);
            this.forge = a;
            this.card = undefined;
        }
    }
    draw(
        g: CanvasRenderingContext2D,
        b: Battle,
        images: Record<string, HTMLImageElement>,
        fitting?: Fitting,
        view?: {
            x: number;
            y: number;
            w: number;
            h: number;
            scale: number;
            safeExtra?: number;
        },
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
            if (this.expanded && this.recent?.ids.has(p.id))
                this.recent.read(p.id);
        }
        this.page = Math.min(this.page, pages - 1);
        this.buttons = [];
        this.sparkling = false;
        const now = Date.now();
        if (!this.forge) this.revision = inv.revision;
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#cee6bb';
        g.fillRect(-1500, -1500, 3390, 3693);
        const wide = !this.expanded && !!p;
        const extra = wide ? 0 : Math.min(76, view?.safeExtra ?? 0);
        const lift = Math.min(44, extra);
        const panelY = wide ? 392 : 245;
        const footer = wide ? 673 : 489;
        const statY = wide ? 366 : 227;
        const footY = wide ? 310 : 198;
        const height = wide ? 693 : 452;
        const unread = this.recent?.ids.size ?? 0;
        const paging = pages > 1 || !!unread;
        this.sheetY = wide || !p ? Infinity : paging ? 508 : 476;
        this.turnTop = wide ? 103 : 84 - lift;
        this.turnBottom = wide ? 316 : 210;
        // 只扩展树冠、草地和两侧植被，石台保持在角色脚下。
        const top = view ? view.y / view.scale : 0;
        const bottom = view ? (view.h - view.y) / view.scale : 693;
        const side = view
            ? Math.max(
                  view.x / view.scale,
                  (view.w - view.x) / view.scale - 390,
              )
            : 0;
        const garden = images.wardrobe_garden;
        const unit = garden.height / 1066;
        const drawGarden = () => {
            g.drawImage(
                garden,
                0,
                0 * unit,
                garden.width,
                140 * unit,
                0,
                -top,
                390,
                top + (height * 140) / 1066 + 0.5,
            );
            g.drawImage(
                garden,
                0,
                140 * unit,
                garden.width,
                660 * unit,
                0,
                (height * 140) / 1066,
                390,
                (height * 660) / 1066 + 0.5,
            );
            g.drawImage(
                garden,
                0,
                800 * unit,
                garden.width,
                266 * unit,
                0,
                (height * 800) / 1066,
                390,
                bottom - (height * 800) / 1066,
            );
        };
        drawGarden();
        if (side > 0) {
            g.save();
            g.scale(-Math.max(1, side / 390), 1);
            drawGarden();
            g.restore();
            g.save();
            g.translate(390 + 390 * Math.max(1, side / 390), 0);
            g.scale(-Math.max(1, side / 390), 1);
            drawGarden();
            g.restore();
        }
        if (wide) {
            const paper = g.createLinearGradient(6, 392, 384, 653);
            paper.addColorStop(0, '#ffdfa5');
            paper.addColorStop(0.24, '#fffbed');
            paper.addColorStop(0.73, '#f6e2be');
            paper.addColorStop(1, '#fff4d6');
            pill(g, 6, 395, 378, 262, 28, '#69401e45');
            pill(g, 6, 392, 378, 261, 28, '#fffbdf');
            pill(g, 8, 394, 374, 257, 26, '#e9b65a');
            pill(g, 10, 396, 370, 253, 24, paper);
            pill(g, 17, 431, 356, 208, 19, '#fffef6');
            pill(g, 18, 433, 354, 204, 18, '#f3e5ce');
        } else {
            pill(g, 10, panelY + 3, 370, paging ? 260 : 228, 24, '#54713355');
            pill(g, 10, panelY, 370, paging ? 260 : 228, 24, '#ffffffde');
            pill(g, 12, panelY + 2, 366, paging ? 256 : 224, 23, '#f7f7dce8');
        }
        if (this.upgradeRevision !== inv.revision || this.job !== b.job || this.level !== b.level) {
            this.job = b.job;
            this.level = b.level;
            this.comparedId = -1;
            this.totals = gearStats(inv, b.job);
            this.upgrades.clear();
            for (const item of inv.items) {
                if (inv.worn.includes(item.id) || item.level > b.level) continue;
                const worn = inv.worn.slice();
                worn[item.slot] = item.id;
                const next = gearStats({ ...inv, worn }, b.job);
                if (C.affixes.every(k => next[k] >= this.totals[k]) &&
                    C.affixes.some(k => next[k] > this.totals[k])) this.upgrades.add(item.id);
            }
            this.upgradeRevision = inv.revision;
        }
        if (p && this.comparedId !== p.id) {
            this.comparedId = p.id;
            const worn = inv.worn.slice();
            worn[p.slot] = worn[p.slot] === p.id ? 0 : p.id;
            this.future = gearStats({ ...inv, worn }, b.job);
        }
        const button = (
            x: number,
            y: number,
            w: number,
            h: number,
            t: string,
            a: Touch,
            bg: string | CanvasGradient = PAPER,
            fg = INK,
            size = 14,
        ) => {
            pill(g, x - w / 2, y - h / 2, w, h, Math.min(15, h / 2), bg);
            label(g, t, x, y, size, fg, w - 8);
            this.buttons.push({ x, y, w, h, action: a });
        };
        button(36, wide ? 30 : 26 - lift, 39, 39, '‹', 'close', '#fffff1ec', '#3c633f', 31);
        label(g, '角色装备', 111, wide ? 32 : 28 - lift, 20, '#38542e');
        label(g, '角色装备', 111, wide ? 30 : 26 - lift, 20, '#ffffff');
        if (!wide) {
            pill(g, 167, 8 - lift, 148, 36, 18, '#245139a6');
            icon(g, atlas, 'coin', 185, 26 - lift, 21);
            label(g, String(inv.gold), 219, 26 - lift, 13, PAPER, 46);
            icon(g, atlas, 'stone', 259, 26 - lift, 22);
            label(g, String(inv.stones), 289, 26 - lift, 13, PAPER, 32);
        }
        const slot = (x: number, y: number, p?: Piece, empty = '') => {
            const active = !wide && p && p.id === this.selected;
            const half = wide ? (empty ? 31 : 30) : 21;
            const radius = wide ? 17 : 13;
            pill(
                g,
                x - half,
                y - half + 3,
                half * 2,
                half * 2,
                radius,
                '#41532948',
            );
            if (active)
                pill(
                    g,
                    x - half - 3,
                    y - half - 3,
                    half * 2 + 6,
                    half * 2 + 6,
                    radius + 2,
                    this.animating ? '#ffc332' : TEAL,
                );
            pill(g, x - half, y - half, half * 2, half * 2, radius, '#fffdf0');
            const q = p?.quality ?? 0;
            const fill = g.createLinearGradient(x, y - half, x, y + half);
            fill.addColorStop(0, p ? TINT[q] : '#dfcaaa');
            fill.addColorStop(0.15, p ? BORDER[q] : '#e9d7bc');
            fill.addColorStop(0.92, p ? TINT[q] : '#fff5e7');
            fill.addColorStop(1, p ? BORDER[q] : '#fff9ed');
            pill(
                g,
                x - half + 2,
                y - half + 2,
                half * 2 - 4,
                half * 2 - 4,
                radius - 2,
                fill,
            );
            if (!p) {
                label(g, empty, x, y, 12, MUTED);
                return;
            }
            const cell = wardrobeCell(p, b.isMage);
            const tile = images.wardrobe_items.width / 5;
            g.drawImage(
                images.wardrobe_items,
                (cell % 5) * tile,
                Math.floor(cell / 5) * tile,
                tile,
                tile,
                x - half + 1,
                y - half + 1,
                2 * half - 2,
                2 * half - 2,
            );
            if (p.quality >= 3) {
                this.sparkling = true;
                const t = ((now + p.id * 733) % 3400) / 3400;
                const radius =
                    2 + (p.quality + 1) * Math.max(0, Math.sin(t * 6.28));
                g.save();
                g.translate(x + 19, y - 7);
                g.scale(radius, radius);
                g.beginPath();
                g.moveTo(0, -1);
                for (let i = 0; i < 4; i++) {
                    g.quadraticCurveTo(0.12, -0.12, 1, 0);
                    g.rotate(Math.PI / 2);
                }
                g.fillStyle = '#fffecb';
                g.fill();
                g.restore();
            }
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
            } else if (p.armor) {
                pill(g, x + 6, y + 6, 18, 17, 6, '#17564e');
                label(g, armorName(p.armor)[0], x + 15, y + 15, 11, PAPER);
            }
            if (this.recent?.ids.has(p.id)) {
                pill(g, x + 5, y - 25, 20, 18, 7, '#bc4827');
                label(g, '新', x + 15, y - 16, 12, PAPER);
            }
            this.buttons.push({
                x,
                y,
                w: wide ? half * 2 : 49,
                h: wide ? half * 2 : 49,
                action: { item: p.id },
            });
        };
        for (let i = 0; i < 8; i++) {
            const index = JADE_ORDER[i];
            const x = wide ? (i < 4 ? 53 : 337) : i < 4 ? 49 : 341,
                y = wide
                    ? 109 + (i % 4) * 66.3
                    : 69 - lift + (i % 4) * (46 + lift / 3);
            slot(
                x,
                y,
                inv.items.find((p) => p.id === inv.worn[index]),
                C.slots[index],
            );
        }
        const bounce = this.animating
            ? Math.sin(((this.flashUntil - Date.now()) * Math.PI) / 750)
            : 0;
        g.save();
        g.translate(195, footY);
        g.scale(1, 0.19);
        g.fillStyle = 'rgba(39,66,22,.25)';
        g.beginPath();
        g.arc(0, 0, 48, 0, Math.PI * 2);
        g.fill();
        g.restore();
        g.save();
        if (!wide) {
            const scale = (140 + lift) / 173;
            g.translate(195, footY);
            g.scale(scale, scale);
            g.translate(-195, -238);
        }
        this.model =
            !this.flat &&
            (fitting?.draw(
                g,
                b,
                this.trying ? p : undefined,
                this.angle,
                now,
                bounce,
                wide,
            ) ??
                false);
        if (!this.model)
            drawDressed(
                g,
                b,
                images,
                195,
                (wide ? footY - 100 : 238 - 67) - 6 * bounce,
                (wide ? 255 : 173) + 10 * bounce,
                this.trying ? p : undefined,
            );
        g.restore();
        if (this.model || this.flat)
            button(
                348,
                wide ? 30 : 26 - lift,
                52,
                35,
                this.flat ? '立体' : '图集',
                'view',
                '#fffde5dd',
                '#365d3f',
                13,
            );
        const job = b.job + '  Lv.' + b.level;
        if (wide) {
            pill(g, 99, 78, 192, 22, 11, '#225942cc');
            label(g, armorName(mastery(b.job)) + '精通 ' + masteryCount(inv, b.job) + '/4' +
                (this.model ? ' · 横拖角色转身' : ''), 195, 89, 12, PAPER, 182);
        }
        if (p && wide) pill(g, 126, 44, 138, 30, 15, '#fffbe2');
        if (p)
            button(
                195,
                wide ? 59 : 64 - lift,
                wide ? 135 : 177,
                wide ? 27 : 34,
                job +
                    (wide
                        ? ''
                        : this.trying
                          ? ' · 还原'
                          : inv.worn[p.slot] === p.id
                            ? ' · 预览卸下'
                            : ' · 试穿'),
                'try',
                '#225942df',
                PAPER,
                14,
            );
        else label(g, job, 195, 66 - lift, 15, INK);
        const barX = wide ? 17 : 81;
        if (wide) pill(g, 16, 348, 358, 36, 18, '#fffef4');
        pill(
            g,
            barX,
            statY - (wide ? 16.5 : 16),
            390 - barX * 2,
            wide ? 33 : 32,
            18,
            '#f8eddaed',
        );
        C.affixes.forEach((k, i) => {
            const x = wide ? 76 + i * 119 : 119 + i * 76;
            if (wide && i) {
                g.fillStyle = '#67694250';
                g.fillRect(x - 60, statY - 9, 1, 18);
            }
            if (wide)
                icon(
                    g,
                    atlas,
                    ['sword', 'shield', 'heart'][i],
                    x - 39,
                    statY,
                    24,
                );
            label(
                g,
                C.labels[k] +
                    ' ' +
                    (this.trying && p ? this.future[k] : this.totals[k]),
                x + (wide ? 12 : 0),
                statY,
                wide ? 16 : 12,
                '#415238',
                wide ? 81 : 73,
            );
        });
        const size = bagSize(inv),
            full = size >= C.capacity;
        label(
            g,
            (full ? '背包已满 ' : '背包  ') + size + '/' + C.capacity,
            81,
            panelY + 22,
            16,
            full ? '#a9513c' : INK,
        );
        if (!wide)
            button(
                222,
                panelY + 22,
                82,
                35,
                this.quality ? '品质优先' : '最新优先',
                'sort',
                PAPER,
                TEAL,
                13,
            );
        const sortFill = g.createLinearGradient(0, panelY + 5, 0, panelY + 39);
        sortFill.addColorStop(0, '#8ac961');
        sortFill.addColorStop(1, '#407e31');
        if (wide) pill(g, 272, panelY + 3, 94, 39, 18, '#fffef3');
        button(
            319,
            panelY + 22,
            91,
            35,
            wide ? '整理' : '更多 ›',
            'more',
            wide ? sortFill : PAPER,
            wide ? PAPER : TEAL,
            14,
        );
        if (!wide)
            keys.forEach((name, i) =>
                button(
                    66 + i * 86,
                    303,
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
                wide ? 60 + (i % 5) * 67.5 : 57 + (i % 5) * 69,
                wide
                    ? 469 + Math.floor(i / 5) * 66
                    : 348 + Math.floor(i / 5) * 50,
                list[this.page * COUNT + i],
            );
        if (wide) {
            const jade = g.createLinearGradient(0, 651, 0, 689);
            jade.addColorStop(0, '#82bf48');
            jade.addColorStop(1, '#306c27');
            button(paging ? 59 : 103, 670, paging ? 96 : 172, 38, '一键穿戴', 'outfit', jade, PAPER, 16);
            button(paging ? 331 : 287, 670, paging ? 96 : 172, 38, '快捷分解', 'batch', '#ffe3a0', '#693d18', 16);
            if (this.page) button(129, 670, 36, 37, '‹', 'previous', PAPER, INK, 20);
            if (this.page + 1 < pages) button(261, 670, 36, 37, '›', 'next', PAPER, INK, 20);
            if (unread) button(195, 670, 90, 36, '新装备 ×' + unread, 'unread', '#ffe08a', INK, 13);
            else if (pages > 1) {
                pill(g, 153, 654, 84, 32, 16, PAPER);
                label(g, this.page + 1 + ' / ' + pages, 195, 670, 14, INK);
            }
        } else if (pages > 1) {
            if (this.page) button(68, footer, 81, 36, '上一页', 'previous');
            if (this.page + 1 < pages)
                button(322, footer, 81, 36, '下一页', 'next');
        }
        if (!wide && unread) {
            const page = pages > 1 ? '   ' + (this.page + 1) + '/' + pages : '';
            button(
                195,
                footer,
                150,
                36,
                '新装备 ×' + unread + page + '  ›',
                'unread',
                '#ffe08a',
                '#663c12',
                14,
            );
        } else if (!wide && pages > 1)
            label(g, this.page + 1 + ' / ' + pages, 195, footer, 14, INK);
        else if (!p) {
            pill(g, 70, footer - 12, 250, 24, 12, '#fff9e6de');
            label(
                g,
                !list.length
                    ? '该分类暂无装备'
                    : this.model
                      ? '横拖角色转身 · 轻点角色试穿或还原'
                      : '点击已穿戴装备查看详情',
                195,
                footer,
                13,
                MUTED,
            );
        }
        if (!wide) {
            if (p) {
                const worn = inv.worn[p.slot] === p.id;
                const y = this.sheetY;
                const end = 687 + extra;
                const roomy = (end - y - 179) / 128;
                const gold = g.createLinearGradient(0, y, 0, end);
                gold.addColorStop(0, '#ffdb85');
                gold.addColorStop(0.5, '#d4a75d');
                gold.addColorStop(1, '#ffe6b4');
                pill(g, 3, y, 384, end - y, 24, gold);
                pill(g, 5, y + 2, 380, end - y - 4, 22, '#fffbef');
                pill(g, 174, y + 6, 42, 4, 2, '#d1b78f');
                this.buttons.push({
                    x: 366,
                    y: y + 21,
                    w: 46,
                    h: 42,
                    action: 'fold',
                });
                pill(g, 351, y + 6, 29, 28, 14, '#f7ebd2');
                label(g, '⌄', 366, y + 15, 23, '#a27634');
                const side = 63 + roomy * 28;
                const left = 25 + side;
                const tile = images.wardrobe_items.width / 5;
                const cell = wardrobeCell(p, b.isMage);
                const tint = g.createLinearGradient(
                    0,
                    y + 12,
                    0,
                    y + 12 + side,
                );
                tint.addColorStop(0, BORDER[p.quality]);
                tint.addColorStop(0.85, TINT[p.quality]);
                tint.addColorStop(1, BORDER[p.quality]);
                pill(g, 15, y + 13, side, side, 17, '#dabd8c');
                pill(g, 15, y + 11, side, side, 17, tint);
                g.drawImage(
                    images.wardrobe_items,
                    (cell % 5) * tile,
                    Math.floor(cell / 5) * tile,
                    tile,
                    tile,
                    17,
                    y + 13,
                    side - 4,
                    side - 4,
                );
                const titleY = y + 24 + roomy * 9;
                label(
                    g,
                    jobName(pieceName(p), b.job),
                    (left + 229) / 2,
                    titleY,
                    18 + roomy * 3,
                    INK,
                    225 - left,
                );
                pill(g, 231, titleY - 10, 48, 20, 10, TINT[p.quality]);
                label(g, C.qualities[p.quality], 255, titleY, 13, INK);
                label(g, 'Lv.' + p.level, 313, titleY, 14, INK, 58);
                const outfit = inv.worn.slice();
                outfit[p.slot] = p.id;
                const trained = masteryCount({ ...inv, worn: outfit }, b.job);
                const stats = pieceStats(p, b.job, trained === 4);
                const line = C.affixes
                    .filter((k) => stats[k])
                    .map((k) => C.labels[k] + ' +' + stats[k])
                    .join('  ');
                const affix = p.armor
                    ? armorName(mastery(b.job)) + '精通 ' + trained + '/4'
                    : p.amount
                    ? C.labels[p.affix] + '词条 +' + C.units[p.affix] * p.amount
                    : '无额外词条';
                const charm = p.enchant ? C.cards[p.enchant].name : '未附魔';
                label(
                    g,
                    line + '  ·  ' + affix + '  ·  ' + charm,
                    (left + 373) / 2,
                    y + 44 + roomy * 17,
                    13 + roomy,
                    MUTED,
                    373 - left,
                );
                const equipped = inv.items.find(
                    (it) => it.id === inv.worn[p.slot],
                );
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
                const gains =
                    after > pieces && C.setBonus.some((n) => n === after);
                const oldCount =
                    equipped && equipped.set !== p.set
                        ? count(equipped.set)
                        : 0;
                const change =
                    pieces === after ? String(pieces) : pieces + '→' + after;
                const lost =
                    equipped && C.setBonus.some((n) => n === oldCount)
                        ? C.sets[equipped.set] + oldCount + '件失效'
                        : '';
                const down = worn && C.setBonus.some((n) => n === pieces);
                const badge = [
                    gains ? '激活' + after + '件套' : down ? '套装降档' : '',
                    lost,
                ]
                    .filter(Boolean)
                    .join(' · ');
                const setY = y + 64 + roomy * 25;
                const warning = down || !!lost;
                const badgeWidth = badge.length > 7 ? 132 : 86;
                const right = badge ? 369 - badgeWidth : 373;
                pill(
                    g,
                    left,
                    setY - 10 - roomy * 4,
                    373 - left,
                    20 + roomy * 8,
                    11,
                    warning ? '#ffeadb' : '#dff5e8',
                );
                label(
                    g,
                    C.sets[p.set] + '套装  ' + change + ' 件',
                    (left + right) / 2,
                    setY,
                    13 + roomy,
                    warning ? '#963d25' : '#146346',
                    right - left - 6,
                );
                if (badge) {
                    pill(
                        g,
                        right + 2,
                        setY - 9 - roomy * 3,
                        badgeWidth,
                        18 + roomy * 6,
                        10,
                        warning ? '#ac4428' : '#09865a',
                    );
                    label(
                        g,
                        badge,
                        right + 2 + badgeWidth / 2,
                        setY,
                        12 + roomy,
                        PAPER,
                        badgeWidth - 6,
                    );
                }
                const action = worn ? '卸下' : equipped ? '替换' : '穿戴';
                const buttonH = 36 + roomy * 14;
                const actionY = end - 6 - roomy * 9 - buttonH / 2;
                const boxY = y + 79 + roomy * 39;
                const boxH = actionY - buttonH / 2 - boxY - 5 - roomy * 9;
                pill(g, 15, boxY, 360, boxH, 13, '#ecdcbf');
                pill(g, 16, boxY + 1, 358, boxH - 2, 12, '#fff8ea');
                pill(g, 17, boxY - 4, 48, 16, 8, '#ffe6aa');
                label(g, action + '后', 41, boxY + 4, 11, INK);
                C.affixes.forEach((key, i) => {
                    const x = 83 + i * 112;
                    const before = this.totals[key],
                        after = this.future[key];
                    const delta = after - before;
                    if (i)
                        pill(g, x - 56, boxY + 9, 1, boxH - 18, 0, '#e5d3af');
                    label(
                        g,
                        C.labels[key],
                        x,
                        boxY + boxH * 0.23,
                        13 + roomy * 3,
                        INK,
                    );
                    label(
                        g,
                        delta ? (delta > 0 ? '+' : '') + delta : '不变',
                        x,
                        boxY + boxH * 0.54,
                        18 + roomy * 9,
                        delta > 0
                            ? '#008454'
                            : delta < 0
                              ? '#b94027'
                              : '#706f67',
                        105,
                    );
                    label(
                        g,
                        delta ? before + ' → ' + after : String(before),
                        x,
                        boxY + boxH * 0.83,
                        12 + roomy * 2,
                        MUTED,
                        105,
                    );
                });
                const jade = g.createLinearGradient(
                    0,
                    actionY - buttonH / 2,
                    0,
                    actionY + buttonH / 2,
                );
                jade.addColorStop(0, '#20b99d');
                jade.addColorStop(0.25, '#008f81');
                jade.addColorStop(1, '#00685f');
                pill(g, 18, actionY - buttonH / 2, 120, buttonH, 16, INK);
                button(
                    78,
                    actionY,
                    117,
                    buttonH - 3,
                    '',
                    'lock',
                    PAPER,
                    INK,
                    16,
                );
                label(g, p.locked ? '解锁' : '锁定', 89, actionY, 16, INK);
                g.save();
                g.beginPath();
                g.arc(p.locked ? 52 : 57, actionY - 3, 5, Math.PI, 2 * Math.PI);
                g.lineWidth = 2;
                g.strokeStyle = INK;
                g.stroke();
                g.restore();
                pill(g, 45, actionY - 3, 14, 11, 3, INK);
                pill(g, 51, actionY, 2, 5, 1, PAPER);
                button(
                    261,
                    actionY,
                    222,
                    buttonH,
                    !worn && p.level > b.level ? '需要 Lv.' + p.level : worn && full ? '满包' : action,
                    'toggle',
                    (worn ? full : p.level > b.level) ? MUTED : jade,
                    PAPER,
                    19,
                );
            } else label(g, '拾取装备后，在这里比较属性', 195, 627, 16, MUTED);
        }
        if (this.more) {
            this.buttons = [];
            pill(g, 0, 0, 390, 693, 0, 'rgba(14,46,52,.44)');
            pill(g, 15, 514, 360, 170, 20, PAPER);
            label(
                g,
                wide
                    ? '背包整理'
                    : p
                      ? jobName(pieceName(p), b.job)
                      : '背包整理',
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
                '快捷分解',
                'batch',
                '#ffe8d9',
                '#a54a31',
            );
            button(328, 547, 62, 40, '返回', 'more');
            if (wide) {
                button(
                    195,
                    592,
                    324,
                    36,
                    this.quality ? '按获取时间排序' : '按品质排序',
                    'sort',
                    '#e0efe1',
                    '#356444',
                );
                keys.forEach((name, i) =>
                    button(
                        69 + i * 84,
                        642,
                        77,
                        40,
                        name,
                        { tab: i as Tab },
                        this.tab === i ? TEAL : '#e0efe1',
                        this.tab === i ? PAPER : INK,
                    ),
                );
                g.restore();
                return;
            }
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
            pill(g, 82, statY - 16, 226, 33, 14, INK);
            label(g, this.message, 195, statY, 14, PAPER, 215);
        }
        if (this.forge) drawForge(g, b, p, this.forge, this.card);
        this.quick?.draw(g, b, images.wardrobe_items);
        g.restore();
    }
}
