import type { Battle } from '../../shared/battle.ts';
import { AD } from '../../configs/incentives.ts';
import { GEAR } from '../../configs/equipment.ts';
import { WAVES } from '../../configs/waves.ts';
import {
    balance,
    commitGift,
    free,
    dayKey,
    requestGift,
    reason,
    livingBoss,
    type Daily,
    type Grant,
} from '../../shared/incentives.ts';
import { nearbyCamp } from '../../shared/camps.ts';
import { bagSize, jobName, pieceName } from '../../shared/equipment.ts';
import { strengthen, readShop } from '../../shared/workshop.ts';
import type { Adventure } from './adventure.ts';
import {
    Paper,
    cream,
    white,
    blue,
    teal,
    gold,
    ink,
    red,
    violet,
    mint,
    type Tap,
    type Images,
} from './adventureArt.ts';
import type { VideoResult } from '../rewardVideo.ts';
import { skillChoice } from '../skillChoice.ts';

type Options = {
    get: () => Battle;
    peer: () => Daily | undefined;
    write: (b: Battle) => boolean;
    solo: () => boolean;
    wake: () => void;
    redraw?: () => void;
    play?: () => Promise<VideoResult>;
    load?: () => void;
};
const names = [
    '',
    '再战首领',
    '首领补给箱',
    '精灵的赠礼',
    '强化师的馈赠',
    '技能三选一',
    '精灵寻物',
];
const colors = ['', '#cd4831', '#098879', '#188e62', '#8452bf', '#2965a0', '#187f85'];
const limits = ['', '今日复活', '今日开箱', '今日广告赠礼', '今日补给', '本段额外刷新', '今日委托'];
const kinds: Grant[] = ['coins', 'revive', 'box', 'crystal', 'forge', 'roll', 'lost'];
const gifts: Grant[] = ['coins', 'crystal', 'grip', 'essence'];
const rewards = [
    '金币 ×' + AD.dailyGold,
    '晶石 ×' + AD.crystals,
    '握芯 ×' + AD.grips,
    '强化精粹 ×' + AD.essence,
];
type Session = { b: Battle; stamp: string; k: Grant; id: number };
export class GiftPanel extends Paper {
    view = 0;
    private opts: Options;
    private current?: Session;
    private cached?: Daily;
    private notice = '';
    private id = 0;
    private mapId = 0;
    private dismissed?: object;
    private locked = 0;
    private pick?: (i: number) => void;
    private back?: Tap;
    private original?: Battle;
    private risk = false;
    private receipt = '';
    private until = 0;
    constructor(opts: Options) {
        super();
        this.opts = opts;
    }
    get playing() {
        return !!this.current;
    }
    // 只有当前端已配置且宿主支持激励视频时，才会传入播放器。
    private get hasVideo() {
        return typeof this.opts.play === 'function';
    }
    private available(n: number) {
        return this.hasVideo || n === 3 || n === 5;
    }
    private show(n: number, b: Battle, id = 0, back?: Tap) {
        if (!this.available(n)) return;
        this.view = n;
        this.original = b;
        this.id = id;
        this.notice = '';
        this.back = back;
        this.taps = [];
        this.reload();
        this.opts.load?.();
        this.opts.wake();
    }
    private reload() {
        try {
            this.cached = this.opts.peer();
        } catch {
            this.notice = '存档不可用，请检查后重试';
        }
    }
    reset() {
        this.view = this.mapId = 0;
        this.current = undefined;
        this.taps = [];
        this.original = undefined;
        this.back = this.pick = undefined;
    }
    suspend() {
        // 原生播放可能切换前后台。清掉旧点击区，等待宿主明确的关闭回调。
        this.taps = [];
    }
    private close = () => {
        if (this.view === 1) this.dismissed = this.b.defeat ?? livingBoss(this.b);
        this.reset();
        this.opts.wake();
    };
    private exit = () => {
        const back = this.back;
        this.close();
        back?.();
    };
    private request(k: Grant) {
        if (
            this.current ||
            (!free(k) && !this.hasVideo) ||
            Date.now() < this.locked ||
            !this.opts.solo() ||
            this.b !== this.opts.get()
        )
            return;
        try {
            this.cached = this.opts.peer();
            const r = reason(this.b, k, this.cached, this.id);
            if (r) {
                this.notice = r;
                return;
            }
            const job: Session = {
                b: this.b,
                k,
                id: this.id,
                stamp: requestGift(this.b, k, this.id),
            };
            this.current = job;
            if (free(k)) this.finish(job, 'complete');
            else if (this.opts.play)
                this.opts.play().then(
                    (v) => this.finish(job, v),
                    () => this.finish(job, 'error'),
                );
        } catch {
            this.current = undefined;
            this.notice = '暂时不可用，未扣次数';
        }
        this.opts.wake();
    }
    private finish(job: Session, outcome: VideoResult) {
        if (!job || this.current !== job) return;
        this.taps = [];
        this.current = undefined;
        this.locked = Date.now() + 350;
        const { b, k, id, stamp } = job;
        try {
            if (!this.opts.solo() || b !== this.opts.get() || b !== this.original)
                return this.reset();
            this.cached = this.opts.peer();
            if (outcome !== 'complete') {
                this.notice =
                    outcome === 'cancel' ? '未看完广告，未扣次数' : '广告暂不可用，未扣次数';
                return;
            }
            const problem = commitGift(b, k, stamp, this.cached, this.opts.write, id);
            if (problem) {
                this.notice = problem;
                return;
            }
            if (k === 'revive') {
                this.close();
                return;
            }
            if (k === 'lost') {
                this.close();
                this.receipt = '遗失箱 ' + id + ' 已找回 · 原物已入包';
                this.until = Date.now() + 2400;
                if (this.opts.redraw) setTimeout(this.opts.redraw, 2420);
                return;
            }
            this.notice =
                k === 'box'
                    ? '补给已到账 · 金币 +200　晶石 +3'
                    : k === 'forge'
                      ? '强化精粹 +3 · 未自动强化'
                      : gifts.includes(k)
                        ? rewards[gifts.indexOf(k)] + ' 已领取'
                        : '已更换一组 · 请选择技能';
        } catch {
            this.notice = '领取异常，请核对存档';
        } finally {
            this.opts.wake();
        }
    }
    // 地图只有选中本人的具体箱子且身在营地时才显示委托，原导航键仍然可用。
    map(
        g: CanvasRenderingContext2D,
        images: Images,
        b: Battle,
        chest?: Battle['lost']['chests'][number],
    ) {
        this.mapId = 0;
        if (!this.hasVideo || !chest || !nearbyCamp(b) || !this.opts.solo()) return;
        this.mapId = chest.id;
        this.begin(g, images, b);
        this.badge(110, 66, 170, 38, '精灵寻物 · 箱 ' + chest.id + '　›', 'green', 15);
        this.end();
    }
    mapTap(x: number, y: number) {
        if (!this.hasVideo || !this.mapId || x < 110 || x > 280 || y < 61 || y > 109) return false;
        const b = this.b,
            id = this.mapId;
        this.mapId = 0;
        this.show(6, b, id);
        return true;
    }
    decorate(a: Adventure, strip: boolean, risk: boolean) {
        const b = a.b;
        if (!this.opts.solo() || this.view) return;
        if (!b.hp) {
            if (!this.hasVideo) return;
            const boss = livingBoss(b);
            if (boss && !boss.adRevived && !b.downMs && this.dismissed !== (b.defeat ?? boss))
                this.show(1, b, 0, () =>
                    a.send({ type: 'revive' }, (error) => {
                        if (error) a.message = error;
                    }),
                );
            return;
        }
        this.dismissed = undefined;
        if (this.until > Date.now()) {
            a.badge(111, 77, 204, 39, this.receipt, 'green', 14);
        }
        const boxes = this.hasVideo && b.benefits.day === dayKey() ? b.benefits.boxes.length : 0;
        if (a.page === 'gate' || a.page === 'town') {
            const gate = a.page === 'gate';
            const x = gate ? 22 : 136,
                y = gate ? 494 : 360;
            if (gate) a.friend(4, 38, 425, 76);
            a.badge(x, y, 116, 39, '每日赠礼　›', 'green', 15, () => this.show(3, b));
            if (boxes)
                a.badge(
                    gate ? 22 : 136,
                    gate ? 553 : 410,
                    116,
                    39,
                    '补给箱 ×' + boxes,
                    'gold',
                    15,
                    () => this.show(2, b),
                );
            if (this.hasVideo && gate && b.lost.chests.length)
                a.badge(22, 610, 116, 39, '精灵寻物　›', '', 14, () =>
                    this.show(6, b, b.lost.chests.at(-1)!.id),
                );
        } else if (
            this.hasVideo &&
            a.page === 'boost' &&
            b.level >= GEAR.unlock.enhance &&
            nearbyCamp(b)
        ) {
            a.badge(91, 17, 157, 40, '营地 · 精粹补给　›', 'green', 15, () => {
                this.risk = risk;
                this.show(4, b, a.id);
            });
        } else if (!a.page && !b.warning) {
            const s = b.world.spirit;
            if (!strip && boxes && s && !s.away && s.until > b.timer)
                a.badge(145, 650, 216, 34, '额外补给已寄存营地', 'green', 14);
            if (
                strip &&
                b.points &&
                b.level >= 5 &&
                !a.spoils.visible &&
                !a.quiet &&
                (this.hasVideo || !b.benefits.rolls)
            ) {
                a.badge(
                    144,
                    nearbyCamp(b) || (s && !s.away) ? 488 : 522,
                    120,
                    40,
                    !b.benefits.rolls ? '免费换一组' : '刷新选项　›',
                    'green',
                    14,
                    () => {
                        this.pick = (i) =>
                            a.send(
                                { type: 'learn', index: i, spent: b.level - b.points },
                                (err) => {
                                    if (err) this.notice = err;
                                    else this.close();
                                },
                            );
                        this.show(5, b);
                    },
                );
            }
        }
    }
    touch(x: number, y: number) {
        if (!this.view) return false;
        if (!this.current) this.press(x, y);
        this.opts.wake();
        return true;
    }
    private head() {
        const n = this.view,
            g = this.g,
            c = colors[n],
            height = this.hasVideo ? 481 : n === 3 ? 237 : 398,
            t = n === 1 ? 160 : 145 + Math.floor((481 - height) / 2);
        g.fillStyle = n === 1 ? '#2a0e2499' : '#082f3c91';
        g.fillRect(-450, -500, 1290, 1693);
        this.offset(0, t);
        this.box(19, 4, 352, height + 1, 28, '#fff4bb', '#d48232', '#a86019', 2);
        this.panel(19, 0, 352, height);
        const deep = ['', '#701d2c', '#074541', '#104939', '#492976', '#12345d', '#0b4656'][n];
        this.box(24, 5, 342, 91, 22, c, deep, '#ffe6a2', 2);
        g.save();
        g.beginPath();
        g.rect(28, 7, 334, 88);
        g.clip();
        const light = g.createRadialGradient(195, 0, 6, 195, 0, 154);
        light.addColorStop(0, '#fff4af83');
        light.addColorStop(1, '#ffe69200');
        g.fillStyle = light;
        g.fillRect(28, 7, 334, 88);
        for (let i = -10; i < 11; i++) {
            g.beginPath();
            g.moveTo(195, 5);
            g.lineTo(195 + i * 36, 105);
            g.lineTo(213 + i * 36, 105);
            g.fillStyle = '#fff4c50c';
            g.fill();
        }
        g.restore();
        g.save();
        g.shadowColor = '#ffe38a';
        g.shadowBlur = 7;
        for (const x of [60, 85, 106, 260, 282, 303])
            this.text(
                x,
                x === 60 || x === 303 ? 39 : x === 85 || x === 282 ? 21 : 12,
                24,
                '✦',
                x === 85 || x === 282 ? 22 : 16,
                '#ffefaa',
            );
        g.restore();
        for (const sign of [-1, 1]) {
            g.save();
            g.translate(195, 75);
            g.scale(sign, 1);
            const f = g.createLinearGradient(0, -13, 0, 16);
            f.addColorStop(0, '#fff6bd');
            f.addColorStop(0.52, '#ffd374');
            f.addColorStop(1, '#d8862b');
            g.fillStyle = f;
            g.beginPath();
            g.moveTo(60, -7);
            g.lineTo(119, -20);
            g.lineTo(106, -2);
            g.lineTo(115, -2);
            g.lineTo(104, 10);
            g.lineTo(68, 14);
            g.fill();
            g.restore();
        }
        g.save();
        g.shadowColor = '#30170380';
        g.shadowBlur = 6;
        g.shadowOffsetY = 4;
        if (this.images.gifts) this.cut('gifts', n - 1, 3, 127, -76, 136);
        else if (n === 3 || n === 4 || n === 6) this.friend(n === 4 ? 2 : 4, 135, -65, 120);
        else this.obj(n === 1 ? 'heart' : n === 2 ? 'coin' : 'bolt', 142, -57, 106);
        g.restore();
        const w = names[n].length * 22 + 46;
        this.box(195 - w / 2, 59, w, 45, 24, '#c07e27', '#8b5528');
        this.box(195 - w / 2, 55, w, 45, 24, c, deep, '#fff1af', 2);
        this.text(202 - w / 2, 63, w - 14, names[n], 21, white);
        this.badge(323, 13, 34, 34, '×', '', 21, this.close);
    }
    private videoButton(k: Grant, text: string, x = 37, y = 358, w = 316, h = 46) {
        if (!this.hasVideo) return;
        const issue = reason(this.b, k, this.cached, this.id);
        const small = w < 150,
            compact = small ? '看广告' : '看广告 · ' + text;
        const msg = issue
            ? small
                ? balance(this.b, this.cached).left(k)
                    ? '明日再来'
                    : '已领取'
                : issue
            : '　 ' + compact;
        this.btn(x, y, w, h, msg, () => this.request(k), issue ? 'off' : 'sun', small ? 14 : 16);
        if (issue) return;
        const g = this.g,
            m = x + w / 2 - (small ? 37 : Math.min(112, compact.length * 7.65 + 11)),
            v = y + h / 2 - 8;
        this.box(m, v, 20, 16, 4, '#ffd779', '#ffcf59', gold, 2);
        g.fillStyle = gold;
        g.beginPath();
        g.moveTo(m + 8, v + 4);
        g.lineTo(m + 14, v + 8);
        g.lineTo(m + 8, v + 12);
        g.fill();
        for (let i = 0; i < 3; i++) this.box(m + 7 * i, v - 4, 5, 2, 1, gold);
    }
    private rule(txt: string, y: number) {
        this.card(38, y, 314, 38, this.view === 1 ? '#ffeadc' : mint, '#fffaf1');
        this.text(44, y + 9, 302, txt, 14, this.view === 1 ? red : teal);
    }
    private opening() {
        this.taps = [];
        this.offset(0, 0);
        this.box(-480, -480, 1360, 1693, 0, '#072d38ed');
        this.text(35, 106, 320, '正在打开广告…', 21, cream);
        if (this.images.gifts) this.cut('gifts', 2, 3, 84, 167, 222);
        else this.friend(4, 95, 169, 200);
    }

