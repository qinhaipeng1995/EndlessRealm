import { WAVES } from '../../configs/waves.ts';
import type { Enemy } from '../../shared/waves.ts';
import type { Point } from '../../shared/battle.ts';

export function drawRegionSignal(
    g: CanvasRenderingContext2D,
    e: Enemy,
    form: number,
    w: number,
    lift: number,
    face: number,
    p: Point,
    time: number,
    quiet: boolean,
) {
    if (form === 1) {
        if (
            quiet ||
            Math.hypot(e.x - p.x, e.y - p.y) <= WAVES.regions[1].burstRange ||
            e.freezeMs ||
            e.arrival
        )
            return;
        g.save();
        g.translate(e.x, e.y - lift);
        g.rotate(Math.atan2(e.y - p.y, e.x - p.x));
        g.strokeStyle = '#f4ffb8';
        g.lineWidth = 2.4;
        g.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
            const start = 19 + ((time * 0.06 + e.id + i * 5) % 13);
            g.beginPath();
            g.moveTo(start, i * 6);
            g.lineTo(start + (i ? 7 : 13), i * 6);
            g.stroke();
        }
        g.restore();
        return;
    }
    if (form === 2) {
        if (e.hp === e.max && !e.restored) return;
        const x = e.x + 24,
            y = e.y - w * 0.55 - lift + 2;
        g.save();
        g.beginPath();
        g.arc(x, y, 6, 0, Math.PI * 2);
        g.fillStyle = e.restored ? '#584d70' : '#087458';
        g.fill();
        g.fillStyle = '#fcffde';
        g.fillRect(x - 4, y - 1, 8, 2);
        if (!e.restored) g.fillRect(x - 1, y - 4, 2, 8);
        g.restore();
        return;
    }
    if (form !== 5 || (!e.warning && !e.followUp)) return;
    // 第一次蓄力给两枚箭头，第一击刚结束时就改为一枚，提示即将补冲。
    const count = e.followUp && e.warning ? 2 : 1;
    g.save();
    // 贴身时向侧边偏移，避开主角头部。
    const overlap = Math.abs(p.x - e.x) < 35 && Math.abs(p.y - e.y) < 55;
    g.translate(
        e.x + (overlap ? (e.x < p.x ? -38 : 38) : 0),
        e.y - w * 0.55 - lift - 10,
    );
    g.scale(face, 1);
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < count; i++) {
        const x = 8 * (i - count / 2);
        g.moveTo(x, -4);
        g.lineTo(x + 5, 0);
        g.lineTo(x, 4);
    }
    g.strokeStyle = '#7b3020';
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = '#ffe28b';
    g.lineWidth = 2.5;
    g.stroke();
    g.restore();
}
