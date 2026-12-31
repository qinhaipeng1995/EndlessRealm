import {stickOverlap} from '../leaderCues.ts';
import { poisonHud } from '../poisonArt.ts';
import { casterIcon } from '../casters.ts';
import { CONTACT } from '../../configs/contact.ts';
import { phaseText } from './bossPhase.ts';
import { defeatInfo, protectionHint } from '../../shared/survival.ts';
import type { Rewards } from './rewards.ts';
import { drawCombatCues } from './combatCues.ts';
import { WAVES } from '../../configs/waves.ts';
import { KillChain } from '../feedback.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import type { SkillGoal } from '../skillGoal.ts';
import { choiceToggleY, serviceNearby, skillChoice } from '../skillChoice.ts';
import { RULES as R } from '../../configs/battle.ts';
import { SKILLS as S } from '../../configs/skills.ts';
import type { Battle } from '../../shared/battle.ts';
import { regionAt } from '../../shared/world.ts';
import { bagSize } from '../../shared/equipment.ts';
import { GEAR } from '../../configs/equipment.ts';
import { icon } from './icon.ts';
import { canExplore } from './exploration.ts';
import { nearbyCamp } from '../../shared/camps.ts';
import { drawGuide } from './guide.ts';

export type HudState = {
    goal?: SkillGoal;
    online?: string;
    picking?: boolean; strip?:boolean; fade?:number;
    pressed?: number | 'promote';
    promotionGlow?: number;
    choices?: { key: string; cards: ReturnType<typeof skillChoice>[] };
    paused: boolean;
    stick: { x: number; y: number; dx: number; dy: number } | null;
    notice: string;
    rewards?: Rewards;
};
type HudAction =
    | 'later' | 'promote'
    | 'pick'
    | 'lobby'
    | 'leave'
    | 'roster'
    | 'skills'
    | 'sound'
    | 'bestiary'
    | 'pause'
    | 'resume'
    | 'awaken'
    | 'revive'
    | 'branch0'
    | 'branch1'
    | 'guide' | 'stats'
    | 'protect'
    | 'bag'
    | 'map'
    | 'camp'
    | 'exportSave'
    | 'importSave'
    | 0
    | 1
    | 2
    | null;
type Canvas = CanvasRenderingContext2D;
const DEATH_OFFSET = 165;
const INK = '#164359';
const WHITE = '#faffff';
const SHADE = 'rgba(16,55,75,.79)';
// 新手草甸保留景深，靠描边确保浅色地面上的文字可读。
function lightText(
    g: Canvas,
    text: string,
    x: number,
    y: number,
    size: number,
) {
    g.save();
    g.font = 'bold ' + size + 'px sans-serif';
    g.lineJoin = 'round';
    g.lineWidth = 3.5;
    g.strokeStyle = 'rgba(25,52,45,.69)';
    g.strokeText(text, x, y);
    g.fillStyle = WHITE;
    g.fillText(text, x, y);
    g.restore();
}

export function pendingUpgrade(b: Battle) {
    return b.points > 0 || (b.novice && b.level >= R.promotionAt);
}
export function choosing(b: Battle, s: HudState) {
    return b.novice && b.level>=R.promotionAt && !!s.picking;
}
function mode(b: Battle, s: HudState): 'field'|'branch'|'pause'|'death' {
    if (s.paused) return 'pause';
    if (b.hp <= 0) return 'death';
    if (!choosing(b, s)) return 'field';

    if (b.level >= R.promotionAt && b.novice) return 'branch';
    return 'field';
}

function branchY(i: number) {
    return 300 + i * 107;
}

