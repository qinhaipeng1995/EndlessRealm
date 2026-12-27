import type { Battle, Effect } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
const LOW_MOTION = matchMedia('(prefers-reduced-motion: reduce)');
type Pen = CanvasRenderingContext2D;
function star(g: Pen, x: number, y: number, r: number) {
    g.beginPath();
    for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5 - Math.PI / 2,
            d = j % 2 ? r * 0.54 : r;
        g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.closePath();
    g.fill();
    g.stroke();
}
export function drawPets(g: Pen, b: Battle) {
    g.save();
    g.lineWidth = 2;
    g.strokeStyle = '#fffbea';
    g.fillStyle = '#ffca49';
    g.shadowColor = '#a453ff';
    g.shadowBlur = 9;
    for (let i = 0; i < b.pets; i++) {
        const p = b.petAt(i);
        star(g, p.x, p.y, 14);
        g.fillStyle = '#453371';
        for (const dx of [-3, 3]) g.fillRect(p.x + dx - 1, p.y - 2, 2, 4);
        g.fillStyle = '#ffca49';
    }
    g.restore();
}
export function drawMagic(
    g: Pen,
    f: Effect,
    u: number,
    b: Battle,
    staffOffset?: Battle['player'],
    quiet = false,
) {
    quiet ||= LOW_MOTION.matches;
    if (quiet) g.globalAlpha *= 0.6;
    if (f.kind === 'ice') {
        const burst = f.angle === 1;
        const radius = f.amount;
        if (!quiet) g.rotate(u * 0.28);
        g.shadowColor = '#1e96de';
        g.shadowBlur = 0;
        g.strokeStyle = burst ? '#fff' : '#b6ffff';
        g.fillStyle = burst ? '#87dbff50' : '#57d9fe30';
        g.lineWidth = burst ? 3 : 1.7;
        g.beginPath();
        g.arc(0, 0, radius, 0, Math.PI * 2);
        if (!quiet) g.fill();
        g.stroke();
        if (quiet && !burst) return;
        g.fillStyle = burst ? '#70ceff' : '#f8fdff';
        for (let i = 0; i < 6; i++) {
            g.rotate(Math.PI / 3);
            if (!quiet) {
                g.beginPath();
                g.moveTo(0, radius * 0.4);
                g.lineTo(0, radius * 0.83);
                g.moveTo(-radius * 0.16, radius * 0.74);
                g.lineTo(0, radius * 0.57);
                g.lineTo(radius * 0.16, radius * 0.74);
                g.stroke();
            }
            g.beginPath();
            g.moveTo(0, radius * 0.98);
            g.lineTo(4, radius * 0.84);
            g.lineTo(0, radius * 0.69);
            g.lineTo(-4, radius * 0.84);
            g.closePath();
            g.fill();
            g.stroke();
            if (burst && !quiet)
                star(g, radius * (0.4 + u * 0.4), radius * 0.38, 7);
        }
        return;
    }
    g.shadowBlur = quiet ? 0 : 6;
    g.lineWidth = 2;
    if (f.kind === 'moon') {
        const linked = b.evolved(3);
        const twin = b.extras[0] >= RULES.evolution;
        g.rotate(f.angle);
        const travel = f.amount * Math.min(1, u * 2);
        g.translate(travel, 0);
        g.shadowColor = g.strokeStyle = linked
            ? '#f6a635'
            : twin
              ? '#956afa'
              : '#c890ff';
        if (!quiet && twin) {
            g.beginPath();
            g.moveTo(-Math.min(65, travel), 0);
            g.lineTo(-12, -5);
            g.lineTo(-12, 5);
            g.fillStyle = linked ? '#fff4a6cc' : '#ecceffcc';
            g.fill();
        }
        if (!quiet) g.rotate(u * 14);
        g.fillStyle = '#f8eeff';
        if (linked) star(g, 0, 0, 10);
        for (let i = 0; i < 2; i++) {
            g.rotate(Math.PI);
            g.beginPath();
            g.arc(0, 0, 29, -1.5, 1.3);
            g.quadraticCurveTo(28, 0, 2, -29);
            g.fill();
            g.stroke();
        }
        return;
    }
    const t = f.path?.[0];
    if (!t) return;
    const x = t.x - f.x,
        y = t.y - f.y;
    const pet = f.kind === 'pet',
        evolved = b.ranks[2] >= RULES.evolution;
    g.shadowColor = g.strokeStyle = pet
        ? '#ffa23f'
        : evolved
          ? '#ae57ff'
          : '#21d5fe';
    g.fillStyle = '#ffffef';
    g.lineWidth = quiet ? 2 : pet ? 3 : evolved ? 8 : 5;
    g.beginPath();
    if (!pet && staffOffset)
        g.moveTo(
            x * u + staffOffset.x * (1 - u),
            y * u + staffOffset.y * (1 - u),
        );
    else if (!pet) {
        const start = 39 * (f.castFacing ?? b.facing);
        const bend = start * x < 0 ? 48 : 0;
        g.moveTo(start + (x - start) * u, y * u - (8 + 4 * bend * u) * (1 - u));
        if (bend) {
            const mid = (1 + u) / 2;
            g.quadraticCurveTo(start + (x - start) * mid, y * mid - (4 + 2 * bend) * (1 - u), x, y);
        }
    } else g.moveTo(x * u, y * u);
    g.lineTo(x, y);
    g.stroke();
    if (!quiet) {
        g.lineWidth = 2;
        g.strokeStyle = '#fff';
        g.stroke();
    }
    g.shadowBlur = 0;
    g.translate(x, y);
    if (!quiet) g.rotate(u * 3);
    g.strokeStyle = g.shadowColor;
    if (!quiet || !pet) star(g, 0, 0, (quiet ? 9 : pet ? 13 : 23) * (1 - u));
    if (!pet) {
        g.beginPath();
        g.arc(0, 0, f.amount, 0, 2 * Math.PI);
        g.stroke();
        if (quiet) return;
        const d = f.amount * Math.sqrt(u);
        for (let i = 0; i < 5; i++) {
            g.rotate((2 * Math.PI) / 5);
            if (evolved) {
                g.beginPath();
                g.arc(0, 0, d, -0.75, 0);
                g.stroke();
            }
            star(g, d, 0, evolved ? 8 : 5);
        }
    }
}
