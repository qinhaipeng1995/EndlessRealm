import { phaseText } from './bossPhase.ts';
import type { Rewards } from './rewards.ts';
import { drawCombatCues } from './combatCues.ts';
import { WAVES } from '../../configs/waves.ts';
import { KillChain } from '../feedback.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import { comboTip, tip } from '../skillInfo.ts';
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
    online?: string;
    picking?: boolean;
    paused: boolean;
    stick: { x: number; y: number; dx: number; dy: number } | null;
    notice: string;
    rewards?: Rewards;
};
type HudAction =
    | 'later'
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
    | 'spoils'
    | 'bag'
    | 'map'
    | 'camp'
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
const ORBS = [
    '#ec7547',
    '#8a73da',
    '#1aada0',
    '#597fd1',
    '#df6486',
    '#5283b4',
    '#509b5a',
    '#cd8b34',
    '#409acd',
];

export function pendingUpgrade(b: Battle) {
    return b.points > 0 || (b.novice && b.level >= R.promotionAt);
}
export function choosing(b: Battle, s: HudState) {
    return pendingUpgrade(b) && (!s.online || !!s.picking);
}
function mode(b: Battle, s: HudState) {
    if (s.paused) return 'pause';
    if (b.hp <= 0) return 'death';
    if (!choosing(b, s)) return 'field';
    if (b.points > 0) return 'skill';
    if (b.level >= R.promotionAt && b.novice) return 'branch';
    return 'field';
}

function cardY(skill: boolean, i: number) {
    return (skill ? 244 : 300) + i * 107;
}