export function hitHud(
    x: number,
    y: number,
    b: Battle,
    s: HudState,
): HudAction {
    const view = mode(b, s);
    if (view === 'pause' && Math.abs(y - 258) <= 22) {
        if (x >= 54 && x <= 130) return 'exportSave';
        if (x >= 260 && x <= 336) return 'importSave';
    }
    if(view==='pause'&&Math.abs(y-91)<23&&x>=50&&x<=340)return x<195?'guide':'stats';
    if (view === 'pause' && Math.abs(y - 610) <= 23 && Math.abs(x - 283) <= 46)
        return 'sound';
    if (view === 'pause' || view === 'death') {
        if (
            view === 'pause' &&
            Math.abs(y - 610) < 24 &&
            Math.abs(x - 144) <= 83
        )
            return 'bestiary';
        if (
            view === 'pause' &&
            Math.abs(y - 550) < 24 &&
            Math.abs(x - 195) <= 134
        )
            return s.online ? 'leave' : 'lobby';
        if (view === 'pause' && Math.abs(y - 481) < 24) {
            if (Math.abs(x - 125) < 65) return 'skills';
            if (!s.online && Math.abs(x - 265) < 65) return 'roster';
        }
        if (
            Math.abs(x - 195) > 105 ||
            Math.abs(y - 412 - (view === 'death' ? DEATH_OFFSET : 0)) > 25
        )
            return null;
        return view === 'pause' ? 'resume' : b.downMs > 0 ? null : 'revive';
    }
    if (view === 'branch') {
        if (Math.abs(x - 195) < 100 && Math.abs(y - 560) < 24)
            return 'later';
        if (Math.abs(x - 195) > 168) return null;
        for (let i = 0; i < 2; i++)
            if (Math.abs(y - branchY(i)) <= 46) return i === 0 ? 'branch0' : 'branch1';
        return null;
    }
    if (
        b.points>0 &&
        Math.abs(x - 335) < 47 &&
        Math.abs(y - choiceToggleY(b)) < 22
    )
        return 'pick';
    if (canPromote(b) && Math.abs(x - 328) <= 57 && Math.abs(y - 283) <= 26) return 'promote';
    if (s.strip && b.points && y >= CARD_TOP && y <= CARD_TOP + CARD_HEIGHT)
        for (const j of [0, 1, 2] as const)
            if (x >= cardLeft(j) && x <= cardLeft(j) + CARD_WIDTH) return j;
    if (Math.hypot(x - 357, y - 33) <= 25) return 'pause';
    if (s.rewards?.hit(x, y)) return 'bag';
    if (
        b.level >= GEAR.firstLevel &&
        Math.abs(x - 346) <= 34 &&
        Math.abs(y - 102) <= 32
    )
        return protectionHint(b) ? 'protect' : 'bag';
    if (
        !b.novice &&
        b.level >= R.awakenAt &&
        Math.hypot(x - 318, y - 542) <= 41
    )
        return 'awaken';
    return null;
}

export function pill(
    g: Canvas,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string | CanvasGradient,
) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.fillStyle = color;
    g.fill();
}

function orb(g: Canvas, x: number, y: number, r: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
}

export function label(
    g: Canvas,
    text: string,
    x: number,
    y: number,
    size: number,
    color = WHITE,
    width = 360,
) {
    g.fillStyle = color;
    g.font = 'bold ' + size + 'px sans-serif';
    g.fillText(text, x, y, width);
}

