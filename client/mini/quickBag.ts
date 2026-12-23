import { GEAR as C } from '../../configs/equipment.ts';
import type { Battle } from '../../shared/battle.ts';
import { armorName, gearStats, jobName, mastery, masteryCount, pieceName, type Piece } from '../../shared/equipment.ts';
import { quickPreview, recommend, recycleList, type Quick } from '../../shared/loadout.ts';
import { wardrobeCell } from '../wardrobeItems.ts';
import { label, pill } from './hud.ts';

const INK = '#5b3c21', GREEN = '#377925', RED = '#a3321f', GOLD = '#e1ab54';
const COLORS = ['#dde4e4', '#ade48e', '#92d4ff', '#d1a0f4', '#ffb373', '#ffe069'];
const MODES = ['balanced', 'attack', 'survival'] as const;
type Hit = { x: number; y: number; w: number; h: number; run: () => void };

// 对金币变化保持预览，任何装备实例变化要求玩家重新比较。
export class QuickBag {
    private hits: Hit[] = [];
    private command!: Quick;
    private page = 0;
    private hint = '';
    private asking = false;
    private slots = false;
    private items: Piece[] = [];
    private worn: number[] = [];
    private revision = -1;
    private stale = false;
    private chosen = new Set<number>();
    private stones = 0;
    private rareCount = 0;
    private result?: Quick | 'cancel';
    mode: Quick['mode'];
    quality: number;
    slot: number;
    constructor(b: Battle, mode: Quick['mode'], quality = -1, slot = -1) {
        this.mode = mode;
        this.quality = quality;
        this.slot = slot;
        this.refresh(b);
    }
    get success() {
        return this.mode === 'recycle'
            ? '已分解 ' + this.chosen.size + ' 件 · 晶石 +' + this.stones
            : '已一键穿戴';
    }
    // -1 普通及精良，3 三档全选。
    private refresh(b: Battle) {
        this.page = 0;
        this.hint = '';
        this.asking = this.slots = this.stale = false;
        const { inventory: s, level, job } = b;
        this.revision = s.revision;
        const rare = this.quality >= 2, q = this.quality === 3 ? -1 : this.quality;
        this.command = {
            type: 'quick', mode: this.mode, slot: this.slot, rare, quality: q,
            preview: quickPreview(s, level, job, this.mode, rare, this.slot, q),
        };
        if (this.mode === 'recycle') {
            const chosen = recycleList(s, level, job, rare, this.slot, q);
            this.chosen = new Set(chosen.map((p) => p.id));
            this.stones = chosen.reduce((sum, p) => sum + p.quality + 1, 0);
            this.rareCount = chosen.filter((p) => p.quality === 2).length;
            this.items = s.items.filter((p) => this.slot < 0 || p.slot === this.slot)
                .sort((a, b) => Number(this.chosen.has(b.id)) - Number(this.chosen.has(a.id)));
        } else {
            this.worn = recommend(s, level, job, this.mode);
            this.items = this.worn.flatMap((id, slot) =>
                s.items.filter((p) => p.id === id && id !== s.worn[slot]));
        }
    }
    private changed(b: Battle) {
        const a = this.command;
        return a.preview !== quickPreview(b.inventory, b.level, b.job, a.mode, a.rare, a.slot, a.quality);
    }
    touch(x: number, y: number, b: Battle) {
        const hit = this.hits.find((h) => Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2);
        if (!hit) return;
        this.hits = [];
        if (!this.stale && this.changed(b)) {
            this.stale = true;
            return;
        }
        hit.run();
        return this.result;
    }
    private reason(p: Piece, b: Battle) {
        if (this.chosen.has(p.id)) return '已选 · 晶石 +' + (p.quality + 1);
        if (p.id === 1) return '初始装备';
        if (b.inventory.worn.includes(p.id)) return '已穿戴';
        if (p.locked) return '已锁定';
        if (p.plus) return '已强化';
        if (p.fail) return '保底中';
        if (p.enchant) return '已附魔';
        if (p.quality > 2) return '仅限单件分解';
        if (b.level < C.unlock.salvage) return C.unlock.salvage + ' 级开启';
        if ((this.command.quality !== -1 && p.quality !== this.quality) ||
            (p.quality === 2 && !this.command.rare)) return '未选该品质';
        return '推荐装备';
    }
    draw(g: CanvasRenderingContext2D, b: Battle, atlas: HTMLImageElement) {
        const s = b.inventory, recycle = this.mode === 'recycle';
        if (s.revision !== this.revision) {
            this.stale ||= this.changed(b);
            this.revision = s.revision;
        }
        this.hits = [];
        const text = (t: string, x: number, y: number, size = 14, color = INK, w = 326) =>
            label(g, t, x, y, size, color, w);
        const button = (t: string, x: number, y: number, w: number, run?: () => void,
            active = false, h = 35, danger = false) => {
            const grad = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
            grad.addColorStop(0, active ? danger ? '#ef8842' : '#84ce32' : '#fffdf3');
            grad.addColorStop(1, active ? danger ? RED : GREEN : '#f2dbb6');
            pill(g, x - w / 2, y - h / 2 + 2, w, h, h / 2, '#c69c66');
            pill(g, x - w / 2, y - h / 2, w, h, h / 2, run ? grad : '#ded9cb');
            text(t, x, y, h >= 39 ? 17 : 14, run ? active ? '#fff' : INK : '#887f74', w - 9);
            if (run) this.hits.push({ x, y, w, h, run });
        };
        const tile = (p: Piece, x: number, y: number, d: number, off = false) => {
            const side = atlas.width / 5, n = wardrobeCell(p, b.isMage);
            pill(g, x - d / 2, y - d / 2, d, d, 10, COLORS[p.quality]);
            g.drawImage(atlas, n % 5 * side, Math.floor(n / 5) * side, side, side,
                x - d / 2, y - d / 2, d, d);
            if (off) pill(g, x - d / 2, y - d / 2, d, d, 10, '#71695988');
        };
        const cancel = () => { this.result = 'cancel'; };
        const card = (y: number, h: number) => {
            pill(g, 12, y + 4, 366, h, 25, '#51300c66');
            pill(g, 12, y, 366, h, 25, GOLD);
            pill(g, 15, y + 3, 360, h - 6, 22, '#fff3dd');
        };
        g.fillStyle = '#182b2999';
        g.fillRect(-1500, -1500, 3390, 3693);
        if (this.stale || this.asking) {
            card(245, 166);
            text(this.stale ? '背包已变化' : '再次确认分解', 195, 281, 20, RED);
            text(this.stale ? '原预览已失效，请重新比较' :
                '含稀有 ' + this.rareCount + ' 件，共 ' + this.chosen.size + ' 件，分解后无法找回', 195, 319);
            button('取消', 111, 368, 128, cancel);
            button(this.stale ? '重新预览' : '仍要分解', 270, 368, 145, () => {
                if (this.stale) this.refresh(b);
                else this.result = this.command;
            }, true, 40, !this.stale);
            return;
        }
        card(146, 410);
        pill(g, 100, 129, 190, 44, 22, GOLD);
        pill(g, 102, 131, 186, 40, 20, '#ffedc5');
        text(recycle ? '快捷分解' : '一键穿戴', 195, 151, 21);
        button('×', 347, 164, 36, cancel);
        if (this.slots) {
            text('筛选部位', 195, 211, 17);
            ['全部部位', ...C.slots].forEach((name, i) =>
                button(name, 87 + (i % 3) * 108, 272 + Math.floor(i / 3) * 62, 100, () => {
                    this.slot = i - 1;
                    this.refresh(b);
                }, this.slot === i - 1, 42));
            button('返回', 195, 487, 140, () => { this.slots = false; });
            return;
        }
        const per = recycle ? 15 : 2;
        const count = recycle ? this.chosen.size : this.items.length;
        const pages = Math.max(1, Math.ceil(this.items.length / per));
        const list = this.items.slice(this.page * per, (this.page + 1) * per);
        if (pages > 1) {
            const flip = (step: number) => {
                this.page = (this.page + step + pages) % pages;
                this.hint = '';
            };
            button('‹', 52, 455, 38, () => flip(-1));
            button('›', 338, 455, 38, () => flip(1));
        }
        const page = pages > 1 ? '  ' + (this.page + 1) + '/' + pages : '';
        if (recycle) {
            ['普通', '精良', '稀有'].forEach((name, i) => {
                const checked = this.quality === i || this.quality === 3 || (this.quality === -1 && i < 2);
                button((checked ? '✓ ' : '') + name, 63 + 75 * i, 205, 71, () => {
                    if (i === 2) this.quality = checked ? -1 : this.quality === -1 ? 3 : 2;
                    else if (this.quality === i) this.quality = -1;
                    else if (this.quality === -1 || this.quality === 3) this.quality = 1 - i;
                    else this.quality = i;
                    this.refresh(b);
                }, checked);
            });
            button((C.slots[this.slot] ?? '全部部位') + ' ▾', 306, 205, 101, () => { this.slots = true; });
            pill(g, 28, 233, 334, 167, 15, '#ecdabc');
            list.forEach((p, i) => {
                const x = 65 + (i % 5) * 65, y = 262 + Math.floor(i / 5) * 54;
                const selected = this.chosen.has(p.id);
                tile(p, x, y, 49, !selected);
                pill(g, x + 6, y + 6, 20, 18, 7, selected ? GREEN : '#635951');
                text(selected ? '✓' : '保', x + 16, y + 15, 12, '#fff');
                this.hits.push({ x, y, w: 56, h: 51, run: () => {
                    this.hint = '#' + p.id + ' ' + jobName(pieceName(p), b.job) + ' · ' + this.reason(p, b);
                } });
            });
            if (!list.length) text('这个部位暂无装备', 195, 314);
            text(this.hint || '点装备查看保护原因 · 分解后无法找回', 195, 418, 13);
            text(count ? '已选 ' + count + ' 件    晶石 +' + this.stones + page :
                '没有可分解装备' + page, 195, 455, 16, count ? GREEN : INK, 234);
        } else {
            MODES.forEach((mode, i) => button(['综合提升', '攻击优先', '生存优先'][i],
                85 + 110 * i, 205, 104, () => { this.mode = mode; this.refresh(b); }, mode === this.mode));
            const future = { ...s, worn: this.worn };
            const before = gearStats(s, b.job), after = gearStats(future, b.job);
            pill(g, 27, 232, 336, 100, 16, '#f0dfc4');
            list.forEach((p, i) => {
                const old = s.items.find((v) => v.id === s.worn[p.slot]);
                const y = 257 + 49 * i;
                if (old) tile(old, 52, y, 40);
                text(old ? jobName(pieceName(old), b.job) : '空位', 128, y, 13, INK, 104);
                text('→', 195, y, 19, GREEN);
                tile(p, 232, y, 40);
                text(jobName(pieceName(p), b.job), 307, y, 13, INK, 101);
            });
            if (!count) text('目前已是最佳搭配', 195, 282, 17);
            C.affixes.forEach((key, i) => {
                const diff = after[key] - before[key], x = 85 + 110 * i;
                text(C.labels[key] + ' ' + (diff > 0 ? '+' : '') + diff,
                    x, 350, 15, diff > 0 ? GREEN : diff < 0 ? RED : INK, 106);
                text(before[key] + ' → ' + after[key], x, 372, 14, INK, 104);
            });
            const sets = C.sets.map((name, index) => {
                const n = (ids: number[]) => s.items.filter((p) => p.set === index && ids[p.slot] === p.id).length;
                const prev = n(s.worn), next = n(this.worn);
                const lost = C.setBonus.some((v) => v <= prev && v > next);
                return name + ' ' + prev + '→' + next + (lost ? '降档' : '');
            });
            text(sets.join('   '), 195, 399, 13);
            text(armorName(mastery(b.job)) + '精通 ' + masteryCount(s, b.job) + '/4 → ' +
                masteryCount(future, b.job) + '/4', 195, 422, 15, GREEN);
            const locked = s.items.filter((p) => p.locked && s.worn.includes(p.id));
            text((locked.length ? '保留锁定 ' + locked.map((p) => C.slots[p.slot]).join('、') :
                '更换 ' + count + ' 件') + page, 195, 455, 13, INK, 224);
        }
        button('取消', 110, 514, 138, cancel, false, 42);
        button(recycle ? '确认分解' : '确认穿戴', 272, 514, 157, count ? () => {
            if (recycle && this.rareCount) this.asking = true;
            else this.result = this.command;
        } : undefined, true, 42);
    }
}
