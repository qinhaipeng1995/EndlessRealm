import { Paper, blue, ink, teal, gold, white, cream, tone, type Tap } from './adventureArt.ts';
import { casterIcon } from '../casters.ts';
import { GEAR as G } from '../../configs/equipment.ts';
import { SKILLS as S } from '../../configs/skills.ts';
import { WAVES } from '../../configs/waves.ts';
import { RULES } from '../../configs/battle.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import { bagSize } from '../../shared/equipment.ts';
import { regionAt } from '../../shared/world.ts';
import { total } from '../../shared/journal.ts';
import type { Battle } from '../../shared/battle.ts';
import { learnedMask, type SkillGoal } from '../skillGoal.ts';
import { Spoils } from './spoils.ts';

const titles = [
    '踏上旅途',
    '第一把武器',
    '学会一组合招',
    '挑战首领',
    '第一次强化',
    '选择转职方向',
    '唤醒职业之力',
];
const icons = ['fire', 'bolt', 'sword', 'moon', 'star', 'jade_sword', 'heart', '', 'frost'];
const colors = ['#19b9a6', '#9865dd', '#519bdf', '#ee9a34'];
const recipes = S.fusion.recipes;
const fmt = (v: number) =>
    Math.round(v)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const pad = (v: number) => String(Math.floor(v)).padStart(2, '0');