export function hitHud(
    x: number,
    y: number,
    b: Battle,
    s: HudState,
): HudAction {
    const view = mode(b, s);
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
    if (view === 'skill' || view === 'branch') {
        if (s.online && Math.abs(x - 195) < 100 && Math.abs(y - 560) < 24)
            return 'later';
        if (Math.abs(x - 195) > 168) return null;
        const skill = view === 'skill';
        for (const i of [0, 1, 2] as const) {
            if (!skill && i === 2) break;
            if (Math.abs(y - cardY(skill, i)) <= 46)
                return skill ? i : i === 0 ? 'branch0' : 'branch1';
        }
        return null;
    }
    if (
        s.online &&
        pendingUpgrade(b) &&
        Math.abs(x - 335) < 47 &&
        Math.abs(y - 232) < 24
    )
        return 'pick';
    if (Math.hypot(x - 357, y - 33) <= 25) return 'pause';
    if (canExplore(b) && Math.abs(x - 346) < 33 && Math.abs(y - 169) < 28)
        return 'map';
    if (nearbyCamp(b) && Math.abs(x - 195) < 55 && Math.abs(y - 574) < 24)
        return 'camp';
    if (s.rewards?.spoils.hit(x, y)) return 'spoils';
    if (s.rewards?.hit(x, y)) return 'bag';
    if (
        b.level >= GEAR.firstLevel &&
        Math.abs(x - 346) <= 34 &&
        Math.abs(y - 102) <= 32
    )
        return 'bag';
    if (
        !b.novice &&
        b.level >= R.awakenAt &&
        Math.hypot(x - 318, y - 579) <= 41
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
    color: string,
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
    const skill = view === 'skill';
    if (!skill && view !== 'branch') {
        const pause = view === 'pause';
        g.save();
        if (!pause) g.translate(0, DEATH_OFFSET);
        pill(g, 34, 237, 322, pause ? 415 : 232, 32, WHITE);
        if (pause) {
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
            b.job +
                '  Lv.' +
                b.level +
                '    ·    第 ' +
                b.wave +
                ' 波    ·    击败 ' +
                b.kills,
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
    if (online) {
        pill(g, 95, 536, 200, 48, 24, '#145066');
        label(g, '稍后选择 · 战斗继续', 195, 560, 16);
    }
    const top = skill ? 131 : 182;
    label(g, skill ? '等级提升' : '选择转职方向', 195, top, 29);
    label(
        g,
        'Lv.' +
            b.level +
            '   ·   ' +
            (skill ? '选择一项强化' : '选择后立即转职'),
        195,
        top + 37,
        15,
        '#d5fff6',
    );
    const offers = b.offers,
        branches = b.branches;
    const ranks = b.skills;
    for (let i = 0; i < (skill ? 3 : 2); i++) {
        const y = cardY(skill, i);
        const index = offers[i];
        const info = index === 2 && b.isMage ? S.mage : S.cards[index];
        const next = ranks[index] + 1;
        const combo = skill && b.level >= S.unlock ? comboTip(b, index) : null;
        const evolved =
            skill &&
            (index === 2
                ? next >= R.evolution
                : b.evolved(index) || !!combo?.changed);
        const pair = combo?.desc;
        const accent = skill ? ORBS[index] : i ? '#5276cb' : '#e97449';
        pill(g, 27, y - 41, 336, 92, 22, 'rgba(8,47,64,.45)');
        pill(g, 27, y - 46, 336, 92, 22, evolved ? '#fff5c9' : WHITE);
        orb(g, 66, y, 25, accent);
        orb(g, 60, y - 15, 5, 'rgba(255,255,255,.32)');
        icon(
            g,
            atlas,
            skill
                ? info[3]
                : b.isMage
                  ? i
                      ? 'star'
                      : 'frost'
                  : i
                    ? 'wind'
                    : 'fire',
            66,
            y,
            43,
        );
        g.textAlign = 'left';
        label(
            g,
            skill ? info[evolved && info[1] ? 1 : 0] : branches[i],
            104,
            y - 15,
            19,
            INK,
        );
        const desc = skill ? tip(b, index, next) : S.branches[branches[i]][0];
        label(g, desc, 104, y + (pair ? 9 : 16), 14, '#355f6c', 244);
        if (pair)
            label(
                g,
                pair,
                104,
                y + 29,
                12,
                combo.changed ? '#9b5007' : '#10746e',
                244,
            );
        g.textAlign = 'center';
        const type =
            (index === 2 && !b.isMage) || index === 3
                ? '物理'
                : index >= 4 && index <= 7
                  ? '被动'
                  : '元素';
        pill(g, 244, y - 28, 102, 26, 13, evolved ? '#ffdd86' : '#d9f5ef');
        label(
            g,
            skill ? type + '  Lv.' + next : S.branches[branches[i]][1],
            295,
            y - 15,
            13,
            INK,
            94,
        );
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
    g.translate(0, s.online && pendingUpgrade(b) ? 91 : 41);
    chain.draw(g, b.enemies.length > FEEDBACK.crowd);
    g.restore();
}

export function drawHud(
    g: Canvas,
    b: Battle,
    s: HudState,
    atlas: HTMLImageElement,
    portrait: HTMLImageElement,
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
    if (b.isMage) g.drawImage(portrait, 55, 14, 149, 149, 11, 12, 42, 42);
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
    if (!intro) pill(g, 149, 11, 155, 47, 22, SHADE);
    if (intro)
        lightText(
            g,
            regionAt(b.world, b.player).name + ' · 第' + b.wave + '波',
            222,
            32,
            16,
        );
    else if (leader) {
        label(
            g,
            '第' +
                b.wave +
                '波 · ' +
                Math.ceil((100 * leader.hp) / leader.max) +
                '%',
            226,
            25,
            15,
            WHITE,
            139,
        );
        label(
            g,
            phaseText(leader),
            226,
            44,
            13,
            leader.warning ? '#ffdf91' : leader.enraged ? '#ffad94' : '#9df2e0',
            140,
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
            226,
            timed ? 28 : 34,
            15,
            WHITE,
            141,
        );
    if (timed) {
        const ratio = Math.min(
            1,
            Math.max(0, b.waves.left / (rest ? WAVES.restMs : WAVES.fightMs)),
        );
        pill(g, 166, 42, 121, 5, 2.5, '#123746');
        pill(
            g,
            166,
            42,
            121 * ratio,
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
        g.restore();
        if (canExplore(b)) {
            pill(g, 317, 142, 59, 54, 17, SHADE);
            const colors = ['#c3f39d', '#66c7bb', '#fbdf86'];
            for (let i = 0; i < 3; i++) {
                const left = 333 + i * 9,
                    offset = i % 2 ? 4 : 0;
                g.beginPath();
                g.moveTo(left, 152 + offset);
                g.lineTo(left + 9, 156 - offset);
                g.lineTo(left + 9, 170 - offset);
                g.lineTo(left, 166 + offset);
                g.closePath();
                g.fillStyle = colors[i];
                g.fill();
            }
            label(g, '地图', 346, 183, 13, WHITE);
        }
        if (s.online && pendingUpgrade(b)) {
            pill(g, 288, 208, 94, 48, 20, '#ffdd86');
            label(
                g,
                b.points ? '升级 ×' + b.points : '可转职',
                335,
                232,
                16,
                INK,
                82,
            );
        }
        if (nearbyCamp(b)) {
            pill(g, 140, 551, 110, 46, 20, '#105965');
            label(g, '进入营地', 195, 574, 16, '#fff3bc');
        }
        const x = s.stick?.x ?? 74,
            y = s.stick?.y ?? 579;
        orb(g, x, y, 52, 'rgba(23,77,83,.25)');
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
        if (b.level >= GEAR.firstLevel) {
            pill(g, 317, 72, 59, 61, 18, SHADE);
            icon(g, atlas, 'bag', 346, 94, 36);
            label(
                g,
                bagSize(b.inventory) + '/' + GEAR.capacity,
                346,
                119,
                12,
                WHITE,
            );
        }
        if (b.level >= GEAR.firstLevel) s.rewards?.drawBadge(g);
        s.rewards?.draw(g, b, atlas);
        if (!b.novice && b.level >= R.awakenAt) {
            const progress = b.awakened
                ? b.awakened / R.rageTime
                : b.energy / R.chargeMax;
            orb(g, 318, 579, 41, SHADE);
            g.beginPath();
            g.arc(318, 579, 38, -Math.PI / 2, Math.PI * (2 * progress - 0.5));
            g.strokeStyle = '#ffe089';
            g.lineWidth = 5;
            g.stroke();
            label(g, b.awakened ? '觉醒中' : '觉醒', 318, 571, 17);
            label(
                g,
                b.awakened
                    ? Math.ceil(b.awakened / 1000) + ' 秒'
                    : Math.floor(progress * 100) + '%',
                318,
                592,
                13,
                '#ffe089',
            );
        }
    } else overlay(s.rewards?.enabled ?? false, s.online, g, b, view, atlas);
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
