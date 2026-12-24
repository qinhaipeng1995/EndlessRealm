import { GEAR as C } from '../../configs/equipment.ts';
import type { GearState } from '../../shared/equipment.ts';
import { armorName, gearStats, jobName, mastery, masteryCount, pieceName, type Piece } from '../../shared/equipment.ts';
import { quickPreview, recommend, recycleList, type Quick } from '../../shared/loadout.ts';
import { loadText, load, lighter } from '../../shared/weight.ts';
import { wearContext, protectedGear } from '../../shared/equipment.ts';
import { drawProtected, badge, emblem, frame } from './swapPanel.ts';
import { icon } from './icon.ts';
import { wardrobeCell } from '../wardrobeItems.ts';
import { label, pill } from './hud.ts';

const INK = '#5b3c21', GREEN = '#377925', RED = '#a3321f', GOLD = '#e1ab54';
const COLORS = ['#dde4e4', '#ade48e', '#92d4ff', '#d1a0f4', '#ffb373', '#ffe069'];
const MODES = ['balanced', 'attack', 'survival'] as const;
export type BagState = { inventory: GearState; level: number; job: string; isMage: boolean; extras?:number[] };
type Hit = { name?: string; x: number; y: number; w: number; h: number; run: () => void };

// 对金币变化保持预览，任何装备实例变化要求玩家重新比较。
export class QuickBag {
    private hits: Hit[] = [];
    get targets(): readonly Hit[] { return this.hits; }
    private command!: Quick;
    private page = 0;
    private hint = '';
    private asking = false;
    private protectedItem?: Piece;
    private optional = new Set<number>();
    private include: number[] = [];
    private slots = false;
    private items: Piece[] = [];
    private worn: number[] = [];
    private revision = -1;
    private level = 0;
    private job = '';
    private stale = false;
    private chosen = new Set<number>();
    private stones = 0;
    private rareCount = 0;
    private result?: Quick | 'cancel';
    mode: Quick['mode'];
    quality: number;
    slot: number;
    constructor(b: BagState, mode: Quick['mode'], quality = -1, slot = -1) {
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
    private refresh(b: BagState) {
        this.page = 0;
        this.optional.clear();
        this.include = [];
        this.protectedItem = undefined;
        this.hint = '';
        this.asking = this.slots = this.stale = false;
        const { inventory: s, level, job } = b;
        this.revision = s.revision;
        this.job = job; this.level = level;
        const rare = this.quality >= 2, q = this.quality === 3 ? -1 : this.quality;
        this.command = {
            type: 'quick', context:wearContext(job,level,b.extras?.[3]), mode: this.mode, slot: this.slot, rare, quality: q,
            preview: quickPreview(s, level, job, this.mode, rare, this.slot, q),
        };
        if (this.mode === 'recycle') {
            const guarded=s.items.filter(p=>protectedGear(s,p.id)||lighter(s,p,job)).map(p=>p.id);
            const eligible = recycleList(s, level, job, rare, this.slot, q, guarded);
            for (const p of eligible) if (guarded.includes(p.id)) this.optional.add(p.id);
            const chosen = eligible.filter(p => !this.optional.has(p.id));
            this.chosen = new Set(chosen.map((p) => p.id));
            this.stones = chosen.reduce((sum, p) => sum + p.quality + 1, 0);
            this.rareCount = chosen.filter((p) => p.quality === 2).length;
            this.items = s.items.filter((p) => this.slot < 0 || p.slot === this.slot)
                .sort((a,b) => this.rank(b)-this.rank(a) || (s.swaps?.length ?
                    Number(s.worn.includes(a.id))-Number(s.worn.includes(b.id)) || b.id-a.id : 0));
        } else {
            this.worn = recommend(s, level, job, this.mode);
            this.items = this.worn.flatMap((id, slot) =>
                s.items.filter((p) => p.id === id && id !== s.worn[slot]));
        }
    }
    private rank(p:Piece) {
        return this.optional.has(p.id) ? 2 : Number(this.chosen.has(p.id));
    }
    private toggleOld(p: Piece,b: BagState) {
        const selected=this.chosen.has(p.id);
        if (selected) this.chosen.delete(p.id); else this.chosen.add(p.id);
        this.include = [...this.optional].filter(id => this.chosen.has(id));
        this.stones += (selected?-1:1)*(p.quality+1);
        if(p.quality===2)this.rareCount+=selected?-1:1;
        this.hint = (selected?'已取消 · ':'已选保护装备 · ')+jobName(pieceName(p),b.job)+(selected?'':' · 再点可取消');
        this.protectedItem=undefined;
        const a=this.command;
        a.include=this.include;
        a.preview=quickPreview(b.inventory,b.level,b.job,a.mode,a.rare,a.slot,a.quality,this.include);
    }
    private changed(b: BagState) {
        const a = this.command;
        return a.context!==wearContext(b.job,b.level,b.extras?.[3]) || a.preview !== quickPreview(b.inventory, b.level, b.job, a.mode, a.rare, a.slot, a.quality, this.include);
    }
    touch(x: number, y: number, b: BagState) {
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
    private reason(p: Piece, b: BagState) {
        if (this.chosen.has(p.id)) return '已选 · 晶石 +' + (p.quality + 1);
        if (p.id === 1) return '初始装备';
        if (b.inventory.worn.includes(p.id)) return '已穿戴';
        if (p.locked) return '已锁定';
        if (p.plus) return '已强化';
        if (p.polished || p.fail) return '已培养';
        if (p.enchant) return '已附魔';
        if (p.quality > 2) return '仅限单件分解';
        if (b.level < C.unlock.salvage) return C.unlock.salvage + ' 级开启';
        if ((this.command.quality !== -1 && p.quality !== this.quality) ||
            (p.quality === 2 && !this.command.rare)) return '未选该品质';
        return '推荐装备';
    }
    draw(g: CanvasRenderingContext2D, b: BagState, atlas: HTMLImageElement, icons?:HTMLImageElement | HTMLCanvasElement) {
        const s = b.inventory, recycle = this.mode === 'recycle';
        const guarded = recycle && (!!s.swaps?.length || !!this.optional.size);
        if (this.command.context!==wearContext(b.job,b.level,b.extras?.[3]) || s.revision !== this.revision || b.level !== this.level || b.job !== this.job) {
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
            if (run) this.hits.push({ name: t, x, y, w, h, run });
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
        if (!guarded || this.stale || (this.asking && !this.include.length)) {
            g.fillStyle = '#182b2999';
            g.fillRect(-1500, -1500, 3390, 3693);
        }
        const special = this.protectedItem;
        if (!this.stale && special) {
            drawProtected(g,atlas,special,b.isMage,b.job,!protectedGear(s,special.id));
            const close=()=>{this.protectedItem=undefined;};
            this.hits.push({name:'继续保护',x:110,y:569,w:160,h:50,run:close},{x:346,y:221,w:44,h:44,run:close},
                {name:'仅本次选中',x:280,y:569,w:160,h:50,run:()=>this.toggleOld(special,b)});
            return;
        }
        if (!this.stale && this.asking && this.include.length) {
            const selected=this.items.filter(p=>this.include.includes(p.id));
            const hasLight=selected.some(p=>!protectedGear(s,p.id));
            const top = 170 + (4-Math.ceil(selected.length/2))*56;
            frame(g,hasLight?'确认分解保护装备':'确认分解旧装',top,609,false);
            selected.forEach((p,i)=>{
                const x=selected.length===1 ? 195 : 111+168*(i%2), y=top+75+Math.floor(i/2)*56;
                tile(p,x-55,y,40);
                text(jobName(pieceName(p),b.job),x+21,y,13,INK,107);
            });
            text((hasLight?'含保护装备 ':'含旧装 ')+selected.length+' 件 · 稀有 '+this.rareCount+' 件 · 共 '+this.chosen.size+' 件',195,455,15);
            text('分解后无法找回，也不能再换回',195,493,16,RED);
            button('返回清单',110,555,148,()=>{this.asking=false;},false,46);
            button('仍要分解',277,555,156,()=>{this.result={...this.command,confirmedOld:true};},true,46,true);
            return;
        }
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
        if (guarded) {
            frame(g,'快捷分解',157,649);
            this.hits.push({x:346,y:182,w:44,h:44,run:cancel});
        } else {
        card(146, 410);
        pill(g, 100, 129, 190, 44, 22, GOLD);
        pill(g, 102, 131, 186, 40, 20, '#ffedc5');
        text(recycle ? '快捷分解' : '一键穿戴', 195, 151, 21);
        button('×', 347, 164, 36, cancel);
        }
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
            button('‹', 52, guarded?520:455, 38, () => flip(-1));
            button('›', 338, guarded?520:455, 38, () => flip(1));
        }
        const page = pages > 1 ? '  ' + (this.page + 1) + '/' + pages : '';
        if (recycle) {
            ['普通', '精良', '稀有'].forEach((name, i) => {
                const checked = this.quality === i || this.quality === 3 || (this.quality === -1 && i < 2);
                button((checked ? '✓ ' : '') + name, 63 + 75 * i, guarded?221:205, 71, () => {
                    if (i === 2) this.quality = checked ? -1 : this.quality === -1 ? 3 : 2;
                    else if (this.quality === i) this.quality = -1;
                    else if (this.quality === -1 || this.quality === 3) this.quality = 1 - i;
                    else this.quality = i;
                    this.refresh(b);
                }, checked);
            });
            button((C.slots[this.slot] ?? '全部部位') + ' ▾', 306, guarded?221:205, 101, () => { this.slots = true; });
            pill(g, 28, guarded?249:233, 334, guarded?195:167, 15, '#ecdabc');
            list.forEach((p, i) => {
                const x = 65 + (i % 5) * 65, y = guarded?284+Math.floor(i/5)*61:262 + Math.floor(i / 5) * 54;
                const selected = this.chosen.has(p.id);
                const marked = this.optional.has(p.id);
                if (guarded) pill(g,x-26,y-26,52,52,11,selected?'#78af34':marked?'#047e75':'#eee0c5');
                tile(p, x, y, 49, !selected && !marked);
                const light=marked && !protectedGear(s,p.id);
                if(marked && !selected && light) {
                    pill(g,x-24,y+7,48,19,8,GREEN);
                    text('可提速',x,y+16,12,'#fff');
                } else if (marked && !selected) badge(g,x,y+18);
                else {
                pill(g, x + 6, y + 6, 20, 18, 7, selected ? GREEN : '#635951');
                text(selected ? '✓' : p.locked ? '锁' : '保', x + 16, y + 15, 12, '#fff');
                }
                this.hits.push({ name: jobName(pieceName(p), b.job) + (marked && !selected ? light?' 可提速':' 刚换下' : ' ' + this.reason(p,b)), x, y, w: 56, h: 53, run: () => {
                    if(marked) {
                        if (selected) this.toggleOld(p,b);
                        else if(this.include.length>=8)this.hint='每次最多选中 8 件保护装备';
                        else this.protectedItem=p;
                        return;
                    }
                    this.hint = '#' + p.id + ' ' + jobName(pieceName(p), b.job) + ' · ' + this.reason(p, b);
                } });
            });
            if (!list.length) text('这个部位暂无装备', 195, 314);
            if (guarded) {
                pill(g,30,452,330,37,12,'#dff3d7');
                const help = !this.hint && this.optional.size && !!s.swaps?.length;
                if(help)emblem(g,71,470,26);
                text(this.hint || (help?'刚换下的旧装已跳过 · 点盾牌查看':this.optional.size?'已跳过可提速装备 · 点格子查看':'点装备查看保护原因'),help?210:195,470,14,'#116252',help?247:313);
                text('已选 '+count+' 件',114,520,16,GREEN,86);
                if(icons)icon(g,icons,'stone',172,520,24);
                text('晶石 +'+this.stones,222,520,16,GREEN,74);
                text(page.trim(),284,520,14,INK,44);
                text('分解后无法找回',195,555,13,RED);
            } else {
            text(this.hint || '点装备查看保护原因 · 分解后无法找回', 195, 418, 13);
            text(count ? '已选 ' + count + ' 件    晶石 +' + this.stones + page :
                '没有可分解装备' + page, 195, 455, 16, count ? GREEN : INK, 234);
            }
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
                '更换 ' + count + ' 件') + page, 195, 448, 13, INK, 224);
            text(loadText(load(s),load(future),b.job,b.extras?.[3]??0),195,477,14,INK);
        }
        const bottom=guarded?605:514;
        button('取消', 110, bottom, guarded?158:138, cancel, false, guarded?46:42);
        button(recycle ? '确认分解' : '确认穿戴', guarded?280:272, bottom, 157, count ? () => {
            if (recycle && (this.rareCount || this.include.length)) this.asking = true;
            else this.result = this.command;
        } : undefined, true, guarded?46:42);
    }
}