export function milestones(b: Battle) {
    return [
        !!(b.level > 1 || b.xp > 0),
        b.inventory.items.some((p) => p.slot === 0) || !!b.inventory.worn[0],
        !!learnedMask(b),
        Object.values(b.bossRecords).some((r) => r.count > 0),
        !!((b.milestones ?? 0) & 1) || b.inventory.items.some((p) => p.plus > 0),
        !b.novice,
        !!((b.milestones ?? 0) & 2) || b.awakened > 0,
    ];
}
export type Chapter = 'guide' | 'stats';
export class JournalPaper extends Paper {
    goals?: SkillGoal;
    gardenScale = 1;
    spoils = new Spoils();
    quiet = false;
    chapter: Chapter = 'guide';
    private tabNo = 0;
    private listPage = 0;
    private focus = -1;
    private pairId = -1;
    private change = false;
    private folded = false;
    private lastFlags = -1;
    private done = -1;
    private until = 0;
    private band = -1;
    private warnUntil = 0;
    resetBook() {
        this.lastFlags = this.band = -1;
        this.warnUntil = this.until = 0;
        this.folded = false;
        this.spoils.dismiss();
    }
    chooseChapter(c: Chapter) {
        this.chapter = c;
        this.tabNo = this.listPage = 0;
        this.focus = this.pairId = -1;
        this.change = false;
    }
    seal(x: number, y: number, w: number, label: string,style='') {
        const g = this.g;
        g.save();
        g.translate(x + w / 2, y + 22);
        for (const d of [1, -1]) {
            g.save();
            g.scale(d, 1);
            for (let i = 0; i < 3; i++) {
                const a = w / 2 - 14;
                g.beginPath();
                g.moveTo(a, 3 + i * 5);
                g.quadraticCurveTo(a + 23, -6 + i * 8, a + 48 - i * 6, -27 + i * 13);
                g.quadraticCurveTo(a + 39 - i * 6, 4 + i * 6, a, 13 + i * 4);
                g.fillStyle = ['#ffec9c', '#ffd261', '#e89a33'][i];
                g.fill();
                g.strokeStyle = cream;
                g.lineWidth = 1.4;
                g.stroke();
            }
            g.restore();
        }
        g.restore();
        this.box(x, y + 3, w, 44, 21, '#b17430');
        this.box(x, y, w, 43, 21, style==='violet'?'#ad64d4':style==='fire'?'#fe8b39':'#1d9990',style==='violet'?'#542c75':style==='fire'?'#9e2718':'#074544', '#ffe49e', 2);
        this.text(x + 10, y + 9, w - 20, label, 18, '#fff2c9');
    }
    protected prize(strip: boolean, onAction: Tap, onRecipe: Tap, shards: number, goal: number) {
        const u = this.spoils,
            r = u.receipt!;
        const compact = (u.compact = strip && !u.expanded);
        const set = r.set ?? this.b.world.spirit?.set;
        const left = u.detail;
        this.seal(140, 136, 170, WAVES.monsters[r.source].name + ' · 击败');
        if (compact) {
            this.panel(39, 411, 312, 78);
            if (u.piece) this.item(u.piece, 50, 421, 56);
            else this.obj('coin', 52, 422, 52);
            this.text(114, 420, 172, u.title, 16, blue, 'left');
            this.sub(114, 449, 172, u.status + ' ' + left, 13, gold);
            this.btn(282, 426, 56, 41, '展开', () => (u.expanded = true), 'sun', 14);
            this.hit(39, 411, 240, 78, () => (u.expanded = true));
            return;
        }
        // 给待选条和觉醒圆钮分别留出操作区。
        const small = strip || (!this.b.novice && this.b.level >= RULES.awakenAt);
        const y = small ? 323 : 353;
        this.panel(14, y, 362, small ? 173 : 194);
        if (u.piece) this.item(u.piece, 27, y + 12, 68);
        else this.obj(r.blank ? 'jade_armor' : 'coin', 30, y + 14, 62);
        this.text(103, y + 12, 161, u.title, 18, tone[u.piece?.quality ?? r.blank ?? 4], 'left');
        this.text(103, y + 39, 155, u.status, 14, u.showsFull ? '#b23c17' : teal, 'left');
        this.sub(103, y + 59, 161, left || '个人奖励', 13);
        this.btn(272, y + 22, 89, 43, u.action, onAction, 'sun');
        this.hit(24, y + 6, 245, 76, onAction);
        this.card(28, y + 87, 333, 34, '#f5e9cc');
        for (const [i, s] of [
            '金币 +' + r.gold,
            '晶石 +' + r.stones,
            G.cards[r.card].name + ' +1',
        ].entries()) {
            const x = 32 + i * 111;
            this.obj(['coin', 'stone', 'fire'][i], x, y + 93, 22);
            this.text(x + 24, y + 95, 82, s, 13, gold, 'left');
        }
        if (set !== undefined) {
            this.friend(6, 28, y + 129, 31);
            this.text(62, y + 135, 111, G.sets[set] + '碎片  +3', 14, blue, 'left');
            this.text(171, y + 128, 83, shards + ' / ' + goal, 13, teal);
            this.meter(173, y + 149, 80, shards / goal, 5);
            this.tag(269, y + 132, 87, '查配方 ›', onRecipe);
        } else this.text(25, y + 132, 336, '奖励已入账', 14, teal);
        if (!small)
            this.text(
                26,
                y + 167,
                338,
                u.showsFull
                    ? '先腾出一格，再靠近拾取'
                    : left
                      ? '走近拾取 · 查看地图不会延长保留时间'
                      : '物品按实际去向结算',
                13,
                gold,
            );
        this.meter(74, y + (small ? 164 : 185), 242, u.remaining / FEEDBACK.bountyMs, 4);
    }
    private leader() {
        return WAVES.leaders[
            Math.floor(Math.max(0, this.b.wave - 1) / WAVES.bossEvery) % WAVES.leaders.length
        ];
    }
    private mark(i: number, x: number, y: number, w: number) {
        if (!i) this.cut('camp', 0, 2, x, y, w);
        else if (i === 3) {
            const k = this.leader();
            this.cut('bosses', WAVES.leaders.indexOf(k), 3, x, y, w);
        } else if (i === 4) this.friend(2, x, y, w);
        else this.obj(['', 'sword', 'blaze', '', '', 'volta', 'ember'][i], x, y, w);
    }
    protected suggestion(show: Tap, settings: Tap, hidden: boolean) {
        const b = this.b;
        const free = G.capacity - bagSize(b.inventory);
        const band = free <= 0 ? 3 : free <= 2 ? 2 : free <= 5 ? 1 : 0;
        const now = Date.now();
        if (band !== this.band) {
            this.warnUntil = band > this.band && band === 2 ? now + 3200 : 0;
            this.band = band;
        }
        if (
            hidden ||
            this.quiet ||
            !b.started ||
            b.warning ||
            b.enemies.some((e) => e.warning) ||
            b.world.waypoint
        )
            return;
        if (band) this.badge(309, 134, 71, 26, free ? '余 ' + free + ' 格' : '已满', 'gold', 13);
        if (now < this.warnUntil) {
            this.badge(103, 88, 203, 42, '背包剩 ' + free + ' 格 · 自动设置 ›', 'gold', 14, settings);
            return;
        }
        const flags = milestones(b);
        const mask = flags.reduce((n, v, i) => n | (+v << i), 0);
        if (mask !== this.lastFlags) {
            const was = this.lastFlags;
            this.lastFlags = mask;
            if (was >= 0 && mask & ~was) {
                this.done = flags.findIndex((v, i) => v && !(was & (1 << i)));
                this.until = now + 2500;
            }
        }
        const complete = now < this.until;
        const i = complete ? this.done : flags.indexOf(false);
        if (i < 0) return;
        if (this.folded) {
            this.box(110, 86, 42, 42, 17, '#0b7064', '#17453f', '#ffdb78', 2);
            this.mark(i, 114, 90, 34);
            this.hit(109, 83, 46, 49, () => (this.folded = false));
            return;
        }
        this.box(103, 82, 204, 50, 17, '#185d59f5', '#113a3af5', '#ffdf8c', 1.5);
        this.mark(i, 108, 88, 37);
        this.text(
            148,
            86,
            122,
            complete ? '✓ ' + titles[i] : i === 3 ? '挑战' + WAVES.monsters[this.leader()].name : titles[i],
            14,
            '#ffedac',
            'left',
        );
        this.sub(148, 106, 122, complete ? '已完成 · 查看足迹' : this.note(i), 11, white);
        this.text(271, 94, 30, '⌃', 17, white);
        this.hit(103, 82, 165, 50, show);
        this.hit(268, 82, 40, 50, () => (this.folded = true));
    }
    private note(i: number) {
        const b = this.b;
        return [
            '移动并拾取经验球',
            '3 级后拾取初始武器',
            '两种原技能各升至 2 级',
            regionAt(b.world, b.player).name +
                ' · 第 ' +
                b.wave +
                ' / ' +
                Math.ceil(b.wave / WAVES.bossEvery) * WAVES.bossEvery +
                ' 波',
            '10 级后拜访强化师',
            '15 级解锁',
            '转职后达到 30 级并觉醒',
        ][i];
    }
    protected journalView(
        online: boolean,
        leave: Tap,
        route: (i: number) => void,
        notify: (s: string) => void,
    ) {
        const guide = this.chapter === 'guide',
            b = this.b;
        const garden = this.images.wardrobe_garden ?? this.images.meadow;
        const g = this.g;
        const w = 390 * this.gardenScale,
            h = 693 * this.gardenScale;
        g.drawImage(garden, (390 - w) / 2, (693 - h) / 2, w, h);
        g.fillStyle = '#0a302f3d';
        g.fillRect((390 - w) / 2, (693 - h) / 2, w, h);
        this.text(57, 29, 276, guide ? '冒险手册' : '战斗统计', 23, white);
        this.btn(15, 21, 44, 42, '‹', leave, 'ghost', 25);
        this.btn(
            314,
            21,
            61,
            42,
            guide ? '战报' : '手册',
            () => this.chooseChapter(guide ? 'stats' : 'guide'),
            'ghost',
            15,
        );
        if (guide) {
            const flags = milestones(b),
                current = flags.indexOf(false);
            const i = current < 0 ? 7 : current;
            this.friend(4, 143, 52, 104);
            this.badge(249,84,117,37,'区域图册 ›','green',14,()=>route(7));
            this.panel(14, 160, 362, 516);
            this.seal(85, 135, 220, regionAt(b.world, b.player).name + ' · 初次远行');
            this.text(32, 189, 151, '冒险足迹', 16, teal, 'left');
            this.text(185, 190, 169, '已完成 ' + flags.filter(Boolean).length + ' / 7', 14, ink, 'right');
            this.box(48, 239, 3, 321, 1, '#e1d2b5');
            for (let k = 0; k < 7; k++) {
                const y = 218 + k * 54,
                    active = k === i,
                    done = flags[k];
                if (active) this.card(26, y, 338, 52, '#fff1c6', '#e9a431');
                this.box(
                    36,
                    y + 13,
                    27,
                    27,
                    14,
                    done ? '#31cfa2' : active ? '#ffbe43' : '#ecdfc7',
                    done ? '#087668' : active ? '#fda12f' : '#ecdfc7',
                );
                this.text(36, y + 16, 27, done ? '✓' : k + 1, 15, done ? white : gold);
                this.mark(k, 69, y + 5, 42);
                this.text(
                    118,
                    y + 5,
                    162,
                    k === 3 && !done ? '挑战' + WAVES.monsters[this.leader()].name : titles[k],
                    15,
                    active ? gold : blue,
                    'left',
                );
                this.sub(118, y + 26, 172, this.note(k), 12);
                this.text(
                    289,
                    y + 16,
                    65,
                    done ? '已完成' : active ? '当前' : '稍后',
                    13,
                    done ? teal : active ? gold : ink,
                );
                if (active || k === 2 || k===3 || k>=5)
                    this.hit(26, y, 338, 52, () =>
                        k === 2
                            ? (this.pairId = (this.goals?.target ?? -1) >= 0 ? this.goals!.target : 4)
                            : route(k),
                    );
            }
            this.text(
                31,
                598,
                328,
                online ? '好友房 · 战斗继续，各战区单独计波' : '各战区独立计波，已完成的目标自动跳过',
                12,
                ink,
            );
            this.btn(
                32,
                621,
                326,
                42,
                [
                    '继续冒险',
                    '查看地图',
                    '追踪合招',
                    '查看首领战区',
                    '拜访强化师',
                    '查看转职',
                    '觉醒条件',
                    '区域图册',
                ][i],
                () => {
                    if (i === 2) this.pairId = (this.goals?.target ?? -1) >= 0 ? this.goals!.target : 4;
                    else route(i);
                },
            );
            if (this.pairId >= 0) {
                this.taps = [];
                this.box(0, 0, 390, 693, 0, '#082d38a8');
                this.panel(25, 179, 340, 329);
                const r = recipes[this.pairId],
                    tracked = this.goals?.target ?? -1;
                this.obj(r.icon, 165, 198, 60);
                this.text(44, 259, 302, r.name, 21, teal);
                for (const [n, k] of [r.source, r.carrier].entries())
                    this.tag(
                        49 + n * 151,
                        306,
                        140,
                        (b.isMage ? S.mageNames : S.swordNames)[k] + ' ' + b.skills[k] + ' / 2',
                    );
                this.btn(
                    46,
                    351,
                    67,
                    40,
                    '‹',
                    () => {
                        this.pairId = (this.pairId + 5) % 6;
                        this.change = false;
                    },
                    'ghost',
                    22,
                );
                this.btn(
                    277,
                    351,
                    67,
                    40,
                    '›',
                    () => {
                        this.pairId = (this.pairId + 1) % 6;
                        this.change = false;
                    },
                    'ghost',
                    22,
                );
                this.text(
                    115,
                    360,
                    160,
                    this.change ? '替换当前追踪？' : tracked === this.pairId ? '已追踪' : '任选一组合招',
                    14,
                    gold,
                );
                this.btn(
                    46,
                    432,
                    126,
                    45,
                    '返回',
                    () => {
                        this.pairId = -1;
                        this.change = false;
                    },
                    'ghost',
                );
                this.btn(
                    181,
                    432,
                    163,
                    45,
                    this.change ? '确认换追踪' : tracked === this.pairId ? '取消追踪' : '追踪目标',
                    () => {
                        if (!this.change && tracked >= 0 && tracked !== this.pairId) {
                            this.change = true;
                            return;
                        }
                        const msg = this.goals?.track(this.pairId);
                        notify(msg || (tracked === this.pairId ? '已取消追踪' : '已追踪 · ' + r.name));
                        this.pairId = -1;
                        this.change = false;
                    },
                );
            }
            return;
        }
        const j = b.journal,
            last = this.tabNo === 1,
            loot = this.tabNo === 2;
        const snapshot = last ? j?.last : j;
        const damage = snapshot?.damage ?? [],
            sum = total(damage),
            time = (snapshot?.elapsed ?? 0) / 1000;
        this.box(15, 90, 360, 165, 27, '#126559', '#0b373d', '#ffe6a4', 2);
        const pic = this.images[b.isMage ? 'mage' : 'hero'];
        if (pic && !casterIcon(this.g,pic,b.job,228,80,137)) this.g.drawImage(pic, 0, 0, pic.width, pic.height, 228, 80, 137, 137);
        this.text(
            32,
            105,
            211,
            last && j?.last
                ? WAVES.monsters[j.last.kind].name + ' · 最近击败'
                : regionAt(b.world, b.player).name + ' · ' + b.job,
            17,
            cream,
            'left',
        );
        this.text(32, 134, 151, fmt(sum), 32, '#ffda71', 'left');
        this.text(175, 151, 53, '总伤害', 13, '#ffda71');
        this.text(32, 184, 217, '战斗用时   ' + pad(time / 60) + ':' + pad(time % 60), 14, white, 'left');
        this.panel(14, 215, 362, 460);
        for (const [i, name] of ['本次冒险', '最近首领', '战利品'].entries())
            this.tab(29 + i * 112, 233, 108, name, this.tabNo === i, () => {
                this.tabNo = i;
                this.focus = -1;
                this.listPage = 0;
            });
        if (!snapshot) this.text(30, 417, 330, j ? '还没有击败首领' : '等待同步', 18, teal);
        else if (loot) {
            this.text(34, 290, 314, '本次所得', 17, blue, 'left');
            for (const [i, n] of [
                j.gold,
                j.stones,
                j.stored,
                j.worn,
                j.broken,
                j.blanks,
                j.shards,
            ].entries()) {
                const y = 324 + 36 * i;
                this.obj(['coin', 'stone', 'bag', 'armor', 'shield', 'star', 'xp'][i], 35, y - 3, 30);
                this.text(
                    76,
                    y,
                    201,
                    ['金币', '晶石', '装备入包', '自动穿戴', '自动分解', '装备胚', '首领碎片'][i],
                    15,
                    blue,
                    'left',
                );
                this.text(272, y, 77, fmt(n), 16, teal, 'right');
            }
            this.text(30, 581, 330, '未拾取不计入，自动分解所得已计入晶石', 13, ink);
        } else {
            for (const [i, n] of (last
                ? [sum, damage.filter(Boolean).length]
                : [j.kills, j.peak, j.explored]
            ).entries()) {
                const x = 30 + i * 111 + (last ? 50 : 0);
                this.text(x, 286, 109, fmt(n), 21, teal);
                this.text(
                    x,
                    317,
                    109,
                    (last ? ['有效伤害', '伤害来源'] : ['击败', '最高连斩', '新探区块'])[i],
                    13,
                    ink,
                );
            }
            this.text(32, 350, 164, '伤害来源', 16, blue, 'left');
            this.text(201, 352, 156, '有效伤害占比', 13, ink, 'right');
            const list = damage
                .map((n, i) => ({ n, i }))
                .filter((d) => d.n > 0)
                .sort((a, b) => b.n - a.n);
            const pages = Math.ceil(list.length / 4);
            if (!sum) this.text(34, 456, 322, '尚未造成伤害', 17, teal);
            for (const [row, { n, i }] of list.slice(this.listPage * 4, this.listPage * 4 + 4).entries()) {
                const y = 381 + row * 47,
                    r = recipes[i - 10],
                    ratio = n / sum;
                const name =
                    r?.name ||
                    (b.isMage ? S.mageNames : S.swordNames)[i] ||
                    ['召唤物', '御剑飞刃', '流血'][i - 4];
                this.obj(r?.icon || (i === 2 && b.isMage ? 'star' : icons[i]), 32, y, 36);
                this.text(75, y, 113, name, 14, blue, 'left');
                this.text(187, y, 97, fmt(n), 14, ink, 'right');
                this.text(
                    288,
                    y + 6,
                    67,
                    (ratio * 100).toFixed(this.focus === i ? 1 : 0) + '% ›',
                    14,
                    teal,
                    'right',
                );
                this.box(75, y + 25, 209, 7, 4, '#e6d9bb');
                this.box(75, y + 25, Math.max(2, 209 * ratio), 7, 4, colors[row]);
                this.hit(28, y - 5, 334, 46, () => (this.focus = this.focus === i ? -1 : i));
            }
            if (pages > 1)
                this.tag(268, 576, 88, this.listPage + 1 + ' / ' + pages + ' ›', () => {
                    this.listPage = (this.listPage + 1) % pages;
                    this.focus = -1;
                });
            this.text(
                30,
                579,
                pages > 1 ? 231 : 330,
                this.focus < 0
                    ? '合招附加伤害单列，原技能不重复计入'
                    : (this.focus >= 10 ? '合招追加' : '实际扣血') +
                          ' ' +
                          fmt(damage[this.focus]) +
                          ' / ' +
                          fmt(sum),
                13,
                gold,
            );
        }
        this.text(27, 601, 336, online ? '个人战报 · 好友房战斗继续' : '本次冒险 · 仅统计本人', 11, ink);
        this.btn(30, 620, 155, 43, '冒险手册', () => this.chooseChapter('guide'), 'ghost');
        this.btn(198, 620, 161, 43, '继续冒险', leave);
    }
}