function overlay(
    sound: boolean,
    online: string | undefined,
    g: Canvas,
    b: Battle,
    view: ReturnType<typeof mode>,
    atlas: HTMLImageElement,
) {
    g.fillStyle =
        view === 'death' ? 'rgba(10,45,63,.27)' : 'rgba(10,45,63,.58)';
    g.fillRect(-1000, -1000, 2390, 2693);
    if (view !== 'branch') {
        const pause = view === 'pause';
        const cause = !pause ? defeatInfo(b) : undefined;
        g.save();
        if (!pause) g.translate(0, DEATH_OFFSET);
        pill(g, 34, 237, 322, pause ? 415 : cause ? 271 : 232, 32, WHITE);
        if (cause) {
            pill(g, 51, 450, 288, 42, 15, '#e0f5ef');
            label(g, cause.tip, 195, 471, 15, '#11685f', 267);
        }
        if (pause) {
            for (const [x, text] of [
                [53, '导出存档'],
                [261, '导入存档'],
            ] as const) {
                pill(g, x, 240, 76, 36, 14, '#9fd8cf');
                label(g, text, x + 38, 258, 13, '#0d4f56');
            }
            for(const [i,t]of ['冒险手册','战斗统计'].entries()){
                const x=50+i*149;
                pill(g,x,71,141,43,17,'#976731');
                pill(g,x,68,141,43,17,'#ffda82');
                pill(g,x+2,70,137,39,15,'#10685c');
                label(g,t,x+70,91,16,'#fff3b7');
            }
            pill(g, 61, 587, 166, 46, 19, '#e0f5ef');
            pill(g, 237, 587, 92, 46, 19, '#e0f5ef');
            label(g, sound ? '音效 开' : '音效 关', 283, 610, 15, INK);
            label(g, '怪物图鉴', 144, 610, 17, INK);
            pill(g, 61, 527, 268, 46, 19, online ? '#ffe6df' : '#c3f3ea');
            label(
                g,
                online ? '退出队伍' : '好友组队',
                195,
                550,
                17,
                online ? '#a74837' : INK,
            );
            for (const [i, title] of [
                '技能图鉴',
                online || '切换角色',
            ].entries()) {
                pill(g, 61 + i * 140, 458, 128, 46, 19, '#e0f5ef');
                label(g, title, 125 + i * 140, 481, 16, INK);
            }
        }
        label(
            g,
            pause
                ? online
                    ? '组队中 · 战斗继续'
                    : '冒险暂停'
                : b.downMs > 0
                  ? '等待队友救援'
                  : '力竭倒地',
            195,
            282,
            25,
            INK,
        );
        label(
            g,
            cause?.title ?? (b.job +
                '  Lv.' +
                b.level +
                '    ·    第 ' +
                b.wave +
                ' 波    ·    击败 ' +
                b.kills),
            195,
            321,
            15,
            INK,
            280,
        );
        label(
            g,
            pause
                ? '生命 ' +
                      b.hp +
                      ' / ' +
                      b.maxHealth +
                      '     经验 ' +
                      b.xp +
                      ' / ' +
                      b.goal
                : b.downMs > 0
                  ? '队友靠近后可长按救援'
                  : b.lost.deathMessage || '保留等级、技能与穿戴装备',
            195,
            350,
            14,
            '#386573',
            286,
        );
        if (!pause && b.downMs > 0) {
            pill(g, 90, 387, 210, 50, 25, '#e0f5ef');
            label(
                g,
                (b.rescueMs ? '正在救援' : '剩余时间') +
                    ' · ' +
                    Math.ceil(b.downMs / 1000) +
                    ' 秒',
                195,
                412,
                18,
                INK,
            );
            g.restore();
            return;
        }
        pill(g, 90, 391, 210, 50, 25, '#157784');
        pill(g, 90, 387, 210, 50, 25, '#078c85');
        label(g, pause ? '继续冒险' : '前往安全点复活', 195, 412, 18);
        g.restore();
        return;
    }
    {
        pill(g, 95, 536, 200, 48, 24, '#145066');
        label(g, '稍后选择', 195, 560, 16);
    }
    label(g, '选择转职方向', 195, 182, 29);
    label(g, 'Lv.' + b.level + '   ·   选择后立即转职', 195, 219, 15, '#d5fff6');
    const branches = b.branches;
    for (let i = 0; i < 2; i++) {
        const y = branchY(i);
        const [desc, name] = S.branches[branches[i]];
        pill(g, 27, y - 41, 336, 92, 22, 'rgba(8,47,64,.45)');
        pill(g, 27, y - 46, 336, 92, 22, WHITE);
        orb(g, 66, y, 25, i ? '#5276cb' : '#e97449');
        orb(g, 60, y - 15, 5, 'rgba(255,255,255,.32)');
        icon(g, atlas, b.isMage ? (i ? 'star' : 'frost') : (i ? 'wind' : 'fire'), 66, y, 43);
        g.textAlign = 'left';
        label(g, branches[i], 104, y - 15, 19, INK);
        label(g, desc, 104, y + 16, 14, '#355f6c', 244);
        g.textAlign = 'center';
        pill(g, 244, y - 28, 102, 26, 13, '#d9f5ef');
        label(g, name, 295, y - 15, 13, INK, 94);
    }
}

