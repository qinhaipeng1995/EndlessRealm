import type { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';

type Pen = CanvasRenderingContext2D;
const TAU = 2 * Math.PI;

function crest(g: Pen, job: Battle['job']) {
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
): void {
    if (b.awakened <= 0 || !b.hp) return;
    const job = b.job;
    const color =
        job === '血怒战士'
            ? '#ff7044'
            : job === '御剑使'
              ? '#34e6d0'
              : job === '元素术士'
                ? '#78c6ff'
                : '#cb9aff';
    const age = Math.max(0, RULES.rageTime - b.awakened);
    // 飞剑与星兽已有独立环绕层，避免在头顶再叠一套同形图标。
    const companions = job === '星界召唤师' || job === '御剑使';
    const count = companions ? 2 : 6;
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
        const reach = radius + (companions ? 18 : 0) +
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
        crest(g, job);
        g.restore();
    }
    g.restore();
}
