import { castLayer } from './astral.ts';
import type { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';

type Pen = CanvasRenderingContext2D;
const TAU = 2 * Math.PI;

function crest(g: Pen, job: string) {
    g.beginPath();
    switch (job) {
        case '血怒战士':
            g.moveTo(-8, 2);
            g.quadraticCurveTo(-8, -4, -4, -7);
            g.lineTo(-3, -3);
            g.quadraticCurveTo(2, -7, 0, -14);
            g.quadraticCurveTo(9, -6, 7, 2);
            g.bezierCurveTo(6, 11, -7, 11, -8, 2);
            break;
        case '御剑使':
            g.moveTo(0, -16);
            g.lineTo(4, -8);
            g.lineTo(3, 3);
            g.lineTo(8, 1);
            g.lineTo(6, 6);
            g.lineTo(2, 6);
            g.lineTo(2, 11);
            g.lineTo(-2, 11);
            g.lineTo(-2, 6);
            g.lineTo(-6, 6);
            g.lineTo(-8, 1);
            g.lineTo(-3, 3);
            g.lineTo(-4, -8);
            break;
        case '元素术士':
            g.moveTo(-7, -2);
            g.lineTo(0, -13);
            g.lineTo(7, -2);
            g.lineTo(0, 9);
            break;
        default:
            g.moveTo(3, -10);
            g.bezierCurveTo(-14, -8, -7, 16, 7, 7);
            g.quadraticCurveTo(-4, 5, 3, -10);
    }
    g.closePath();
    g.stroke();
    g.fill();
    g.fillStyle = '#fffbe3';
    g.beginPath();
    if (job === '星界召唤师') {
        g.arc(5, -3, 2.6, 0, TAU);
    } else {
        g.moveTo(0, job === '御剑使' ? -12 : -6);
        g.lineTo(2, 1);
        g.lineTo(0, 5);
        g.lineTo(-2, 1);
    }
    g.fill();
}

// 贴身纹章表示觉醒状态，攻击范围与命中由战斗事件另绘。
export function drawAwakening(
    g: Pen,
    b: Battle,
    _time: number,
    quiet: boolean,
    sheet?: HTMLImageElement,
): void {
    if (b.awakened <= 0 || !b.hp) return;
    if (sheet && !quiet) castLayer(g, b, sheet, false);
    const job = b.job;
    const color = wakeColor(job);
    const age = Math.max(0, RULES.rageTime - b.awakened);
    // 飞剑与星兽已有独立环绕层，避免在头顶再叠一套同形图标。
    const companions = job === '星界召唤师' || job === '御剑使';
    const count = sheet && job !== '星界召唤师' ? 0 : companions ? 2 : 6;
    const phase = age * 0.0012;
    const opacity = Math.min(1, b.awakened / 250);
    const radius = job === '星界召唤师' ? 78 : 56;
    g.save();
    g.translate(b.player.x, b.player.y - 5);
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = color;
    g.globalAlpha = opacity * (quiet ? 0.42 : 0.72);
    g.lineWidth = quiet ? 1.5 : 2.5;
    g.beginPath();
    g.ellipse(
        0,
        0,
        radius - 5,
        radius * 0.78 - 5,
        0,
        -Math.PI / 2,
        (TAU * b.awakened) / RULES.rageTime - Math.PI / 2,
    );
    g.stroke();
    // 预警时仅保留倒计时弧。起势与收束使用战斗时间，暂停不漂移。
    for (let i = 0; !quiet && i < count; i++) {
        const a = (companions ? Math.PI / 2 : phase) + (TAU * i) / count;
        const depth = -Math.cos(a);
        const t = Math.min(1, Math.max(0, (age - (i % 3) * 55) / 740));
        const pulse = Math.sin(Math.PI * t) ** 2;
        const reach =
            radius +
            (companions ? 18 : 0) +
            pulse * (job === '血怒战士' ? 38 : 19);
        const lift = job === '元素术士' ? 46 * (1 - t) ** 2 : 8 * pulse;
        const size = (0.68 + 0.16 * depth + 0.36 * pulse) * Math.min(1, 5 * t);
        if (!size) continue;
        g.save();
        g.globalAlpha = opacity * (0.74 + 0.18 * depth);
        g.translate(Math.sin(a) * reach, depth * reach * 0.78 - lift);
        g.scale(size, size);
        g.lineWidth = 3;
        g.strokeStyle = job === '血怒战士' ? '#a63140' : '#364190';
        g.fillStyle = job === '元素术士' && i % 2 ? '#ffa84a' : color;
        if (sheet) g.drawImage(sheet,86,160,96,94,-12,-12,24,24);
        else crest(g, job);
        g.restore();
    }
    g.restore();
}

function wakeColor(job: string) {
    return job === '血怒战士'
        ? '#ff7044'
        : job === '御剑使'
          ? '#34e6d0'
          : job === '元素术士'
            ? '#78c6ff'
            : '#cb9aff';
}
type Waking = { hp: number; job: string; awakened?: number };
const OPENING_MS = 480;
// 分段取现有双职业动作图。移动时只替换上身，腿部和装备仍跟随步态。
export function openingFrame(actor: Waking) {
    if (!actor.awakened || actor.hp <= 0) return 0;
    const age = RULES.rageTime - actor.awakened;
    if (age < 0 || age >= OPENING_MS) return 0;
    switch (actor.job) {
        case '血怒战士':
            return age < 150 ? 4 : age < 350 ? 6 : 5;
        case '御剑使':
            return age < 100 ? 5 : age < 290 ? 4 : 6;
        case '元素术士':
            return age < 130 ? 4 : age < 315 ? 5 : 6;
        case '星界召唤师':
            return age < 180 ? 5 : age < 360 ? 6 : 4;
        default:
            return 0;
    }
}

export function openingLift(actor: Waking) {
    const t = (RULES.rageTime - (actor.awakened ?? 0)) / OPENING_MS;
    if (t <= 0 || t >= 1 || actor.hp <= 0) return 0;
    const ease = Math.sin(t * Math.PI) ** 2;
    switch (actor.job) {
        case '血怒战士':
            return -5 * ease;
        case '御剑使':
            return 6 * ease;
        case '元素术士':
            return 9 * ease;
        case '星界召唤师':
            return 5 * ease;
        default:
            return 0;
    }
}

// 小纹章固定在名牌旁。战斗密集时收掉扩散星点，避免与地面预警混淆。
export function peerCrest(
    g: Pen,
    actor: Waking,
    x: number,
    y: number,
    quiet: boolean,
) {
    if (!actor.awakened || actor.hp <= 0 || actor.awakened > RULES.rageTime)
        return;
    const left = actor.awakened / RULES.rageTime;
    if (!(left > 0)) return;
    const color = wakeColor(actor.job);
    g.save();
    g.translate(x, y);
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.arc(0, 0, 12, 0, TAU);
    g.fillStyle = '#103546';
    g.fill();
    g.beginPath();
    g.arc(0, 0, 11, -Math.PI / 2, TAU * left - Math.PI / 2);
    g.lineWidth = 2;
    g.strokeStyle = color;
    g.stroke();
    const t = (RULES.rageTime - actor.awakened) / OPENING_MS;
    if (!quiet && t < 1) {
        g.fillStyle = '#fff0ad';
        for (let i = 0; i < 4; i++) {
            const a = (TAU * (i + 0.5)) / 4;
            const r = 13 + 10 * t;
            g.beginPath();
            g.arc(Math.cos(a) * r, Math.sin(a) * r, 2 * (1 - t), 0, TAU);
            g.fill();
        }
    }
    g.scale(0.62, 0.62);
    g.translate(0, 2);
    g.fillStyle = color;
    g.strokeStyle = '#faf9df';
    g.lineWidth = 1.4;
    crest(g, actor.job);
    g.restore();
}
export function peerOpening(
    actor: Waking & { swing?: unknown; ready?: boolean; hurtMs?: number },
    quiet: boolean,
) {
    return !quiet &&
        !actor.ready &&
        !actor.swing &&
        (actor.hurtMs ?? Infinity) >= 150
        ? openingFrame(actor)
        : 0;
}
