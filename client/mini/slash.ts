import { arc } from '../skillGrowth.ts';
import { swordSweep } from '../../shared/skillValues.ts';
import { RULES } from '../../configs/battle.ts';
import type { Battle, Effect } from '../../shared/battle.ts';

type Pen = CanvasRenderingContext2D;

// 按实际扇形切出内弧，支持超过半圈的横扫。
function trail(
    g: Pen,
    r: number,
    span: number,
    thickness: number,
    color: string | CanvasGradient,
) {
    g.beginPath();
    g.arc(0, 0, r, -span, span);
    const steps = Math.ceil(span * 12);
    for (let i = steps; i >= 0; i--) {
        const a = span * ((2 * i) / steps - 1);
        const inner = r - thickness * Math.sin((Math.PI * i) / steps);
        g.lineTo(inner * Math.cos(a), inner * Math.sin(a));
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
}

export function drawSlash(g: Pen, b: Battle, f: Effect, quiet: boolean) {
    const t = Math.min(1, f.time / 340);
    if (t < 0 || t >= 1 || f.amount <= 0) return;
    const rank = f.rank ?? b.ranks[2],
        evolved = rank >= RULES.evolution;
    const glow = f.stage === 3 ? '#ffa136' : evolved ? '#16baff' : '#08dcc8';
    const edge = f.stage === 3 ? '#ffeb97' : evolved ? '#affaff' : '#9ffff5';
    const reach = f.amount,
        span = swordSweep(rank);
    const radius = reach * (0.76 + 0.24 * (1 - Math.pow(1 - t, 3)));
    const width = f.stage === 3 ? 32 : evolved ? 28 : 25;
    g.rotate(f.angle);
    const fade = Math.min(1, (1 - t) * 1.75);
    if(rank>0&&!quiet&&f.stage!==3&&typeof g.scale==='function'&&typeof g.createLinearGradient==='function'&&typeof g.bezierCurveTo==='function') {
        g.globalAlpha=fade;
        g.rotate((f.stage===2?-1:1)*(.22-t*.28));
        g.scale(radius/130,radius/130);
        arc(g,Math.min(5,rank));
        return;
    }
    // 渐变沿半径衰减，保留剑尖白线与透出草色的内侧。
    if (!quiet && typeof g.createRadialGradient === 'function') {
        const band = g.createRadialGradient(
            0,
            0,
            Math.max(0, radius - width * 2),
            0,
            0,
            radius + 8,
        );
        const tint = f.stage === 3 ? '255,161,54' : evolved ? '21,183,255' : '8,235,199';
        band.addColorStop(0, 'rgba(' + tint + ',0)');
        band.addColorStop(0.38, 'rgba(' + tint + ',0.27)');
        band.addColorStop(0.66, glow);
        band.addColorStop(0.78, edge);
        band.addColorStop(0.84, '#f6fffb');
        band.addColorStop(1, 'rgba(' + tint + ',0)');
        g.globalAlpha = fade;
        trail(g, radius + 8, span, width * 2 + 8, band);
        g.save();
        g.rotate((f.stage === 2 ? -1 : 1) * (.22 - t*.28));
        trail(g, radius - 6, span * .73, width * .54, '#f4fffca0');
        trail(g, radius - width * .95, span * .48, width * .2, '#c6fff499');
        g.restore();
        // 两道错开的细弧在中间断开，给命中火花留空间。
        g.save();
        g.rotate(-span * 0.46);
        trail(g, radius - width * 0.86, span * 0.4, 2.8, '#cffff5');
        g.rotate(span * 1.04);
        trail(g, radius - width * 0.58, span * 0.36, 2, '#eafff9');
        g.restore();
    } else {
        g.globalAlpha = fade * 0.83;
        trail(g, radius, span, width * 0.78, glow);
        trail(g, radius, span, width * 0.45, edge);
    }
    g.globalAlpha = fade;
    trail(g, radius, span, width * 0.24, '#fffffa');
    if (evolved) {
        g.save();
        g.rotate(-0.14);
        trail(g, radius * 0.76, span * 0.95, 6, '#cffdfc');
        g.restore();
    }
    if (quiet) return;
    for (let i = 0; i < (evolved ? 11 : 7); i++) {
        const a = span * (((i * 0.79) % 1.8) - 0.9) + 0.22 * t;
        const r = radius + (i % 3 === 0 ? -1 : 1) * (12 + 28 * t + 3 * (i % 4));
        const dx = Math.cos(a),
            dy = Math.sin(a);
        const x = dx * r,
            y = dy * r;
        const d = (2.7 + (i % 3)) * (1 - t);
        const vx = d * (0.72 * dx - 2.2 * dy);
        const vy = d * (0.72 * dy + 2.2 * dx);
        g.fillStyle = i % 2 ? edge : '#fff';
        g.beginPath();
        g.moveTo(x - vx, y - vy);
        g.lineTo(x + d * dx, y + d * dy);
        g.lineTo(x + vx, y + vy);
        g.lineTo(x - d * dx, y - d * dy);
        g.fill();
    }
}
