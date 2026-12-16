import type { Effect, Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
type Pen = CanvasRenderingContext2D;
const lowMotion = matchMedia('(prefers-reduced-motion: reduce)');
// 双边沿同一组极坐标采样，弧线末端收尖，升级后保留中央视野。
function trail(
    g: Pen,
    r: number,
    spread: number,
    width: number,
    twist: number,
    color: string | CanvasGradient,
) {
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
        const j = i <= 24 ? i : 48 - i;
        const t = j / 24;
        const a = (t * 2 - 1) * spread;
        const d =
            r * (1 - 0.18 * (2 * t - 1) ** 2 + twist * (t - 0.5)) -
            (i > 24 ? width * Math.sin(t * Math.PI) : 0);
        g.lineTo(d * Math.cos(a), d * Math.sin(a));
    }
    g.fillStyle = color;
    g.fill();
}
export function slash(g: Pen, b: Battle, f: Effect, quiet = false) {
    const t = Math.min(1, f.time / 350);
    if (t >= 1) return;
    const rank = b.ranks[2];
    const evolved = rank >= RULES.evolution;
    const color = f.stage === 3 ? '#ffb33c' : evolved ? '#549cff' : '#00ebc9';
    const r = f.amount * (0.68 + 0.32 * (1 - (1 - t) ** 4));
    const a = Math.min(b.sweep, Math.PI - 0.01);
    g.rotate(f.angle);
    g.globalAlpha *= 1 - t ** 2;
    if (quiet || lowMotion.matches) {
        g.globalAlpha *= 0.56;
        g.shadowBlur = 0;
        trail(g, f.amount, a, 7, 0, color);
        trail(g, f.amount, a, 3, 0, '#f0ffff');
        return;
    }
    const gradient = g.createRadialGradient(0, 0, 0.57 * r, 0, 0, r);
    gradient.addColorStop(0, color + '00');
    gradient.addColorStop(0.65, color + '93');
    gradient.addColorStop(1, '#bffffb');
    trail(g, r, a, r * 0.38, 0.02, gradient);
    g.shadowColor = color;
    g.shadowBlur = 6;
    trail(g, r, a, 5 + rank * 0.55, 0.02, '#f0ffff');
    trail(g, r * 0.95, a * 0.89, 2, -0.1, '#83fffb');
    if (rank >= 2)
        trail(g, r * 0.82, a * 0.82, 4, 0.1, evolved ? '#f9e5ff' : '#bffff7');
    g.shadowBlur = 0;
    if (evolved) {
        // 剑阵沿本次攻击扇面展开，留出角色周围的观察空间。
        for (let i = -2; i <= 2; i++) {
            g.save();
            g.rotate(i * a * 0.38);
            g.translate(r * (0.61 + 0.19 * t), 0);
            g.fillStyle = '#f0ffff';
            g.strokeStyle = '#6483fa';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(21, 0);
            g.lineTo(-4, 4);
            g.lineTo(-9, 0);
            g.lineTo(-4, -4);
            g.closePath();
            g.fill();
            g.stroke();
            g.fillStyle = '#ffdf83';
            g.fillRect(-9, -7, 3, 14);
            g.fillRect(-16, -1.5, 8, 3);
            g.restore();
        }
    }
    for (let i = 0; i < 8 + Math.min(rank, RULES.evolution); i++) {
        const frac = (i * 0.618) % 1;
        const angle = (frac * 2 - 1) * a;
        const d = r * (0.68 + ((i * 13) % 17) / 42 + 0.19 * t);
        g.save();
        g.rotate(angle);
        g.translate(d, 0);
        g.rotate(0.55 + 0.9 * t);
        const l = (5 + (i % 6)) * (1 - t);
        g.fillStyle = i % 3 ? '#f3ffff' : color;
        g.beginPath();
        g.moveTo(-l, 0);
        g.lineTo(0, -1.8);
        g.lineTo(l, 0);
        g.lineTo(1, 1.8);
        g.fill();
        g.restore();
    }
}
export function contact(g: Pen, f: Effect) {
    if (f.time >= 155 || lowMotion.matches) return;
    const t = f.time / 155;
    g.save();
    g.rotate(f.angle);
    g.translate(-21, 0);
    g.globalAlpha = 1 - t * t;
    g.fillStyle = '#fffde5';
    for (let i = 0; i < 7; i++) {
        g.rotate((Math.PI * 2) / 7);
        const length = (13 + 7 * (i % 2)) * (1 - t * 0.6);
        const offset = 12 * t;
        g.beginPath();
        g.moveTo(offset, -2.6);
        g.lineTo(offset + length, 0);
        g.lineTo(offset, 2.6);
        g.fill();
    }
    g.restore();
}