const chains = new WeakMap<Battle, KillChain>();
function drawChain(g: Canvas, b: Battle, s: HudState) {
    let chain = chains.get(b);
    if (!chain) {
        chain = new KillChain();
        chains.set(b, chain);
    }
    chain.observe(b);
    if (chain.count < FEEDBACK.showAt) return;
    g.save();
    // 背包下方留给地图，联机待选技能时再下移一格。
    g.translate(0, pendingUpgrade(b) ? 91 : 41);
    chain.draw(g, b.enemies.length > FEEDBACK.crowd);
    g.restore();
}

const CARD_GAP = 6;
const CARD_WIDTH = (390 - 14 - 2 * CARD_GAP) / 3;
const cardLeft = (slot: number) => 7 + slot * (CARD_WIDTH + CARD_GAP);
const CARD_TOP = 601;
const CARD_HEIGHT = 85;

function wash(g: Canvas, top: number, height: number, a: string, b: string) {
    const grad = g.createLinearGradient(0, top, 0, top + height);
    grad.addColorStop(0, a);
    grad.addColorStop(1, b);
    return grad;
}

function drawToggle(g: Canvas, b: Battle, open: boolean) {
    g.save();
    const y = choiceToggleY(b);
    const w = b.points > 9 ? 91 : 83;
    const x = 380 - w;
    const gold = open ? '#ffe29f' : '#fff4be';
    pill(g, x, y - 15, w, 36, 18, open ? '#112b29b0' : '#a56721');
    pill(g, x, y - 18, w, 36, 18, gold);
    pill(g, x + 1, y - 17, w - 2, 34, 17,
        wash(g, y - 17, 34, open ? '#285855' : '#fff7c9', open ? '#113a3e' : '#ffce56'));
    g.beginPath();
    const d = open ? 1 : -1;
    g.moveTo(x + 9, y - 2 * d);
    g.lineTo(x + 14, y + 3 * d);
    g.lineTo(x + 19, y - 2 * d);
    g.strokeStyle = open ? gold : '#745121';
    g.lineWidth = 2;
    g.stroke();
    const color = g.createLinearGradient(x + 51, y, x + 53, y);
    color.addColorStop(0, open ? '#ffffe6' : '#173e43');
    color.addColorStop(1, open ? '#ffda76' : '#704118');
    g.fillStyle = color;
    g.font = 'bold 13px sans-serif';
    g.fillText((open ? '收起 ×' : '升级 ×') + b.points, x + w / 2 + 8, y + 1, w - 29);
    g.restore();
}

function drawGoal(g: Canvas, name: string, raised: boolean) {
    const y = raised ? -85 : -30;
    pill(g, -49, y - 13, 98, 26, 10, '#ffd46d');
    pill(g, -48, y - 12, 96, 24, 9, wash(g, y - 12, 24, '#245758', '#143741'));
    g.beginPath();
    g.moveTo(-5, y + 12);
    g.lineTo(0, y + 17);
    g.lineTo(5, y + 12);
    g.fillStyle = '#143741';
    g.fill();
    g.strokeStyle = '#ffd46d';
    g.lineWidth = 1;
    g.stroke();
    label(g, '◎', -30, y + 1, 15, '#ffe7a1');
    label(g, name, 10, y + 1, 13, '#ffdf81', 68);
}

