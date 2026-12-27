import type { Battle } from '../shared/battle.ts';

export function drawHeading(g: CanvasRenderingContext2D, b: Battle, quiet: boolean) {
    const p = b.player;
    if (b.hp > 0 && b.started) {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(b.heading);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(45, -6);
        g.lineTo(52, 0);
        g.lineTo(45, 6);
        g.strokeStyle = '#164e52';
        g.lineWidth = 5;
        g.stroke();
        g.strokeStyle = b.pending ? '#ffdc60' : '#c2fff4';
        g.lineWidth = 2.8;
        g.stroke();
        if (!quiet) {
            const half = b.cone * Math.PI / 360;
            g.beginPath();
            g.arc(0, 0, 45, -half, -half + 0.22);
            g.moveTo(45 * Math.cos(half - 0.22), 45 * Math.sin(half - 0.22));
            g.arc(0, 0, 45, half - 0.22, half);
            g.stroke();
        }
        g.restore();
    }
}