    draw(g: CanvasRenderingContext2D, b: Battle, images: Images, a: Adventure) {
        if (!this.view) return;
        if (!this.available(this.view) || !this.opts.solo() || b !== this.original) {
            this.reset();
            return;
        }
        this.begin(g, images, b);
        if (this.current) {
            this.opening();
            this.end();
            return;
        }
        const q = balance(b, this.cached),
            n = this.view,
            k = kinds[n],
            s = b.inventory;
        const heading = (txt: string) => this.text(38, 117, 314, txt, 15, ink);
        const note = (txt: string) =>
            this.text(38, 284, 314, this.notice || txt, 13, this.notice ? teal : ink);
        const player = b.player;
        this.head();
        if (n === 1 || n === 2 || n === 6) {
            const boss = livingBoss(b),
                chest = b.lost.chests.find((c) => c.id === this.id),
                box = q.boxes[0];
            if (n === 1 && boss) {
                this.text(
                    44,
                    117,
                    220,
                    '第 ' +
                        b.wave +
                        ' 波 · ' +
                        WAVES.monsters[boss.kind ?? 'king'].name +
                        '剩余生命',
                    15,
                    ink,
                    'right',
                );
                this.text(
                    268,
                    116,
                    56,
                    Math.ceil((100 * boss.hp) / boss.max) + '%',
                    17,
                    red,
                    'left',
                );
            }
            if (n === 2)
                heading(
                    box
                        ? '第 ' +
                              box.wave +
                              ' 波 · ' +
                              (WAVES.monsters[box.kind as keyof typeof WAVES.monsters]?.name ??
                                  '首领') +
                              '　|　营地暂存 ' +
                              q.boxes.length +
                              ' 箱'
                        : '今日寄存的补给已领完',
                );
            if (n === 6 && chest) {
                const many = b.lost.chests.length > 1;
                this.text(
                    many ? 36 : 45,
                    117,
                    many ? 135 : 171,
                    (nearbyCamp(b)?.name ?? '营地') + ' · 遗失箱 ' + chest.id,
                    14,
                    blue,
                );
                this.tag(
                    many ? 172 : 219,
                    114,
                    105,
                    '距营地 ' +
                        Math.round(Math.hypot(player.x - chest.x, player.y - chest.y) / 10) +
                        ' 米',
                );
                if (b.lost.chests.length > 1) {
                    const boxes = b.lost.chests;
                    this.badge(287, 107, 67, 36, '换一箱', '', 13, () => {
                        this.id = boxes[(boxes.indexOf(chest) + 1) % boxes.length].id;
                        this.notice = '';
                    });
                }
            }
            const values =
                n === 1
                    ? ['生命 回满', '原地保护 5 秒']
                    : n === 2
                      ? ['金币 ×' + AD.gold, '晶石 ×' + AD.stones]
                      : ['装备 ×' + (chest?.items.length ?? 0), '晶石 ×' + (chest?.stones ?? 0)];
            for (let i = 0; i < 2; i++) {
                const x = 38 + i * 162;
                this.box(x, 148, 152, 84, 15, '#fffefb', '#fff1d7', '#ead5a8');
                if (chest?.items.length && !i) this.item(chest.items[0], x + 51, 149, 50, true);
                else
                    this.obj(
                        (n === 1
                            ? ['heart', 'shield']
                            : n === 6
                              ? ['bag', 'stone']
                              : ['coin', 'stone'])[i],
                        x + 53,
                        151,
                        46,
                    );
                this.text(x + 6, 202, 140, values[i], 16, gold);
            }
            this.rule(
                n === 1
                    ? '本次首领挑战可原地复活 1 次'
                    : n === 2
                      ? '每击败一次首领，最多加领 1 箱'
                      : '1 次送回整箱原物，找回后原箱消失',
                240,
            );
            note(
                n === 1
                    ? '免费回营也会保留首领血量，出营保护 8 秒'
                    : n === 2
                      ? '原有奖励已结算，开箱不会重复掉落装备'
                      : '背包剩余 ' +
                        (GEAR.capacity - bagSize(s)) +
                        ' 格，本次需 ' +
                        (chest?.items.length ?? 0) +
                        ' 格',
            );
            this.videoButton(k, n === 1 ? '原地复活' : n === 2 ? '开启一箱' : '找回这一箱');
            this.btn(
                37,
                416,
                316,
                46,
                n === 1
                    ? '免费回营，继续第 ' + b.wave + ' 波'
                    : n === 2
                      ? '返回营地，稍后再领'
                      : '免费导航，自己去取',
                () => {
                    if (chest)
                        a.send({ type: 'navigate', target: { x: chest.x, y: chest.y } }, (e) => {
                            if (e) this.notice = e;
                            else {
                                a.open('');
                                this.close();
                            }
                        });
                    else this.exit();
                },
                n === 2 ? 'ghost' : '',
            );
        } else if (n === 3) {
            heading(
                this.notice ||
                    (this.hasVideo
                        ? '每份每天限领 1 次，可按任意顺序领取'
                        : q.left('coins')
                          ? '每天可免费领取一次金币'
                          : '今日金币已领取，明天再来吧'),
            );
            gifts.forEach((kind, i) => {
                if (i && !this.hasVideo) return;
                const y = this.hasVideo ? 146 + i * 60 : 155;
                this.card(37, y, 316, 54, i ? '#fff8e9' : '#e9f9eb');
                if (i < 2) this.obj(i ? 'stone' : 'coin', 45, y + 8, 38);
                else this.friend(i === 2 ? 8 : 5, 45, y + 7, 40);
                this.text(89, y + 16, 142, rewards[i], 15, blue, 'left');
                if (i) this.videoButton(kind, '', 243, y + 5, 103, 41);
                else
                    this.btn(
                        243,
                        y + 5,
                        103,
                        41,
                        q.left(kind) ? '免费领取' : '已领取',
                        () => this.request(kind),
                        q.left(kind) ? '' : 'off',
                        14,
                    );
            });
            if (this.hasVideo) this.text(38, 438, 314, '每看 1 次广告，只领取所选的 1 份', 13, ink);
        } else if (n === 4) {
            heading('每天最多 2 次，共 6 点强化精粹');
            this.card(37, 147, 316, 75, '#fff2d4');
            this.friend(5, 52, 153, 63);
            const m = readShop(s).essence;
            this.text(120, 154, 199, '强化精粹 ×3', 21, violet);
            this.text(
                120,
                186,
                199,
                '持有 ' + m + ' 点' + (q.left(k) ? '　→　领取后 ' + (m + 3) + ' 点' : ''),
                14,
                ink,
            );
            const p = s.items.find((p) => p.id === this.id);
            if (p) {
                const v = strengthen(p, this.risk);
                this.card(37, 226, 316, 51, '#f3ebff');
                this.item(p, 41, 231, 47, true);
                const top = p.plus >= GEAR.enhanceOdds.length;
                this.text(
                    94,
                    231,
                    187,
                    jobName(pieceName(p), b.job) +
                        (p.plus ? '' : ' +0') +
                        (top ? '' : ' → +' + v.target),
                    15,
                    blue,
                    'left',
                );
                this.text(
                    94,
                    252,
                    189,
                    top
                        ? '已达上限'
                        : (v.adventure ? '冒险' : '稳妥') +
                              '消耗 ' +
                              v.essence +
                              ' 精粹、' +
                              v.gold +
                              ' 金币',
                    12,
                    ink,
                    'left',
                );
                if (!top) this.text(276, 240, 72, '成功率 ' + v.odds / 100 + '%', 13, violet);
            }
            note('只领取材料，不自动强化，成功率不变');
            this.videoButton(k, '领取 3 点精粹');
            this.btn(37, 416, 316, 46, '返回强化师', this.close, 'ghost');
        } else {
            heading(
                this.notice ||
                    (!b.benefits.rolls
                        ? '点选一张技能卡，或先免费换一组'
                        : '免费刷新已用 1/1 · 点技能卡即可选择'),
            );
            for (const [j, i] of b.offers.entries()) {
                const c = skillChoice(b, i),
                    x = 34 + j * 110;
                this.box(x, 152, 102, 112, 15, '#ebc177', '#d8a55e');
                this.box(x, 149, 102, 112, 15, '#fffefa', c.tint, '#d5b06c');
                this.obj(c.icon, x + 24, 155, 54);
                this.text(x + 4, 213, 94, c.title, 16);
                this.text(x + 3, 237, 96, c.kind, 13, c.ink);
                this.hit(x, 149, 102, 112, () => this.pick?.(i));
            }
            this.rule('每次换 1 组，共 3 张，保留升级点', 271);
            if (!b.benefits.rolls)
                this.btn(37, this.hasVideo ? 358 : 327, 316, 46, '免费换一组 · 余 1/1', () =>
                    this.request('shuffle'),
                );
            else if (this.hasVideo) this.videoButton(k, '换一组技能');
            else this.btn(37, 327, 316, 46, '稍后再选', this.close, 'ghost');
            if (this.hasVideo)
                this.text(34, 425, 322, '本段免费 1 次 · 看广告最多再换 2 次', 14, ink);
        }
        if (!this.hasVideo) {
            this.end();
            return;
        }
        const y = n === 3 ? 396 : 320;
        this.text(
            37,
            y,
            164,
            limits[n] +
                '余 ' +
                (n === 3
                    ? gifts.slice(1).reduce((v, t) => v + q.left(t), 0) + '/3'
                    : q.left(k) + '/' + AD.limit[k]),
            15,
            blue,
            'left',
        );
        this.box(210, y, 1, 20, 0, '#e4c591');
        this.text(219, y, 134, '今日共享余 ' + q.shared + '/' + AD.shared, 15, teal, 'right');
        this.end();
    }
}
