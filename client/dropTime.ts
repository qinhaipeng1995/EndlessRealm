import { GEAR } from '../configs/equipment.ts';
import { pill, label } from './mini/hud.ts';

export function timeBadge(g: CanvasRenderingContext2D, ms: number, x: number, y: number, map = false) {
    if (!(ms > 0 && ms < Infinity)) return;
    const cfg = GEAR.ground;
    const urgent = ms <= cfg.urgentMs, soon = ms <= cfg.warningMs;
    const w = map ? 98 : 69;
    g.save();
    pill(g, x - w / 2, y - 12, w, 24, 12, soon ? '#ffdc82' : '#98efde');
    pill(g, x - w / 2 + 1, y - 11, w - 2, 22, 11, urgent ? '#b93621' : soon ? '#924909' : '#18565a');
    const cx = x - w / 2 + 14;
    g.fillStyle = '#ffe087';
    g.fillRect(cx - 2, y - 9, 4, 3);
    g.beginPath();
    g.arc(cx, y, 7, 0, Math.PI * 2);
    g.fillStyle = '#fff6ca';
    g.fill();
    g.strokeStyle = '#a54a1d';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(cx, y - 4);
    g.lineTo(cx, y);
    g.lineTo(cx + 3, y + 2);
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    label(g, (map ? '剩 ' : '') + Math.ceil(ms / 1000) + ' 秒', x + 9, y + 1, 13, '#fff', w - 28);
    g.restore();
}