function drawChoice(g: Canvas, c: ReturnType<typeof skillChoice>, atlas: HTMLImageElement,
    sheet: HTMLImageElement | undefined, pressed: boolean) {
    const x = -CARD_WIDTH / 2, w = CARD_WIDTH, h = CARD_HEIGHT;
    if (pressed) g.translate(0, 2);
    const shine = !!c.goal || pressed;
    g.save();
    g.shadowColor = shine ? '#ffb111ba' : '#041619aa';
    g.shadowBlur = shine ? 10 : 3;
    pill(g, x, 2, w, h, 14, shine ? '#ae7029' : '#ae7737');
    g.restore();
    if (shine) pill(g, x - 2, -2, w + 4, h + 4, 16, '#ffbc35');
    pill(g, x, 0, w, h, 14, shine ? '#ffdc75' : '#ffedb2');
    pill(g, x + 1, 1, w - 2, h - 2, 13, shine ? '#ffbc35' : '#dec18d');
    pill(g, x + 2, 2, w - 4, h - 4, 12, '#fffef5');
    pill(g, x + 3, 3, w - 6, h - 6, 11,
        wash(g, 0, h, pressed ? '#fffde3' : '#fffef4', pressed ? '#ffdb7c' : '#fff8de'));
    g.save();
    g.clip();
    const gloss = g.createLinearGradient(0, 14, 45, 90);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(1, c.tint);
    g.fillStyle = gloss;
    g.fillRect(x, 0, w, h);
    g.restore();
    const band = g.createLinearGradient(x + 5, 0, -x - 5, 0);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(.24, c.tint);
    band.addColorStop(.76, c.tint);
    band.addColorStop(1, 'rgba(255,255,255,0)');
    pill(g, x + 4, 42, w - 8, 21, 7, band);
    g.save();
    g.shadowColor = '#50290b49';
    g.shadowBlur = 2;
    g.shadowOffsetY = 2;
    if (c.badge >= 0 && sheet) {
        const size = sheet.height;
        g.drawImage(sheet, c.badge * size, 0, size, size, x - 2, -8, 47, 47);
    } else {
        orb(g, x + 21.5, 15.5, 23.5, '#ffd278');
        orb(g, x + 21.5, 15.5, 21.5, '#103e4a');
        g.clip();
        icon(g, atlas, c.icon, x + 21.5, 15.5, 43);
    }
    g.restore();
    label(g, c.title, 20.5, 15, c.title.length > 3 ? 15 : 16, '#173d3c', 70);
    label(g, c.kind, 20.5, 32, 10.5, c.ink, 71);
    const compact = c.label.length + c.value.length > 6;
    const gap = compact ? 2 : 5;
    const size = compact ? 10.5 : 13;
    g.font = 'bold ' + (compact ? 16 : 19) + 'px Arial,sans-serif';
    const valueWidth = Math.min(47, g.measureText(c.value).width);
    const labelWidth = Math.min(109 - valueWidth - gap, c.label.length * size);
    g.fillStyle = c.ink;
    g.fillText(c.value, (labelWidth + gap) / 2, 54, 47);
    label(g, c.label, -(valueWidth + gap) / 2, 54, size, '#24434b', labelWidth);
    if (c.hint) {
        g.font = (c.combo ? 'bold ' : '') + '11px sans-serif';
        g.fillStyle = c.combo ? '#803b10' : '#5a5542';
        g.fillText(c.hint, 0, 72, 111);
    } else {
        g.fillStyle = '#deb56c';
        g.fillRect(-29, 71, 23, 1);
        g.fillRect(6, 71, 23, 1);
        g.translate(0, 71.5);
        g.rotate(Math.PI / 4);
        g.fillRect(-2.5, -2.5, 5, 5);
    }
}

function drawChoices(g: Canvas, b: Battle, s: HudState, atlas: HTMLImageElement,
    sheet: HTMLImageElement | undefined, alert: boolean) {
    g.save();
    g.translate(0, 6 * (1 - (s.fade ?? 1)));
    const base = wash(g, 580, 113, 'rgba(34,75,64,0)', '#09292b');
    base.addColorStop(.18, '#224b406e');
    base.addColorStop(.222, '#173f3c');
    g.fillStyle = base;
    g.fillRect(0, 580, 390, 113);
    g.fillStyle = wash(g, 604, 2, '#fee6a4', '#aa7441');
    g.fillRect(0, 604, 390, 2);
    const key = [b.job, b.level - b.points, b.activeGroup, s.goal?.target, b.benefits.rolls, ...b.skills].join('/');
    if (s.choices?.key !== key)
        s.choices = { key, cards: b.offers.map(i => skillChoice(b, i, s.goal?.target)) };
    const raised = serviceNearby(b);
    for (const [slot, card] of s.choices.cards.entries()) {
        g.save();
        g.translate(cardLeft(slot) + CARD_WIDTH / 2, CARD_TOP);
        if (card.goal && !alert) drawGoal(g, card.goal, raised);
        drawChoice(g, card, atlas, sheet, slot === s.pressed);
        g.restore();
    }
    g.restore();
}

