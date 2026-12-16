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

export function careerOrbit(g: Pen, b: Battle, quiet: boolean) {
    if (quiet || !b.hp) return;
    if (b.job === '御剑使') {
        for (let i = 0; i < CAREERS.blades; i++) {
            const a = b.timer / 420 + (TAU * i) / CAREERS.blades;
            const depth = Math.sin(a);
            blade(
                g,
                b.player.x + 48 * Math.cos(a),
                b.player.y + 29 * depth,
                0.48 * Math.cos(a),
                0.83 + depth * 0.18,
            );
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
