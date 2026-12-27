import type { Battle, Effect } from '../../shared/battle.ts';
import { RULES } from '../../configs/battle.ts';
import { WIZARD } from '../wearPoses.ts';

type Pen = CanvasRenderingContext2D;
const VERTICES = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI * (i / 5 - 0.5);
    const len = i % 2 ? 0.56 : 1;
    return { x: len * Math.cos(a), y: len * Math.sin(a) };
});
const TAU = 2 * Math.PI;
function star(
    g: Pen,
    x: number,
    y: number,
    r: number,
    fill: string,
    edge: string,
    width: number,
) {
    g.beginPath();
    for (const v of VERTICES) g.lineTo(x + r * v.x, y + r * v.y);
    g.closePath();
    g.fillStyle = fill;
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.fill();
    g.stroke();
}

// 星灵沿用实际施法坐标，视觉摆动只改变朝向。
export function drawStarPets(g: Pen, b: Battle, quiet: boolean) {
    if (!b.pets) return;
    g.save();
    g.lineJoin = 'round';
    for (let i = 0; i < b.pets; i++) {
        const p = b.petAt(i);
        const active = b.awakened > 0;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(Math.sin(b.timer / 230 + i * 2) * 0.19);
        if (active && !quiet) {
            g.beginPath();
            g.arc(0, 0, 18, 0, TAU);
            g.fillStyle = 'rgba(255,245,151,.34)';
            g.fill();
        }
        star(g, 0, 0, 15, '#ffab43', active ? '#fffad6' : '#733d90', 2);
        star(g, 0, -1, 12, '#ffe55e', '#fff6be', 1.5);
        g.fillStyle = '#4b276a';
        const blink = (b.timer + i * 340) % 2650 > 2540;
        g.fillRect(-4, -2, 2.4, blink ? 1 : 4);
        g.fillRect(1.6, -2, 2.4, blink ? 1 : 4);
        g.fillStyle = '#ff8765';
        g.fillRect(-6, 2, 3, 1.8);
        g.fillRect(3, 2, 3, 1.8);
        g.restore();
    }
    g.restore();
}

// 调用者已平移至发射点并应用生命周期透明度。伤害由战斗逻辑即时结算。
export function drawStarShot(
    g: Pen,
    b: Battle,
    f: Effect,
    u: number,
    quiet: boolean,
) {
    const point = f.path?.[0];
    if (!point) return;
    const main = f.kind === 'star';
    const rain = !main && b.job === '元素术士';
    const evolved = main && (f.rank ?? b.ranks[2]) >= RULES.evolution;
    const color = main
        ? evolved
            ? '#aa59ff'
            : '#14bcfc'
        : rain
          ? '#9a6cff'
          : '#ff9639';
    const tip = WIZARD[6];
    const x0 = main
        ? (tip[2] / 444 - 0.5) * 106 * (f.castFacing ?? b.facing)
        : 0;
    const y0 = main ? (tip[3] / 444 - 0.91) * 106 + 28 - 8 : 0;
    const dx = point.x - f.x - x0,
        dy = point.y - f.y - y0;
    const t = Math.min(1, f.time / 105);
    const bend = main && x0 * (point.x - f.x) < 0 ? 48 : 0;
    const x = x0 + dx * t,
        y = y0 + dy * t - 4 * bend * t * (1 - t);
    const tail = Math.min(1, Math.max(0, (f.time - 55) / 200));
    g.lineJoin = g.lineCap = 'round';
    if (tail < 1) {
        g.beginPath();
        g.moveTo(x0 + dx * tail, y0 + dy * tail - 4 * bend * tail * (1 - tail));
        if (bend) {
            for (let i = 1; i < 8; i++) {
                const v = tail + (t - tail) * i / 8;
                g.lineTo(x0 + dx * v, y0 + dy * v - 4 * bend * v * (1 - v));
            }
        }
        g.lineTo(x, y);
        g.strokeStyle = color;
        g.lineWidth = quiet ? 3 : evolved ? 10 : main ? 7 : rain ? 5 : 4;
        g.stroke();
        if (!quiet) {
            g.strokeStyle = '#fffce8';
            g.lineWidth = 2;
            g.stroke();
        }
    }
    g.save();
    g.translate(x, y);
    if (!quiet) g.rotate(u * 3);
    if (!quiet || main)
        star(
            g,
            0,
            0,
            (quiet ? 10 : evolved ? 25 : main ? 18 : rain ? 13 : 10) * (1 - u),
            main ? '#fffaff' : '#fff396',
            color,
            2,
        );
    g.restore();
    if (!main) return;
    // 从命中帧开始标明真实溅射范围，五级后外圈增加五道彗尾。
    g.translate(point.x - f.x, point.y - f.y);
    g.beginPath();
    g.arc(0, 0, f.amount, 0, TAU);
    g.strokeStyle = color;
    g.lineWidth = evolved ? 3 : 2;
    g.stroke();
    if (quiet || t < 1) return;
    g.rotate(u * 3);
    const r = f.amount * Math.sqrt((f.time - 105) / 375);
    for (let i = 0; i < 5; i++) {
        g.rotate(TAU / 5);
        if (evolved) {
            g.beginPath();
            g.arc(0, 0, r, -0.72, 0);
            g.strokeStyle = '#bd78ff';
            g.stroke();
        }
        star(g, r, 0, evolved ? 8 : 5, '#fffde6', color, 1.5);
    }
}
