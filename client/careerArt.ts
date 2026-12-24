import type { Battle, Effect } from '../shared/battle.ts';
import { CAREERS } from '../configs/careers.ts';
import { RULES } from '../configs/battle.ts';

type Pen = CanvasRenderingContext2D;
const TAU = 2 * Math.PI;

function blade(g: Pen, x: number, y: number, angle: number, size: number) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(size, size);
    g.fillStyle = '#125884';
    g.fillRect(-1.8, -2, 3.6, 10);
    g.fillStyle = '#ffcf57';
    g.fillRect(-7, -2, 14, 3);
    for (let side = -1; side <= 1; side += 2) {
        g.fillStyle = side < 0 ? '#fffde7' : '#00ccdc';
        g.beginPath();
        g.moveTo(0, -26);
        g.lineTo(4 * side, -6);
        g.lineTo(0, 0);
        g.fill();
    }
    g.restore();
}

// 以整把飞剑的轴线计算到方向箭头、眉眼、双靴及左右握点的距离。
// 接近时沿原轨道淡出，不改变三剑相位。
function flight(a: number, heading: number) {
    const side = Math.cos(a), depth = Math.sin(a);
    const x = 63 * side, y = 56 * depth + 8;
    const angle = side * (.43 + .47 * Math.max(0, depth)), size = .78 + .10 * depth;
    const dx = Math.sin(angle), dy = -Math.cos(angle);
    function distance(px: number, py: number) {
        const u = Math.min(26 * size, Math.max(-8 * size, (px - x) * dx + (py - y) * dy));
        return Math.hypot(px - x - u * dx, py - y - u * dy);
    }
    const gap = Math.min(
        distance(49 * Math.cos(heading), 49 * Math.sin(heading)) - 14,
        distance(0, -22) - 36, distance(0, 19) - 26,
        distance(-18, 18) - 21, distance(18, 18) - 21,
        distance(-18, -3) - 17, distance(18, -3) - 17,
    );
    const v = Math.min(1, Math.max(0, gap / 8));
    return { x, y, angle, size, alpha: v * v * (3 - 2 * v) * (.88 + .12 * depth) };
}

export function careerOrbit(g: Pen, b: Battle, quiet: boolean) {
    if (quiet || !b.hp) return;
    if (b.job === '御剑使') {

        for (let i = 0; i < CAREERS.blades; i++) {
            const a = b.timer / 420 + TAU * i / CAREERS.blades;
            const pose = flight(a, b.heading);
            if (pose.alpha <= 0) continue;
            g.save();
            g.globalAlpha *= pose.alpha;
            g.translate(b.player.x + pose.x, b.player.y + pose.y);
            g.rotate(pose.angle);
            g.scale(pose.size, pose.size);
            const poly = (color: string | CanvasGradient, points: number[][]) => {
                g.beginPath();
                points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
                g.closePath();
                g.fillStyle = color;
                g.fill();
            };
            const steel = g.createLinearGradient(0, -24, 0, -3);
            steel.addColorStop(0, '#f3ffff');
            steel.addColorStop(.6, '#7ce4e1');
            steel.addColorStop(1, '#1c8499');
            poly('#285669',[[0,-26],[3.7,-8],[1.8,-3],[1.3,6],[0,8],[-1.3,6],[-1.8,-3],[-3.7,-8]]);
            poly(steel,[[0,-26],[3,-8],[0,-3],[-3,-8]]);
            poly('#fffce9',[[0,-26],[0,-4],[-2.5,-8]]);
            poly('#479ca7',[[0,-19],[1.7,-8],[.35,-6]]);
            poly('#77451c',[[-6,-5],[0,-2],[6,-5],[4,-1],[0,1],[-4,-1]]);
            poly('#ffd36c',[[-6,-6],[0,-3],[6,-6],[4,-2],[0,.4],[-4,-2]]);
            poly('#fff0b0',[[0,-8],[3,-3],[0,1],[-3,-3]]);
            poly('#009891',[[0,-5.3],[1.8,-3],[0,-.9],[-1.8,-3]]);
            poly('#ffca64',[[0,3.5],[2,5.7],[0,8],[-2,5.7]]);
            g.restore();
        }
    } else if (b.pets) {
        for (let i = 0; i < b.pets; i++) {
            const p = b.petAt(i);
            g.save();
            g.translate(p.x, p.y);
            for (let s = -1; s <= 1; s += 2) {
                g.fillStyle = '#a050bc';
                g.beginPath();
                g.moveTo(s * 4, -8);
                g.lineTo(s * 12, -16);
                g.lineTo(s * 11, -4);
                g.fill();
                if (b.ranks[2] < RULES.evolution) continue;
                g.fillStyle = '#fff5ad';
                g.beginPath();
                g.moveTo(s * 10, 4);
                g.quadraticCurveTo(
                    s * 13,
                    -5,
                    s * 23,
                    -6 + 4 * Math.sin(b.timer / 95),
                );
                g.quadraticCurveTo(s * 20, 6, s * 10, 4);
                g.fill();
            }
            g.restore();
        }
    }
}

export function careerImpact(g: Pen, b: Battle, f: Effect, t: number) {
    if (
        b.job === '血怒战士' &&
        ((f.kind === 'arc' && f.stage === 3) ||
            (f.kind === 'ring' && f.angle !== 1))
    ) {
        const slam = f.kind === 'arc';
        const r = slam
            ? CAREERS.slamRadius * Math.sqrt(t)
            : f.amount * (1 - 0.78 * (1 - t) ** 4);
        g.save();
        g.lineWidth = 8 * (1 - t);
        g.strokeStyle = '#f65b30';
        for (let i = 0; i < 4; i++) {
            const a = (i * TAU) / 4 + (slam ? 0 : t * 6);
            g.beginPath();
            g.arc(0, 0, r, a, a + 1.35);
            g.stroke();
            if (!slam)
                blade(g, r * Math.cos(a), r * Math.sin(a), a + Math.PI, 0.9);
        }
        if (f.heal) {
            g.fillStyle = '#156441';
            g.font = 'bold 16px sans-serif';
            g.fillText('+' + f.heal, 24, -54 - t * 25);
        }
        g.restore();
    }
    if (b.job === '御剑使' && f.kind === 'ring' && f.angle === 1) {
        for (let i = 0; i < 12; i++) {
            const a = (i * TAU) / 12;
            const r = f.amount * Math.sqrt(t);
            blade(g, r * Math.cos(a), r * Math.sin(a), a + Math.PI / 2, 1.2);
        }
    }
    if (b.job === '元素术士' && f.kind === 'star' && f.path?.[0] && t < 0.5) {
        const p = f.path[0];
        const h = 92 * Math.max(0, 1 - t * 5);
        g.save();
        g.translate(p.x - f.x - h * 0.38, p.y - f.y - h);
        g.fillStyle = '#fa6331';
        g.beginPath();
        g.moveTo(-28, -61);
        g.lineTo(14, -4);
        g.lineTo(-13, 6);
        g.fill();
        g.beginPath();
        g.arc(0, 0, 15, 0, TAU);
        g.fill();
        g.fillStyle = '#fff5a2';
        g.beginPath();
        g.arc(2, 3, 10, 0, TAU);
        g.fill();
        g.restore();
    }
}
