import { RULES as R } from '../../configs/battle.ts';
import type { SkillGoal } from '../skillGoal.ts';
import { SKILLS as S } from '../../configs/skills.ts';
import type { Battle } from '../../shared/battle.ts';
import { damageLabel, info, skillLine, jobHint } from '../skillInfo.ts';
import { pill, label } from './hud.ts';
import {
    pairRow,
    pairChoice,
    pairSummary,
    type PairChoice,
    signs,
    progressHint,
    STAGES,
} from '../fusionInfo.ts';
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

function marker(g:CanvasRenderingContext2D,x:number,y:number,color:string){
    g.save();
    g.strokeStyle=color;g.lineWidth=1.8;
    g.beginPath();g.arc(x,y,6.6,0,Math.PI*2);
    for(const i of [-1,1]){
        g.moveTo(x+i*5,y);g.lineTo(x+i*10,y);
        g.moveTo(x,y+i*5);g.lineTo(x,y+i*10);
    }
    g.stroke();
    pill(g,x-2.5,y-2.5,5,5,2.5,color);
    g.restore();
}
export class SkillBook {
    private selected = 2;
    private merging = false;
    private recipe = 0;
    private page = 0;
    private owner: Battle;
    private preview?: PairChoice;
    private note = '';
    private busy = false;
    result(error = '') {
        this.preview = undefined;
        this.busy = false;
        this.note = error || '搭配已更新，原技能等级保留';
    }
    get fusion() {
        return this.merging ? S.fusion.recipes[this.recipe] : undefined;
    }
    private readonly advanced: boolean;
    private changing=false;
    private focusGoal() {
        if(!this.goal)return;
        const i=this.goal.focus();
        if(i>=0||this.goal.target>=0){
            this.recipe=i>=0?i:this.goal.target;
            this.page=S.fusion.tabs.findIndex(list=>list.some(id=>id===this.recipe));
        }
        this.goal.seen(this.page);
    }
    private goal?:SkillGoal;
    constructor(b: Battle,goal?:SkillGoal) {
        this.goal=goal;
        if(goal?.unread){this.merging=true;this.focusGoal()}
        this.advanced = !b.novice;
        this.owner = b;
    }
    touch(
        x: number,
        y: number,
    ): 'close' | 'career' | 'cards' | number | PairChoice | undefined {
        if (this.busy) return;
        if(this.changing){
            if(Math.abs(x-195)<=145){
                if(y>=358&&y<=405)this.note=this.goal!.track(this.recipe);
                else if(y<410||y>459)return;
                this.changing=false;
            }
            return;
        }
        if (this.preview) {
            if (y >= 614 && y <= 673 && x >= 22 && x <= 368 && x > 199) {
                this.busy = true;
                return this.preview;
            }
            if ((y >= 614 && y <= 673 && x >= 22 && x <= 191) || y < 60)
                this.preview = undefined;
            return;
        }
        if (Math.abs(x - 288) <= 29 && Math.abs(y - 35) <= 22) {
            if (this.fusion) return this.fusion.carrier;
            const i = this.selected;
            return (
                S.combos.find((c) => c.active === i || c.passive === i)
                    ?.active ?? 2
            );
        }
        if (Math.abs(x - 348) <= 23 && Math.abs(y - 35) <= 23) return 'close';
        if (x < 23 || x > 367) return;
        if (y >= 63 && y <= 108) {
            if (this.advanced && x >= 296) return 'career';
            const was = this.merging;
            this.merging = x >= (this.advanced ? 159 : 195);
            if(!was&&this.merging)this.focusGoal();
            return;
        }
        if (this.merging) {
            this.note = '';
            if (y >= 113 && y <= 157) {
                this.page = x >= 195 ? 1 : 0;
                const tracked=this.goal?.target??-1;
                this.recipe = S.fusion.tabs[this.page].some(i=>i===tracked)?tracked:S.fusion.tabs[this.page][0];
                this.goal?.seen(this.page);
                return;
            }
            for (const [j, id] of S.fusion.tabs[this.page].entries()) {
                if (Math.abs(y - (231 + j * 121)) < 57) {
                    this.recipe = id;
                    return;
                }
            }
            if (y >= 615 && y <= 672) {
                if (this.goal && x < 169) {
                    if(this.goal.target>=0&&this.goal.target!==this.recipe)this.changing=true;
                    else this.note=this.goal.track(this.recipe);
                    return;
                }
                if(x<176)return;
                const row = pairRow(this.owner, this.recipe);
                if (row.tier && !row.equipped)
                    this.preview = pairChoice(this.owner, this.recipe);
                else return this.owner.points?'cards':row.recipe.carrier;
            }
            return;
        }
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
        if(!this.preview){
            pill(g, 258, 14, 60, 42, 15, TEAL);
            label(g, '演示', 288, 35, 16, PAPER);
        }
        pill(g, 327, 14, 42, 42, 15, PAPER);
        label(g, '×', 348, 35, 24, INK);
        const tab = this.advanced ? 136 : 172;
        pill(g, 23, 64, tab * 2, 44, 15, '#c7e7df');
        pill(g, this.merging ? 23 + tab : 26, 67, tab - 3, 38, 13, TEAL);
        label(
            g,
            '技能与进化',
            23 + tab / 2,
            86,
            15,
            this.merging ? MUTED : PAPER,
        );
        label(
            g,
            '合并升级',
            23 + tab * 1.5,
            86,
            15,
            this.merging ? PAPER : MUTED,
        );
        if (this.advanced) {
            pill(g, 299, 64, 68, 44, 14, '#ffe59a');
            label(g, '试招', 333, 86, 16, INK);
        }
        if (this.merging) {
            const preview = this.preview;
            const focus = pairRow(b, this.recipe);
            const target=this.goal?.target??-1;
            const tracked=target===this.recipe;
            pill(g, 23, 114, 344, 43, 14, '#c4e3d8');
            for (let i = 0; i < 2; i++) {
                if (this.page === i)
                    pill(g, 26 + 170 * i, 117, 168, 37, 12, TEAL);
                label(
                    g,
                    i ? '元素系' : '月轮系',
                    110 + i * 170,
                    136,
                    15,
                    this.page === i ? PAPER : INK,
                );
            }
            for(let i=0;i<2;++i){
                if(S.fusion.tabs[i].some(id=>id===target))
                    marker(g,151+170*i,136,i===this.page?PAPER:TEAL);
                if(this.goal?.has(i))pill(g,170+i*170,122,10,10,5,'#f47837');
            }
            for (const [j, id] of S.fusion.tabs[this.page].entries()) {
                const {
                    recipe: r,
                    tier,
                    equipped,
                    enable,
                    status,
                    parts,
                } = pairRow(b, id, preview);
                const top = 175 + 121 * j;
                const active = preview ? enable : id===this.recipe,
                    selected = id === this.recipe;
                if (active || selected)
                    pill(
                        g,
                        20,
                        top - 3,
                        350,
                        118,
                        18,
                        active ? '#da9b27' : TEAL,
                    );
                pill(g, 23, top, 344, 112, 15, '#fffdf5');
                const bg = active ? '#124651' : '#c4e3d8';
                pill(g, 23, top, 344, 55, 15, bg);
                g.fillStyle = bg;
                g.fillRect(23, top + 30, 344, 25);
                icon(g, images.gear, r.icon, 55, top + 30, 42);
                g.textAlign = 'left';
                label(
                    g,
                    r.name,
                    86,
                    top + 30,
                    17,
                    active ? '#ffdf91' : INK,
                    108,
                );
                if(id===target)marker(g,178,top+28,active?'#ffdf91':TEAL);
                g.textAlign = 'right';
                label(
                    g,
                    (tier ? STAGES[tier] + ' · ' : '') + status,
                    353,
                    top + 30,
                    14,
                    active ? PAPER : TEAL,
                    147,
                );
                g.textAlign = 'center';
                for (const [i, key] of parts.entries()) {
                    const x = 51 + i * 185;
                    icon(g, images.gear, info(b, key)[3], x, top + 84, 35);
                    if(ranks[key]<2)label(g,'缺 '+(2-ranks[key])+' 级',x+98,top+84,13,'#ac4e23',45);
                    label(
                        g,
                        signs[key] + ' ' + ranks[key],
                        x + 47,
                        top + 84,
                        16,
                        INK,
                        53,
                    );
                }
                label(g, '＋', 195, top + 84, 17, TEAL);
            }
            if (preview) {
                const [from, to] = pairSummary(b, preview);
                if(from.length<=4 && to.length<=4){
                    label(g,'停用',70,565,15,INK);
                    const old=S.fusion.recipes.find(r=>r.name===from);
                    if(old)icon(g,images.gear,old.icon,106,565,28);
                    label(g,from+'　→',175,565,15,INK);
                    label(g,'启用 '+to,291,565,15,TEAL);
                }else{
                    label(g,'停用 '+from,195,552,14,MUTED,333);
                    label(g,'启用 '+to,195,574,16,INK,333);
                }
                label(g,'技能等级与冷却保留',195,598,14,TEAL);
                pill(g, 23, 620, 167, 48, 15, '#c6e7db');
                label(g, '取消', 107, 644, 16, INK);
                pill(g, 200, 620, 167, 48, 15, TEAL);
                label(
                    g,
                    this.busy ? '同步中…' : '确认替换',
                    283,
                    644,
                    16,
                    PAPER,
                );
            } else {
                label(
                    g,
                    this.note|| focus.recipe.effect,
                    195,
                    567,
                    14,
                    INK,
                    330,
                );
                label(
                    g,
                    tracked ? '追踪中 · '+progressHint(b,ranks,focus.recipe) : focus.tier === 3 && focus.equipped
                        ? '已满阶 · 可在演示中切换三阶对比'
                        : focus.tier && !focus.equipped
                          ? '每招只参加一组，同时最多两组'
                          : progressHint(b, ranks, focus.recipe),
                    195,
                    600,
                    14,
                    TEAL,
                    330,
                );
                if(tracked)pill(g,21,618,149,52,16,'#e9b549');
                pill(g,23,620,145,48,15,tracked?'#fff3cd':'#ffe299');
                marker(g,58,644,'#794902');
                label(g,tracked?'取消追踪':target>=0?'改追这招':'追踪目标',107,644,16,'#794902');
                pill(g,176,620,191,48,15,TEAL);
                label(g,focus.tier&&!focus.equipped?'预览替换 · '+focus.recipe.name:
                    b.points?'返回选卡':'演示 · '+focus.recipe.name,271,644,16,PAPER,178);
                if(this.changing){
                    g.fillStyle='#0e304c88';g.fillRect(0,0,390,693);
                    pill(g,32,222,326,252,24,'#e0f5ee');
                    label(g,'更换追踪目标？',195,255,20,INK);
                    label(g,S.fusion.recipes[target].name+' → '+focus.recipe.name,195,296,17,TEAL);
                    label(g,'当前战斗搭配不变',195,329,15,INK);
                    pill(g,52,359,286,44,14,TEAL);label(g,'确认改追',195,381,16,PAPER);
                    pill(g,52,412,286,44,14,PAPER);label(g,'取消',195,434,16,TEAL);
                }
            }
            g.restore();
            return;
        }
        pill(g, 23, 111, 344, 35, 12, '#164e64');
        label(
            g,
            advanced
                ? advanced[0]
                : R.promotionAt + ' 级转职 · ' + b.branches.join(' 或 '),
            195,
            120,
            13,
            PAPER,
            318,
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
            195,
            137,
            12,
            '#ffe59a',
            321,
        );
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
