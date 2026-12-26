import { drawDressed } from './wear.ts';
import type { Adventure } from './adventure.ts';
import { blue, teal, gold, white, red, ink, cream, type Tap } from './adventureArt.ts';
import type { Point } from '../../shared/battle.ts';
import { enemySpec, type Enemy } from '../../shared/waves.ts';
import { WAVES } from '../../configs/waves.ts';
import { GEAR } from '../../configs/equipment.ts';
import { RECIPES } from '../../configs/recipes.ts';
import { limit, weigh } from '../../shared/weight.ts';
import { gearPreview, type Command } from '../../shared/partyActions.ts';
import { swapView } from '../../shared/swap.ts';
import { disabled } from '../../shared/upkeep.ts';
import { pieceName, jobName, wearContext } from '../../shared/equipment.ts';
import { regionAt } from '../../shared/world.ts';
import { district, roadside, starCount, outfit } from '../../shared/expedition.ts';
import { bossDrops, dropTime } from '../../shared/drops.ts';
import { requestService } from '../../shared/services.ts';
import { readShop } from '../../shared/workshop.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import { campAt, nearbyCamp, reviveCamp } from '../../shared/camps.ts';
import { riverX, riverIndex, bridgeBand, bridgeY } from '../../shared/navigation.ts';
import { style } from '../skillQuality.ts';
import { view } from '../actionPolish.ts';
import { Trial } from './expeditionTrial.ts';

const kinds = WAVES.leaders;
const time = (ms: number) => (ms / 1000).toFixed(2) + ' 秒';
type Page =
    | 'atlas'
    | 'marks'
    | 'career'
    | 'route'
    | 'team'
    | 'event'
    | 'goods'
    | 'sold'
    | 'trial'
    | 'fit'
    | 'worn'
    | 'risk'
    | 'records';
const tau = Math.PI * 2;