export function canPromote(b: Battle) {
    return b.novice && b.level >= R.promotionAt;
}

// JC01-01 R1 · 360 × 640 下约 92 × 40，徽章和箭头共用触控区。
function drawPromotion(g: Canvas, s: HudState, wings?: HTMLImageElement) {
    const down = s.pressed === 'promote';
    g.save();
    g.translate(328, down ? 285 : 283);
    g.save();
    g.shadowColor = '#17392b88';
    g.shadowBlur = down ? 1 : 5;
    pill(g, -46, down ? -23 : -20, 103, 46, 20, down ? '#ffe998' : '#88541f');
    g.restore();
    const edge = wash(g, -23, 46, '#fffad6', '#ffe8a0');
    edge.addColorStop(.42, '#ffc65b');
    edge.addColorStop(.7, '#dc8e2a');
    pill(g, -46, -23, 103, 46, 20, edge);
    pill(g, -43, -20, 97, 40, 17, '#073d3b');
    const jade = wash(g, -20, 37, '#73d5b2', '#084542');
    jade.addColorStop(.12, '#218e7c');
    jade.addColorStop(.6, '#09645b');
    pill(g, -43, -20, 97, 37, 17, jade);
    if (down) pill(g, -43, -20, 97, 40, 17, '#06282544');
    g.shadowColor = '#073737';
    g.shadowOffsetY = 2;
    label(g, '转职', 15, 0, 19, '#fff8cc');
    g.beginPath();
    g.moveTo(39, -5);
    g.lineTo(44, 0);
    g.lineTo(39, 5);
    g.lineWidth = 3;
    g.strokeStyle = '#ffdd82';
    g.stroke();
    if (wings) g.drawImage(wings, -58, -25, 50, 50);
    else {
        orb(g, -33, 0, 23, '#ffc457');
        orb(g, -33, 0, 20, '#09645b');
        label(g, '✦', -33, 0, 31, '#b8ffed');
    }
    if (s.promotionGlow && !down) {
        g.globalAlpha = s.promotionGlow;
        g.shadowColor = '#ffe791';
        g.shadowBlur = 12;
        orb(g, -33, 0, 23, '#fff9b6');
    }
    g.restore();
}