export class Expedition {
    readonly a: Adventure;
    constructor(a: Adventure) {
        this.a = a;
    }
    private mode: Page = 'atlas';
    private back: Page = 'atlas';
    private lead = '';
    private until = 0;
    private lastJob = false;
    private flash = 0;
    private enhanced?: { id:number; plus:number; until:number };
    clearEnhance() {
        this.enhanced = undefined;
    }
    private stop = '';
    private event?: ReturnType<typeof roadside>;
    private before?: ReturnType<typeof outfit>;
    private old = 0;
    private stamp = '';
    private row = 0;
    private goal?: Point;
    private note = '';
    private index = 0;
    private waypoint = '';
    private ally = 0;
    private exercise?: Trial;
    dodge = false;
    private returnToGear = false;
    private get lite() {
        return style.lite || view.reduced;
    }
    get playing() {
        return (
            (this.a.page === 'expedition' && this.mode === 'trial' && !this.exercise?.done) ||
            (this.a.page === 'boost' && (this.enhanced?.until ?? 0) > Date.now()) ||
            (this.a.page === 'expedition' && this.mode === 'worn' && this.flash > Date.now())
        );
    }
    show(m: Page) {
        this.mode = m;
        this.a.open('expedition');
    }
    private book = () => this.a.openChapter('guide');
    private atlas = () => this.show('atlas');
    private close = () => this.a.open('');
    private info = (text: string) => (this.a.message = text);
    private header(title: string, back: Tap = this.book, subtitle = '') {
        const a = this.a;
        a.box(14, 15, 362, 60, 21, '#133d3cdd', '#0d3535d9', '#fff3b773');
        a.btn(22, 22, 44, 42, '‹', back, 'ghost', 24);
        a.text(76, 30, subtitle ? 186 : 240, title, 21, white);
        a.text(265, 36, 98, subtitle, 13, '#b9ffdc');
    }
    private hero(x: number, y: number, w: number) {
        const a = this.a;
        drawDressed(a.g, a.b, a.images, x, y, w);
    }
    private boss(kind: string, x: number, y: number, w: number) {
        this.a.cut('bosses', kind === 'king' ? 0 : kind === 'elder' ? 1 : 2, 3, x - w / 2, y - w / 2, w);
    }
    private aura(x: number, y: number, r: number, t: number, cyan = false) {
        const g = this.a.g;
        g.save();
        g.translate(x, y);
        const halo = g.createRadialGradient(0, 0, 1, 0, 0, r);
        halo.addColorStop(0, '#fffbd3');
        halo.addColorStop(0.43, cyan ? '#41ffcd88' : '#fff091bb');
        halo.addColorStop(1, '#ffe67a00');
        g.fillStyle = halo;
        g.fillRect(-r, -r, 2 * r, 2 * r);
        if (!this.lite) {
            g.rotate(t * 0.00025);
            for (let i = 0; i < 16; i++) {
                g.rotate(tau / 16);
                g.beginPath();
                g.moveTo(0, 0);
                g.lineTo(-9, r * 0.88);
                g.lineTo(16, r * 0.77);
                g.fill();
                const h = r * (0.55 + 0.12 * Math.sin(i * 23 + t * 0.003));
                g.fillStyle = '#fffdd1b8';
                g.fillRect(0, h, 2, 10);
                g.fillRect(-3, h + 4, 8, 2);
                g.fillStyle = halo;
            }
        }
        g.restore();
    }
    private plinth(y: number, w: number) {
        const g = this.a.g;
        g.save();
        g.translate(195, y);
        g.scale(1, 0.21);
        for (const [i, c] of [
            '#ffed8366',
            '#fff8b1',
            '#ecab3d',
            '#ffe391',
            '#fffacd',
            '#dba034',
        ].entries()) {
            g.fillStyle = c;
            g.beginPath();
            g.arc(0, 0, w - i * 5, 0, tau);
            g.fill();
        }
        const ring = g.createRadialGradient(0, 0, 2, 0, 0, w - 25);
        ring.addColorStop(0, '#70402a');
        ring.addColorStop(.48, '#bd722e');
        ring.addColorStop(.86, '#efb64b');
        ring.addColorStop(1, '#fff293');
        g.fillStyle = ring;
        g.fill();
        g.restore();
    }
    private caption(y: number, s: string) {
        const a = this.a,
            g = a.g;
        g.save();
        g.shadowColor = '#462714';
        g.shadowBlur = 5;
        g.shadowOffsetY = 3;
        a.text(22, y + 2, 346, s, 24, '#673e2a');
        a.text(22, y, 346, s, 24, '#fffee4');
        g.restore();
    }
    private rain() {
        if (this.lite) return;
        const a = this.a,
            g = a.g;
        g.save();
        const grad = g.createLinearGradient(0, 0, 0, 693);
        grad.addColorStop(0, '#47336a64');
        // 有远程威胁时，雨丝仍在，给战场中央的种子亮边与落点留出对比度。
        if (a.b.waves.shots?.length || a.b.waves.pools?.length || a.b.enemies.some(e=>e.ranged)) {
            grad.addColorStop(.28, '#27204904');
            grad.addColorStop(.72, '#27204904');
        } else grad.addColorStop(0.42, '#27204912');
        grad.addColorStop(1, '#3023537a');
        g.fillStyle = grad;
        g.fillRect(-195, -347, 780, 1386);
        g.strokeStyle = '#d5ffff72';
        g.lineWidth = 1;
        g.beginPath();
        const tick = Date.now() % 100000;
        for (let i = 0; i < 30; i++) {
            const y = ((i * 179 + tick * 0.28) % 985) - 150,
                x = (i * 83 + 418 - y * 0.21) % 416;
            g.moveTo(x, y);
            g.lineTo(x - 3, y + 12);
        }
        g.stroke();
        g.restore();
    }
    // 独立演出时钟。跳过、打开菜单和减动都不推进世界。
    field(leader: Enemy | undefined, blocked: boolean, clear: boolean) {
        const a = this.a,
            b = a.b,
            g = a.g,
            t = Date.now(),
            key = leader ? b.front + ':' + leader.id : '';
        if (this.lead !== key) {
            this.lead = key;
            this.until = leader && leader.hp === leader.max ? t + 900 : 0;
        }
        if (blocked || !b.hp || this.lite) {
            this.until = 0;
        }
        const opened = b.awakened > 0 && !this.lastJob;
        this.lastJob = b.awakened > 0;
        if (blocked) {
            if (leader?.warning) {
                a.box(116, 124, 190, 6, 3, '#552528');
                a.box(116, 124, (190 * leader.hp) / leader.max, 6, 3, '#ff8b66');
                a.box(210, 122, 2, 10, 1, cream);
            }
            return;
        }
        if (leader && !leader.warning) {
            const r = leader.hp / leader.max,
                spec = enemySpec(leader);
            a.box(109, 83, 201, 49, 15, '#743829', '#40212b', '#ffdd8c', 2);
            a.text(
                119,
                89,
                88,
                (r <= 0.5 ? '狂暴 · ' : '♛ ') + spec.name,
                14,
                r <= 0.5 ? '#ffb589' : cream,
                'left',
            );
            a.text(206, 90, 93, Math.ceil(leader.hp) + ' / ' + leader.max, 13, white, 'right');
            a.box(121, 113, 177, 9, 4, '#371e26');
            a.box(121, 113, Math.max(1, r * 177), 9, 4, '#ffb079', r <= 0.5 ? '#ef3426' : '#ed5d4d');
            a.box(208, 110, 3, 15, 1, '#fff9dd');
            if (t < this.until) {
                const p = Math.min(1, (this.until - t) / 145),
                    size = 205 + 12 * Math.sin((this.until - t) * 0.004);
                g.save();
                g.globalAlpha = p;
                const glow = g.createRadialGradient(195, 210, 60, 195, 218, 128);
                glow.addColorStop(0, '#ffe69a');
                glow.addColorStop(.45, '#ffe388f5');
                glow.addColorStop(1, '#f6c14d00');
                g.fillStyle = glow;
                g.fillRect(67, 132, 256, 215);
                this.aura(195, 293, 184, t);
                this.plinth(365, 144);
                this.boss(leader.kind || 'king', 195, 282, size);
                a.seal(126, 153, 138, '首 领 降 临', 'fire');
                const band = g.createLinearGradient(12, 0, 378, 0);
                band.addColorStop(0, '#60341400');
                band.addColorStop(.42, '#542714af');
                band.addColorStop(.58, '#542714af');
                band.addColorStop(1, '#60341400');
                g.fillStyle = band;
                g.fillRect(12, 393, 366, 81);
                this.caption(398, spec.name);
                a.badge(
                    93,
                    441,
                    204,
                    30,
                    '物防 ' + spec.physical + '　·　元素防御 ' + spec.elemental,
                    '',
                    14,
                );
                a.badge(146, 524, 120, 40, '跳过亮相  ›', 'green', 15, () => (this.until = 0));
                g.restore();
                return;
            }
        }
        if (!this.lite) {
            for (const d of bossDrops(b.drops).values()) {
                if (!d.piece || d.piece.quality < FEEDBACK.rareFrom || dropTime(b.drops, d) <= 0) continue;
                const x = 195 + d.x - b.player.x,
                    y = 345 + d.y - b.player.y;
                if (x < 0 || x > 390 || y < 175 || y > 627) continue;
                const light = g.createLinearGradient(0, y - 106, 0, y);
                light.addColorStop(0, '#ffe99100');
                light.addColorStop(1, d.piece.quality === 3 ? '#d895ffbb' : '#ffe486dd');
                g.fillStyle = light;
                g.fillRect(x - 9, y - 106, 18, 87);
                g.fillStyle = '#fff8d49c';
                g.fillRect(x - 2, y - 71, 4, 51);
            }
            if (b.awakened > 0 && b.job === '御剑使' && b.enemies.length < FEEDBACK.crowd) {
                const angle = ((b.timer % 1150) * tau) / 1150;
                g.save();
                g.translate(195, 359);
                g.rotate(-0.48);
                g.scale(1, 0.44);
                g.shadowBlur = 11;
                g.shadowColor = '#00ffcb';
                for (let i = 0; i < 3; i++) {
                    g.beginPath();
                    g.arc(0, 0, 124 + i * 8, angle - 0.5 + i * 0.4, angle + 1.92);
                    g.lineWidth = [3, 12, 5][i];
                    g.strokeStyle = ['#9effd6', '#05ffca', '#fffad1'][i];
                    g.stroke();
                }
                g.restore();
                if (opened) this.awakeUntil = t + 850;
                if (t < this.awakeUntil && !leader) a.seal(134, 157, 122, '御 剑 领 域');
            }
        }
        if (!clear || leader || b.awakened > 0 || b.enemies.length >= FEEDBACK.crowd) return;
        const rally = a.peers.find((p) => p.rally);
        if (rally) {
            a.badge(112, 147, 169, 38, rally.seat + ' 号邀请集合  ›', 'green', 15, () =>
                this.show('team'),
            );
            return;
        }
        const road = roadside(b);
        if (!road) return;
        if (road.rain) this.rain();
        if (this.stop === road.key) return;
        a.badge(
            121,
            151,
            148,
            39,
            '　' + ['林间商人', '星光泉', '限时试炼'][road.kind] + '　›',
            'green',
            15,
            () => {
                this.event = road;
                this.show('event');
            },
        );
        a.friend([0, 4, 6][road.kind], 111, 143, 49);
    }
    private awakeUntil = 0;
    compare(id: number) {
        const a = this.a;
        a.id = id;
        this.old = 0;
        this.before = undefined;
        this.show('fit');
    }
    success(id:number, plus:number) {
        this.enhanced = { id, plus, until:Date.now()+900 };
    }
    spark() {
        const a=this.a, item=a.itemNow, done=this.enhanced;
        if (!done || done.until<=Date.now() || this.lite || !item ||
            item.id!==done.id || item.plus!==done.plus) return;
        a.g.save();
        a.g.globalAlpha=Math.min(1,(done.until-Date.now())/360);
        this.aura(195,260,106,Date.now());
        a.item(item,146,210,98,true);
        a.seal(111,325,168,'强化成功  +'+done.plus,'violet');
        a.g.restore();
    }
    private fit() {
        const a = this.a,
            b = a.b,
            s = b.inventory,
            p = a.itemNow,
            ok = this.mode === 'worn',
            risk = this.mode === 'risk';
        if (!p) {
            this.info('装备已变化');
            a.open('bag');
            return;
        }
        const isOn = s.worn[p.slot] === p.id;
        const [past, next] = ok && this.before ? this.before : outfit(s, p, b.job, b.extras[3]);
        const count = next.sets[p.set],
            delta = count - past.sets[p.set];
        const view = swapView(s, b.level, b.job, p.id, b.extras[3]);
        const back = view?.old.id === p.id,
            prior = s.worn[p.slot],
            blocked = disabled(p) || (!isOn && p.level > b.level);
        const { loss, held } = weigh(s, p, b.job),
            need = !isOn && (loss > 0 || held > 0);
        const preview = gearPreview(s, p.id),
            context = wearContext(b.job, b.level, b.extras[3]);
        const mark = JSON.stringify([preview, context, s.revision]);
        const exit = () => a.open('bag');
        const cancel = () => this.compare(p.id);
        const submit = () => {
            if (blocked) {
                this.info(disabled(p) ? '请先重铸武器' : '需要 Lv.' + p.level);
                return;
            }
            if (!risk && need) {
                this.stamp = mark;
                this.show('risk');
                return;
            }
            if (risk && this.stamp !== mark) {
                cancel();
                this.info('装备已变化，请重新确认');
                return;
            }
            const cmd: Command = back
                ? view!.command
                : { type: 'gear', verb: 'toggle', id: p.id, preview, context };
            a.run(cmd, () => {
                this.old = prior;
                this.before = [past, next];
                this.flash = Date.now()+900;
                this.show('worn');
            });
        };
        a.backdrop('wardrobe_garden', 0.23);
        this.header('角色装备', risk ? cancel : exit, 'Lv.' + b.level);
        const t = Date.now();
        const set = GEAR.sets[p.set],
            gain = next.sets.some((v, i) => [2, 4, 6].some((n) => v >= n && past.sets[i] < n));
        this.aura(195, 202, 167, t < this.flash ? t : 0);
        this.plinth(253, 112);
        a.item(p, 114, 109, 162, true);
        a.seal(
            108,
            86,
            174,
            risk
                ? '负重提醒'
                : ok
                  ? gain
                      ? '套装共鸣'
                      : isOn
                        ? '穿戴成功'
                        : '已卸下'
                  : back
                    ? '换回代价'
                    : '穿戴预览',
            risk ? 'fire' : 'violet',
        );
        this.caption(279, jobName(pieceName(p), b.job));
        a.panel(15, 328, 360, 348);
        a.text(33, 348, 150, ok ? '实际变化' : isOn ? '卸下后' : '穿戴收益', 17, blue, 'left');
        a.text(
            166,
            350,
            187,
            '负重 ' + past.mass + ' → ' + next.mass + ' / ' + limit(b.job),
            14,
            next.mass > limit(b.job) ? red : teal,
            'right',
        );
        for (const [i, k] of ['攻击', '防御', '生命', '移速'].entries()) {
            const x = 29 + (i % 2) * 170,
                y = 380 + Math.floor(i / 2) * 46,
                v = next.values[i],
                old = past.values[i],
                d = v - old;
            a.box(x, y, 161, 40, 12, '#f5e9c9');
            a.text(x + 6, y + 11, 31, k, 14);
            a.text(x + 40, y + 10, 74, old + ' › ' + v, 15, ink);
            a.text(x + 114, y + 10, 41, d ? (d > 0 ? '+' : '') + d : '—', 14, d < 0 ? red : teal);
        }
        a.text(32, 478, 165, set + '套装', 16, blue, 'left');
        a.text(
            203,
            478,
            150,
            past.sets[p.set] + ' → ' + count + ' 件',
            15,
            delta < 0 ? red : teal,
            'right',
        );
        a.box(96, 533, 200, 6, 3, '#d7c5a5');
        for (let i = 0; i < 3; i++) {
            const n = 2 * i + 2,
                x = 95 + 100 * i,
                on = count >= n,
                newly = on && past.sets[p.set] < n;
            if (i && on) a.box(x - 79, 533, 58, 6, 3, '#f8ae32');
            a.box(x - 22, 514, 44, 44, 22, '#c99c59');
            a.box(
                x - 21,
                511,
                42,
                42,
                21,
                newly ? '#ffdd6f' : on ? '#33dfb5' : '#d9ceb9',
                newly ? '#ef861d' : on ? '#008775' : '#ac9c80',
                cream,
                2,
            );
            a.text(x - 15, 520, 30, n, 18, white);
            a.text(x - 45, 561, 90, ['攻击 +4', '生命 +30', '防御 +15'][i], 13, on ? teal : ink);
        }
        const lost = past.sets.findIndex(
            (n, i) => Math.floor(Math.min(6, n) / 2) > Math.floor(Math.min(6, next.sets[i]) / 2),
        );
        a.text(
            26,
            587,
            338,
            risk
                ? loss
                    ? '超重后移速下降，建议保留旧装'
                    : '会占用空槽预留负重'
                : lost >= 0
                  ? GEAR.sets[lost] + '套装减少，属性变化已计入上方'
                  : ok && this.old && isOn
                    ? '换下的装备已留在背包'
                    : gain
                      ? '达到套装门槛，收益已计入上方'
                      : '整套数值包含职业精通和套装加成',
            13,
            risk || lost >= 0 ? red : ink,
        );
        if (ok) {
            const old = s.items.find((q) => q.id === this.old && q.id !== p.id);
            a.btn(
                30,
                615,
                143,
                42,
                old ? '换回旧装' : '查看背包',
                old ? () => this.compare(old.id) : exit,
                'ghost',
            );
            a.btn(183, 615, 176, 42, '预览强化', () => a.access('enhance', p.id));
        } else {
            a.btn(30, 615, 143, 42, risk ? '仍要穿戴' : '返回背包', risk ? submit : exit, 'ghost');
            a.btn(
                183,
                615,
                176,
                42,
                risk ? '保留旧装' : back ? '确认换回' : isOn ? '确认卸下' : '确认穿戴',
                risk ? cancel : submit,
                blocked && !risk ? 'off' : '',
            );
        }
    }
    afterRevive() {
        this.dodge = false;
        this.returnToGear = true;
    }
    camp() {
        if (!this.returnToGear) return;
        this.a.badge(108, 228, 174, 37, '续战前检查装备  ›', 'green', 15, () => {
            this.returnToGear = false;
            this.a.id = 0;
            this.a.open('bag');
        });
    }
    loss(name: string, submit: Tap) {
        const a = this.a,
            b = a.b,
            c = b.defeat,
            m = c?.move;
        const round = m === 'slam' || m === 'star' || m === 'poison';
        const hint = c?.terrain
            ? '避开地面机关，等预警消失再走'
            : m === 'ring'
              ? '贴近中心或退出外环'
              : m === 'poison'
                ? '走出毒沼，等毒层消退'
                : round
                  ? '红圈锁定后，走出边线'
                  : m === 'sweep'
                    ? '离开扇形，绕到出招者身后'
                    : m === 'touch'
                      ? '拉开距离，避免被围住'
                      : '避开来袭方向，横向走位';
        if (!this.dodge) {
            a.badge(253, 42, 118, 36, '怎么躲  ›', 'green', 15, () => (this.dodge = true));
            return;
        }
        a.taps = [];
        a.panel(20, 108, 350, 490);
        a.seal(109, 87, 172, '怎么躲');
        a.text(42, 151, 306, name, 20);
        a.box(37, 200, 316, 201, 20, '#145655', '#07373e');
        const g = a.g;
        g.save();
        g.strokeStyle = '#63d4c327';
        g.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
            g.strokeRect(45 + 38 * i, 210, 38, 181);
            if (i < 5) g.strokeRect(45, 210 + i * 36, 304, 36);
        }
        g.fillStyle = '#eb603c99';
        g.strokeStyle = '#ffb477';
        g.lineWidth = 3;
        g.beginPath();
        if (round || m === 'ring' || m === 'touch') {
            g.arc(145, 296, 68, 0, tau);
            if (m === 'ring') g.arc(145, 296, 27, 0, tau, true);
        } else if (m === 'sweep') {
            g.moveTo(70, 296);
            g.arc(70, 296, 138, -0.58, 0.58);
            g.closePath();
        } else g.rect(89, 228, 108, 127);
        g.fill();
        g.stroke();
        g.restore();
        this.hero(173, 286, 74);
        a.box(260, 271, 50, 50, 25, '#18cba6', '#078373', '#aaffdb', 2);
        a.text(263, 279, 44, '✓', 23, white);
        a.text(43, 361, 190, '危险范围', 14, cream);
        a.text(238, 361, 93, '圈外示例', 14, cream);
        a.text(35, 419, 320, hint, 17, red);
        a.text(35, 453, 320, '示意图仅说明范围，请按实际地形选择空地', 13, ink);
        a.btn(38, 493, 314, 44, '复活 · 继续第 ' + b.wave + ' 波', submit);
        a.text(45, 554, 300, '返回倒地复盘', 15, teal);
        a.hit(45, 541, 300, 45, () => (this.dodge = false));
    }
    guide(i: number) {
        this.index = i;
        if (i === 5 || i === 6) this.show('career');
        else {
            this.row = 0;
            this.atlas();
        }
    }
    private confirm(point: Point, label: string, back: Page, seat = 0) {
        this.goal = { x: point.x, y: point.y };
        this.note = label;
        this.back = back;
        this.ally = seat;
        this.waypoint = JSON.stringify(this.a.b.world.waypoint);
        this.show('route');
    }
    private navigate = () => {
        const a = this.a,
            p = this.goal;
        if (!p) return;
        if (
            this.ally &&
            !a.peers.some((q) => q.seat === this.ally && q.rally?.x === p.x && q.rally.y === p.y)
        ) {
            this.show('team');
            this.info('集合邀请已结束');
            return;
        }
        if (this.waypoint !== JSON.stringify(a.b.world.waypoint)) {
            this.waypoint = JSON.stringify(a.b.world.waypoint);
            this.info('原路线有变化，请再次确认');
            return;
        }
        a.run({ type: 'navigate', target: p }, this.close);
    };
    private map() {
        const a = this.a,
            b = a.b,
            g = a.g,
            d = district(b),
            area = regionAt(b.world, b.player);
        const target = d.targets[this.row % d.targets.length];
        const to = target?.boss;
        const i = riverIndex(b.player.x),
            cy = area.cy,
            cx = area.cx;
        const center = { x: cx * 390 + 195, y: cy * 390 + 345 };
        const pos = (p: Point) => ({ x: 195 + (p.x - center.x) * 0.29, y: 268 + (p.y - center.y) * 0.29 });
        a.backdrop('meadow', 0.1);
        this.header(area.name, this.book, '已探索 ' + d.seen + ' / 9');
        a.box(19, 91, 352, 354, 24, '#fbf0b5bf', '#bcdc89d9', '#fff9cb', 2);
        g.save();
        g.beginPath();
        g.rect(24, 97, 342, 342);
        g.clip();
        const camps: Point[] = [];
        for (const [k, t] of d.tiles.entries()) {
            const { x, y } = pos(t);
            a.box(
                x - 55,
                y - 55,
                110,
                110,
                13,
                t.seen ? '#d4ea866d' : '#27473a7e',
                t.seen ? '#8bce6b50' : '#1436389d',
                '#fffad877',
            );
            if (!t.seen) a.text(x - 18, y - 17, 36, '?', 26, '#e4fceac4');
            a.hit(x - 55, y - 55, 110, 110, () =>
                this.confirm(t, t.name + ' · ' + (t.seen ? '已探索' : '未知区块'), 'atlas'),
            );
            const camp = t.seen && campAt(b.world, cx + (k % 3) - 1, cy + Math.floor(k / 3) - 1);
            if (camp) camps.push(pos(camp));
        }
        for (const r of [i - 1, i, i + 1]) {
            g.beginPath();
            for (let y = center.y - 600; y <= center.y + 610; y += 18) {
                const q = pos({ x: riverX(b.world.seed, r, y), y });
                g.lineTo(q.x, q.y);
            }
            for (const [w, c] of [
                [22, '#fff1b8'],
                [17, '#40bebc'],
                [12, '#74ded8'],
            ] as const) {
                g.lineWidth = w;
                g.strokeStyle = c;
                g.stroke();
            }
            const band = bridgeBand(r, center.y);
            for (let j = band - 1; j <= band + 1; j++) {
                const y = bridgeY(r, j),
                    q = pos({ x: riverX(b.world.seed, r, y), y });
                for (let k = -2; k <= 2; k++)
                    a.box(q.x + k * 6 - 3, q.y - 8, 6, 16, 1, '#ffcf76', '#efad61', '#8a5534');
            }
        }
        const home = pos(b.player);
        for (const q of camps) {
            const w = Math.hypot(home.x - q.x, home.y - q.y) < 49 ? 32 : 53;
            a.cut('camp', 0, 2, q.x - w / 2, q.y - w / 2, w);
        }
        if (to) {
            const q = pos(to);
            // 保留真实图钉位置。优先选取与角色和已发现营地错开的标签位置。
            const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
            const choices = [
                q,
                { x: q.x + 93, y: q.y - 68 },
                { x: q.x - 93, y: q.y - 68 },
                { x: q.x + 96, y: q.y + 71 },
                { x: q.x - 96, y: q.y + 71 },
            ];
            const pins = choices.map((p) => ({ x: clamp(p.x, 78, 312), y: clamp(p.y, 145, 369) }));
            const { x, y } =
                pins.find(
                    (p) =>
                        Math.hypot(p.x - home.x, p.y - home.y) > 110 &&
                        camps.every((c) => Math.hypot(c.x - p.x, c.y - p.y) > 76),
                ) ?? pins[0];
            g.strokeStyle = '#654326';
            g.lineWidth = 7;
            g.beginPath();
            g.moveTo(home.x, home.y);
            g.lineTo(q.x, q.y);
            g.quadraticCurveTo(x, q.y, x, y);
            g.stroke();
            g.setLineDash?.([5, 8]);
            g.strokeStyle = '#fff1ad';
            g.lineWidth = 4;
            g.stroke();
            g.setLineDash?.([]);
            a.box(q.x - 6, q.y - 6, 12, 12, 6, '#dc6831', '#a64022', cream, 2);
            a.box(x - 39, y - 39, 78, 78, 39, '#fff2b7', '#ffb249', '#ffefaa', 3);
            this.boss(to.kind!, x, y, 77);
            a.badge(x - 50, y + 40, 100, 25, enemySpec(to).name, 'green', 13);
            a.hit(x - 50, y - 45, 100, 111, () =>
                this.confirm(to, enemySpec(to).name + ' · 第 ' + target.wave + ' 波', 'atlas'),
            );
        }
        this.hero(home.x, home.y, 60);
        g.restore();
        a.panel(15, 455, 360, 222);
        a.text(32, 474, 188, '探索足迹', 18, blue, 'left');
        a.text(185, 477, 169, '周围 9 区块  ·  ' + d.seen + ' / 9', 14, teal, 'right');
        a.meter(32, 507, 324, d.seen / 9, 9);
        a.friend(4, 29, 530, 59);
        a.text(
            93,
            535,
            180,
            to ? enemySpec(to).name + ' · 第 ' + target.wave + ' 波' : '与首领再会',
            16,
            teal,
            'left',
        );
        a.sub(93, 563, 180, to ? '选择图标查看路线' : '每 5 波出现一位首领', 13);
        a.btn(
            278,
            534,
            78,
            38,
            to ? '导航' : '地图',
            to ? () => this.confirm(to, enemySpec(to).name, 'atlas') : () => a.ext('map'),
            'ghost',
            15,
        );
        a.btn(30, 605, 148, 47, '队友集合', () => this.show('team'), 'ghost');
        a.btn(188, 605, 171, 47, '查看成就', () => this.show('marks'));
        if (d.targets.length > 1) a.badge(240, 101, 113, 32, '切换首领 ›', 'green', 14, () => this.row++);
    }
    private records() {
        const a = this.a,
            b = a.b,
            marks = this.mode === 'marks';
        this.header(marks ? '冒险成就' : '首领练习', marks ? this.atlas : () => this.show('marks'));
        a.friend(4, 136, 81, 118);
        a.panel(15, 200, 360, 463);
        a.seal(92, 176, 206, marks ? '一路繁星' : '个人最快纪录', 'violet');
        const n = starCount(b.inventory);
        for (let i = 0; i < 3; i++) {
            const kind = kinds[i],
                y = 243 + i * 97,
                v = b.fastest?.[kind],
                won = !!b.bossRecords[kind]?.count;
            const on = !!((b.milestones ?? 0) & (4 << i)) || (!i && n >= 4);
            a.card(31, y, 328, 86, on && marks ? '#e1f6de' : '#fffaf0');
            if (!marks || i === 2) this.boss(marks ? 'king' : kind, 77, y + 42, 72);
            else if (i === 0) a.item({ slot: 1, quality: 3, set: 1 }, 42, y + 9, 67, true);
            else a.friend(6, 44, y + 10, 65);
            a.text(
                116,
                y + 15,
                146,
                marks ? ['星砂四件', '连斩 20', '无伤首领'][i] : WAVES.monsters[kind].name,
                17,
                blue,
                'left',
            );
            a.sub(
                116,
                y + 46,
                150,
                marks
                    ? [
                          '当前穿戴 ' + n + ' 件',
                          '本次最高 ' + b.journal.peak + ' 连斩',
                          '全程参战并造成伤害',
                      ][i]
                    : v === undefined
                      ? '暂无实战计时'
                      : time(v),
                13,
            );
            if (marks)
                a.tag(
                    268,
                    y + 28,
                    80,
                    on ? '✓ 已达成' : '进行中',
                    undefined,
                    on ? teal : ink,
                    on ? '#abecd1' : '#eee6d5',
                );
            else
                a.btn(
                    265,
                    y + 21,
                    81,
                    40,
                    won ? '练习' : '未击败',
                    won ? () => this.practice(i) : () => this.info('先在实战击败这位首领'),
                    won ? '' : 'off',
                    14,
                );
        }
        a.text(
            27,
            544,
            336,
            marks ? '成就仅作纪念，不发放额外奖励' : '实战从首次命中计时，练习单独进行',
            14,
            ink,
        );
        a.btn(32, 589, 326, 46, marks ? '首领练习与纪录' : '查看成就', () =>
            this.show(marks ? 'records' : 'marks'),
        );
    }
    private practice(i: number) {
        if (this.a.online) {
            this.info('好友房战斗继续，请在单人模式练习');
            return;
        }
        this.exercise = new Trial(this.a.b, i);
        this.show('trial');
    }
    private route() {
        const a = this.a,
            b = a.b,
            w = b.world.waypoint;
        this.header('路线确认', () => this.show(this.back));
        a.friend(4, 112, 104, 166);
        a.panel(18, 280, 354, 317);
        a.seal(96, 258, 198, this.note);
        a.text(32, 330, 326, w ? '已有导航，确认替换？' : '开始导航？', 20, w ? red : blue);
        a.text(
            32,
            375,
            326,
            w
                ? w.dropId
                    ? '原装备仍在地面，回收计时继续'
                    : '原目的地标记将被替换'
                : '只添加路线，仍需自行前往',
            15,
            ink,
        );
        a.text(
            34,
            422,
            322,
            '距此约 ' +
                Math.round(Math.hypot(this.goal!.x - b.player.x, this.goal!.y - b.player.y) / 10) +
                ' 米',
            18,
            teal,
        );
        a.btn(38, 504, 144, 48, w ? '保留原路线' : '取消', () => this.show(this.back), 'ghost');
        a.btn(193, 504, 160, 48, w ? '替换路线' : '确认导航', this.navigate);
    }
    private team() {
        const a = this.a;
        this.header('队友集合', this.atlas);
        a.friend(4, 140, 97, 110);
        a.panel(16, 217, 358, 445);
        a.seal(99, 194, 192, '林间信使');
        const self=a.b;
        const offer=a.peers.find(p=>p.seat===1)?.rally;
        const march=a.online && !!nearbyCamp(self) && (self.combatSeat===1 || !!offer?.invite);
        const target=self.combatSeat===1?reviveCamp(self).name:offer?regionAt(self.world,offer).name+'营地':'';
        a.text(
            34,
            269,
            322,
            march?'自愿同行 · 集合有效 15 秒':a.online ? '邀请保留 15 秒，接受后再确认导航' : '进入好友房后可发送集合邀请',
            15,
        );
        for (let i = 0; i < 3; i++) {
            const p = a.peers[i],
                y = 313 + i * 73;
            a.card(34, y, 322, 62);
            a.text(47, y + 18, 166, p ? p.seat + ' 号 · ' + p.job : '等待队友', 16, blue, 'left');
            const invite = p?.rally;
            if (invite)
                a.btn(232, y + 9, 114, 40, '查看邀请', () =>
                    this.confirm(invite, p.seat + ' 号集合点', 'team', p.seat),
                );
            else a.text(227, y + 21, 116, p ? (p.hp ? '冒险中' : '等待救援') : '—', 14, ink);
        }
        const send = () => a.run({ type: 'rally' }, () => this.info('已邀请队友到当前位置集合'));
        if(march) a.btn(35,541,320,45,(self.combatSeat===1?'带队前往':'确认前往')+target,()=>
            a.run({type:'march',invite:self.combatSeat===1?undefined:offer?.invite},this.close),'sun');
        a.btn(
            35,
            march?596:581,
            320,
            48,
            a.online ? '邀请到这里集合' : '返回区域图册',
            a.online ? send : this.atlas,
        );
    }
    private career() {
        const a = this.a,
            b = a.b,
            upgrade = this.index === 5 || b.novice,
            need = upgrade ? 15 : 30,
            level = Math.max(0, need - b.level);
        this.header(upgrade ? '转职条件' : '觉醒条件');
        this.aura(195, 220, 152, 0, true);
        this.plinth(294, 117);
        this.hero(195, 221, 175);
        a.panel(15, 337, 360, 313);
        a.seal(100, 313, 190, b.job + ' · Lv.' + b.level);
        a.text(
            33,
            380,
            324,
            upgrade
                ? b.novice
                    ? b.branches.join('　或　')
                    : '已完成转职'
                : '觉醒能量   ' + b.energy + ' / 100',
            18,
        );
        a.meter(38, 424, 314, upgrade ? b.level / 15 : b.energy / 100, 12);
        a.text(
            32,
            458,
            326,
            level
                ? '还需提升 ' + level + ' 级'
                : upgrade
                  ? '15 级可选择职业分支'
                  : b.awakened
                    ? '觉醒中'
                    : b.energy < 100
                      ? '还缺 ' + (100 - b.energy) + ' 点能量'
                      : '已就绪',
            17,
            teal,
        );
        a.text(
            38,
            499,
            314,
            upgrade ? '转职后，30 级可积攒觉醒能量' : '30 级后击败敌人充能，满 100 可释放',
            14,
            ink,
        );
        const promote = upgrade && b.novice && !level,
            ready = !upgrade && !level && b.energy >= 100 && !b.awakened;
        a.btn(
            37,
            567,
            316,
            48,
            promote ? '选择转职' : ready ? '释放觉醒' : '继续冒险',
            promote
                ? () => a.ext('promote')
                : ready
                  ? () => a.run({ type: 'awaken' }, this.close)
                  : this.close,
        );
    }
    private encounter() {
        const a = this.a,
            b = a.b,
            road = this.event;
        a.backdrop('meadow', 0.18);
        if (!road) return this.close();
        const kind = road.kind,
            shop = kind === 0,
            goods = this.mode === 'goods',
            sold = this.mode === 'sold';
        const pass = () => {
            this.stop = road.key;
            this.close();
        };
        if (!sold && roadside(b)?.key !== road.key) {
            this.close();
            this.info('已离开奇遇地点');
            return;
        }
        if (road.rain) this.rain();
        this.aura(195, 244, 185, 0, !shop);
        this.plinth(341, 142);
        a.friend([0, 4, 6][kind], 101, 156, 188);
        if (shop) {
            a.box(70, 299, 250, 62, 15, '#ffe5a2', '#bd6830', '#81421c', 3);
            a.box(74, 341, 242, 20, 8, '#975025', '#73311d');
            for (const [i, k] of [8, 6, 7].entries()) a.friend(k, 89 + i * 77, 274, 61);
        }
        this.hero(106, 393, 83);
        a.seal(
            112,
            115,
            166,
            sold ? '购买成功' : ['林 间 商 人', '星 光 泉', '限 时 试 炼'][kind],
            shop ? 'violet' : '',
        );
        a.panel(15, 439, 360, 232);
        const n = readShop(b.inventory).supply[0],
            cost = RECIPES.price;
        const next = district(b).tiles.find((t) => !t.seen);
        a.box(31, 463, 328, 40, 14, '#ffebbf');
        a.text(
            40,
            473,
            310,
            shop
                ? sold
                    ? '握芯已放入材料袋'
                    : goods
                      ? '确认购买一份握芯？'
                      : '“正好赶上了，今天有做剑的握芯！”'
                : kind === 1
                  ? '“泉水能映出未走过的路。”'
                  : '“用 30 秒，试试你的身手！”',
            15,
            gold,
        );
        a.friend([8, 4, 6][kind], 36, 513, 65);
        a.text(
            108,
            522,
            238,
            shop
                ? '握芯 × ' + n + (goods ? ' → ' + (n + 1) : '') + '　·　' + cost + ' 金币'
                : kind === 1
                  ? next
                      ? '附近还有未探索区块'
                      : '周围 9 个区块已探索'
                  : '独立练习  ·  30 秒',
            16,
            blue,
            'left',
        );
        a.sub(
            108,
            553,
            243,
            shop
                ? '金币 ' + b.inventory.gold + (goods ? ' → ' + (b.inventory.gold - cost) : '')
                : kind === 1
                  ? '只提供提示，不改变你的属性'
                  : '不带回奖励，不消耗装备耐久',
            13,
        );
        const quote = requestService(b, { verb: 'buy', key: 0, amount: 1 });
        const act = () => {
            if (sold) return pass();
            if (shop) {
                if (!goods) return this.show('goods');
                if (b.inventory.gold < cost) return this.info('金币不足');
                if (quote.source !== 'trail:' + road.key) return this.info('摊位已离开');
                a.run(quote, () => this.show('sold'));
            } else if (kind === 1) {
                if (next) this.confirm(next, next.name + ' · 探索提示', 'event');
                else this.atlas();
            } else this.practice(-1);
        };
        a.btn(32, 601, 139, 46, goods ? '取消' : '路过', goods ? () => this.show('event') : pass, 'ghost');
        a.btn(
            183,
            601,
            174,
            46,
            shop
                ? sold
                    ? '继续冒险'
                    : goods
                      ? '确认购买'
                      : '看看货物'
                : kind === 1
                  ? '查看提示'
                  : '开始练习',
            act,
            'sun',
        );
    }
    move(x: number, y: number) {
        if (this.mode === 'trial' && this.a.page === 'expedition') this.exercise?.move(x, y);
    }
    draw() {
        const a = this.a;
        if (this.mode === 'trial')
            return this.exercise!.draw(a, () => this.show(this.exercise!.index < 0 ? 'event' : 'records'));
        if (!['event', 'goods', 'sold', 'fit', 'risk', 'worn', 'atlas'].includes(this.mode))
            a.backdrop('wardrobe_garden', 0.26);
        switch (this.mode) {
            case 'fit':
            case 'risk':
            case 'worn':
                this.fit();
                break;
            case 'atlas':
                this.map();
                break;
            case 'records':
            case 'marks':
                this.records();
                break;
            case 'team':
                this.team();
                break;
            case 'route':
                this.route();
                break;
            case 'career':
                this.career();
                break;
            default:
                this.encounter();
        }
    }
}