export function drawHud(
    g: Canvas,
    b: Battle,
    s: HudState,
    atlas: HTMLImageElement,
    portrait: HTMLImageElement,
    mapButton?: HTMLImageElement,
    wardrobe?: HTMLImageElement,
    badges?: HTMLImageElement,
    wings?: HTMLImageElement,
): void {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const intro = !b.started && mode(b, s) === 'field' && !s.online;
    if (!intro) pill(g, 9, 9, 132, 49, 23, SHADE);
    orb(g, 32, 33, 23, WHITE);
    orb(g, 32, 33, 21, b.isMage ? '#ded1ff' : '#c8fff5');
    g.save();
    g.clip();
    const ratio = portrait.width / 1024;
    if ((portrait.width === 1280 && portrait.height === 1776) ||
        (portrait.width === 640 && portrait.height === 888)) {
        const s = portrait.width / 1280;
        const rage = b.job === '血怒战士';
        g.drawImage(portrait, s < 1 ? rage ? 496 : 336 : rage ? 764 : 125, s < 1 ? 496 : rage ? 284 : 51, 78, 78, 11, 12, 42, 42);
    } else if (b.isMage) casterIcon(g,portrait,b.job,11,12,42,true)||g.drawImage(portrait, 55 * ratio, 14 * ratio, 149 * ratio, 149 * ratio, 11, 12, 42, 42);
    else g.drawImage(portrait, 87, 61, 120, 120, 11, 12, 42, 42);
    g.restore();
    if (intro) lightText(g, 'Lv.' + b.level, 75, 20, 14);
    else label(g, 'Lv.' + b.level, 82, 20, 13, WHITE, 49);
    const hp = Math.min(1, b.hp / b.maxHealth),
        xp = Math.min(1, b.xp / b.goal);
    pill(g, 58, 29, 74, 11, 6, '#072536');
    pill(g, 59, 30, 72 * hp, 9, 5, hp < 0.25 ? '#ff8069' : '#83e969');
    if (hp > 0.09)
        pill(g, 61, 31, 72 * hp - 4, 3, 2, hp < 0.25 ? '#ffe1c4' : '#d9ffac');
    pill(g, 58, 43, 74, 8, 4, '#072536');
    pill(g, 59, 44, 72 * xp, 6, 3, '#63ccff');
    const rest = b.waves.phase === 'rest';
    const boss = b.waves.phase === 'boss';
    const leader = boss ? b.enemies.find((e) => e.boss && e.hp > 0) : undefined;
    const timed = b.started && !boss;
    pill(g, 148, 10, 177, 49, 22, '#1b4350');
    if (intro)
        label(g, regionAt(b.world,b.player).name + ' · 第' + b.wave + '波', 209, 34, 14, WHITE, 112);
    else if (leader) {
        label(
            g,
            '第' +
                b.wave +
                '波 · ' +
                Math.ceil((100 * leader.hp) / leader.max) +
                '%',
            209,
            25,
            14,
            WHITE,
            112,
        );
        label(
            g,
            phaseText(leader),
            209,
            44,
            13,
            leader.warning ? '#ffdf91' : leader.enraged ? '#ffad94' : '#9df2e0',
            112,
        );
    } else
        label(
            g,
            rest
                ? ((b.wave + 1) % WAVES.bossEvery === 0
                      ? '首领将至'
                      : '下一波') +
                      ' · ' +
                      (Math.ceil(b.waves.left / 100) / 10).toFixed(1) +
                      ' 秒'
                : regionAt(b.world, b.player).name + ' · 第' + b.wave + '波',
            209,
            timed ? 28 : 34,
            14,
            WHITE,
            112,
        );
    if (timed) {
        const ratio = Math.min(
            1,
            Math.max(0, b.waves.left / (rest ? (b.waves.combatVersion&&b.wave%WAVES.bossEvery?CONTACT.rest:WAVES.restMs) : WAVES.fightMs)),
        );
        pill(g, 163, 42, 92, 5, 2.5, '#123746');
        pill(
            g,
            163,
            42,
            92 * ratio,
            5,
            2.5,
            rest || ratio < 0.16 ? '#ffda77' : '#72e6c3',
        );
    }
    orb(g, 357, 33, 21, intro ? 'rgba(23,57,54,.49)' : SHADE);
    for (const x of [349, 360]) pill(g, x, 24, 5, 18, 2, WHITE);
    const view = mode(b, s);
    if (view === 'field') {
        g.save();
        drawGuide(g, b);
        drawCombatCues(g, b);
        drawChain(g, b, s);
        // 目标条占 61～85，巡查提示占 87～110。
        poisonHud(g,b,115);
        g.restore();
        if (canPromote(b)) drawPromotion(g, s, wings);
        if (b.points) drawToggle(g, b, !!s.strip);
        const x = s.stick?.x ?? (s.strip ? 68 : 74),
            y = s.stick?.y ?? (s.strip ? 551 : 605);
        g.save();
        if(stickOverlap(b,b.player.x+x-195,b.player.y+y-345,s.strip?45:52))g.globalAlpha*=s.stick?.6:.36;
        orb(g, x, y, s.strip ? 45 : 52, 'rgba(23,77,83,.25)');
        g.lineWidth = 2;
        g.strokeStyle = 'rgba(255,255,255,.68)';
        g.stroke();
        orb(
            g,
            x + 31 * (s.stick?.dx ?? 0),
            y + 31 * (s.stick?.dy ?? 0),
            21,
            'rgba(250,255,255,.76)',
        );
        g.restore();
        if (b.level >= GEAR.firstLevel) {
            const option = protectionHint(b);
            if (option) pill(g,315,70,63,65,20,'#ffe08c');
            pill(g, 317, 72, 59, 61, 18, SHADE);
            icon(g, atlas, 'bag', 346, 94, 36);
            label(
                g,
                option ? option.defense ? '防御 ↑' : '血量上限 ↑' : bagSize(b.inventory) + '/' + GEAR.capacity,
                346,
                119,
                12,
                option ? '#ffe08c' : WHITE,
                54,
            );
        }
        if (b.level >= GEAR.firstLevel) s.rewards?.drawBadge(g);
        s.rewards?.draw(g, b, atlas, wardrobe);
        if (!b.novice && b.level >= R.awakenAt) {
            const progress = b.awakened
                ? b.awakened / R.rageTime
                : b.energy / R.chargeMax;
            orb(g, 318, 542, 41, SHADE);
            g.beginPath();
            g.arc(318, 542, 38, -Math.PI / 2, Math.PI * (2 * progress - 0.5));
            g.strokeStyle = '#ffe089';
            g.lineWidth = 5;
            g.stroke();
            const active = b.awakened > 0 && b.job !== '剑士' && b.job !== '法师';
            label(g, active ? S.branches[b.job as keyof typeof S.branches][1] : '觉醒', 318, 534, active ? 14 : 17, '#fff', 62);
            label(
                g,
                b.awakened
                    ? Math.ceil(b.awakened / 1000) + ' 秒'
                    : Math.floor(progress * 100) + '%',
                318,
                555,
                13,
                '#ffe089',
            );
        }
    } else if(view!=='death')overlay(s.rewards?.enabled ?? false, s.online, g, b, view, atlas);
    const progress=s.goal;
    if(progress?.unread && (view==='pause'||view==='field')){
        const x=view==='pause'?176:369, y=view==='pause'?467:16;
        orb(g,x,y,8,WHITE);orb(g,x,y,6,'#f47837');
    }
    const fusion = s.notice && S.fusion.recipes.find(r => s.notice.startsWith(r.name+' · '));
    const failed = s.notice === '技能选项已更新';
    const picking = view==='field' && s.strip && b.points;
    const fresh=progress?.notice(b,view!=='field'||!!s.notice||!!picking);
    if(fresh){
        pill(g,142,572,234,77,19,'#103e47f5');
        pill(g,154,584,52,52,12,'#ffe08a');
        icon(g,atlas,fresh.recipe.icon,180,610,48);
        label(g,fresh.title,290,599,16,'#ffe28d',155);
        label(g,fresh.detail,290,624,13,WHITE,156);
    }
    if (view === 'field' && (fusion || failed)) {
        const y = picking ? 566 : 641;
        pill(g, 61, y-36, 268, 72, 20, failed ? '#bcdfd9' : '#ffdf9a');
        pill(g, 63, y-34, 264, 68, 18, '#103a43f5');
        if (fusion) icon(g,atlas,fusion.icon,99,y,46);
        const [title, description] = s.notice.split('｜');
        const cx = fusion ? 220 : 195;
        label(g,title,cx,y-11,17,'#ffe093',186);
        label(g,description || '本次未扣点，请重新选择',cx,y+13,14,'#fffbea',185);
        if (!picking) { g.restore(); return; }
    }
    if (picking) {
        drawChoices(g, b, s, atlas, badges, !!fusion || failed);
        g.restore();
        return;
    }
    const notice =
        s.notice ||
        (!b.started && view === 'field' ? '拖动移动 · 靠近经验球自动拾取' : '');
    if (intro && !s.notice) lightText(g, notice, 195, 660, 15);
    else if (notice) {
        const w = Math.min(360, notice.length * 16 + 42);
        pill(g, 195 - w / 2, 640, w, 34, 17, SHADE);
        label(g, notice, 195, 657, 15, WHITE, w - 20);
    }
    g.restore();
}
