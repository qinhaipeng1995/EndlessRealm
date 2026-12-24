import { ELITES } from '../configs/elites.ts';
import type { Enemy } from '../shared/waves.ts';
import { stroke, tile } from './fxSheet.ts';

type Pen = CanvasRenderingContext2D;
type Shape = { x: number; y: number; outer: number } & (
    { kind: 'ring'; inner: number } | { kind: 'sweep'; start: number; end: number }
);

// 内外边缘来自锁定快照。反向内弧挖空安全区，避免低端画布依赖 evenodd。
export function eliteWarning(g: Pen, w: NonNullable<Enemy['warning']>, outline = false,dense=false) {
    if (w.type !== 'sweep' && w.type !== 'ring') return false;
    const ring = w.type === 'ring';
    const h = ELITES.moves.sweep.halfAngle;
    const a = ring ? -Math.PI / 2 : (w.heading ?? 0) - h;
    const span = ring ? 2 * Math.PI : 2 * h;
    const r = w.radius;
    g.save();
    const { x, y } = w;
    g.lineJoin = 'round';
    g.beginPath();
    if (!ring) g.moveTo(x, y);
    g.arc(x, y, r, a, a + span);
    if (ring) {
        const inner = ELITES.moves.ring.inner;
        g.moveTo(x, y - inner);
        g.arc(x, y, inner, a, a - span, true);
    }
    g.closePath();
    if (!outline) {
        g.fillStyle = 'rgba(246,56,37,.27)';
        g.fill();
        stroke(g, '#fff0bf', 5);
    }
    if(outline&&dense)stroke(g,'#fff3bb',5);
    stroke(g, '#d62724', outline&&!dense ? 1.6 : 3);
    const progress = Math.min(1, Math.max(0, 1 - w.left / w.total));
    g.beginPath();
    g.arc(x, y, r - 4, a, a + span * progress);
    stroke(g, '#b83d1d', 5);
    stroke(g, w.left < 220 ? '#fff7cb' : '#ffdb58', 3);
    if(!ring&&!outline){
        // 亮刃始终沿扇面内缘走，不扩大扇形。
        const tip=a+span*progress;
        g.beginPath();
        g.arc(x,y,r-10,Math.max(a,tip-.34),tip);
        stroke(g,'#fff9cc',3);
    }
    g.restore();
    return true;
}

export function lockedStrike(g: Pen, img: HTMLImageElement | undefined,
    s: NonNullable<Enemy['strike']>, quiet: boolean) {
    const a = s.heading ?? 0;
    const h = ELITES.moves.sweep.halfAngle;
    const shape: Shape = s.type === 'sweep'
        ? {kind:'sweep', x:s.x, y:s.y, outer:s.radius ?? ELITES.moves.sweep.radius, start:a-h, end:a+h}
        : {kind:'ring', x:s.x, y:s.y, outer:s.radius ?? ELITES.moves.ring.radius, inner:ELITES.moves.ring.inner};
    eliteStrike(g, img, shape, 240 - s.left, quiet);
}

// 只绘制传入的几何和时刻，无选敌、伤害、冷却或持久状态。
export function eliteStrike(g: Pen, sheet: HTMLImageElement | undefined, shape: Shape,
    ms: number, quiet = false) {
    if (!(ms >= 0 && ms < 240)) return;
    const p = ms / 240;
    const r = shape.outer;
    g.save();
    g.translate(shape.x, shape.y);
    g.globalAlpha *= Math.min(1, (240 - ms) / 85);
    g.lineJoin = g.lineCap = 'round';
    if (shape.kind === 'sweep') {
        const a = shape.start + (shape.end - shape.start) * (1 - Math.max(0, 1 - p * 1.7) ** 3);
        g.beginPath();
        g.arc(0, 0, r - 8, shape.start, a);
        stroke(g, '#d95214', quiet ? 5 : 9);
        stroke(g, '#fff680', quiet ? 2 : 4);
        if (sheet?.width) tile(g, sheet, 0, (r - 30) * Math.cos(a), (r - 30) * Math.sin(a), 87, 98, a);
    } else {
        const band = r - shape.inner;
        g.beginPath();
        g.arc(0, 0, shape.inner + band / 2, 0, Math.PI * 2);
        stroke(g, '#7637dc34', band);
        for (let i = 0; i < (quiet ? 1 : 2); i++) {
            const d = shape.inner + band * (quiet ? .5 : i ? .73 : .28);
            for (let j = 0; j < 6; j++) {
                g.beginPath();
                for (let k = 0; k < 14; k++) {
                    const a = j * Math.PI / 3 + k * .068 + p * .13 + d * .014;
                    const l = d + Math.sin(k * 11.7 + j * 27 + Math.floor(p * 6)) * 6 + Math.cos(k * 3.3 + j) * 3;
                    g.lineTo(l * Math.cos(a), l * Math.sin(a));
                }
                if (!quiet) stroke(g, '#a868ff70', 8);
                stroke(g, '#7733be', quiet ? 3 : 4.5);
                stroke(g, '#fff5ff', quiet ? 1.5 : 2.2);
            }
        }
    }
    g.restore();
}

// Keep the closing edge in front of allies and summons on both renderers.
export function warningEdge(g: Pen, e: Enemy, p: { x: number; y: number }, dense = false) {
    const mark = e.warning;
    if (!mark || e.hp <= 0 || eliteWarning(g, mark, true)) return;
    const { radius: r, left, total } = mark;
    for (let i = -1; i < (mark.extras?.length ?? 0); i++) {
        const q = i < 0 ? mark : mark.extras![i];
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        const rim = dense && (mark.type === 'shot' || mark.type === 'dash');
        if (d > r + (rim ? 45 : 0)) continue;
        if (rim) {
            g.beginPath();
            g.arc(q.x, q.y, r, 0, Math.PI * 2);
            g.lineWidth = 5;
            g.strokeStyle = '#9c1c26';
            g.stroke();
            g.lineWidth = 2;
            g.strokeStyle = '#ff8053';
            g.stroke();
        }
        g.beginPath();
        g.arc(
            q.x,
            q.y,
            r,
            -Math.PI / 2,
            -Math.PI / 2 +
                Math.PI * 2 * Math.min(1, Math.max(0, 1 - left / total)),
        );
        g.lineCap = 'round';
        g.lineWidth = 5;
        g.strokeStyle = '#ae3135';
        g.stroke();
        g.lineWidth = 2.5;
        g.strokeStyle = left < 400 ? '#fff' : '#ffdc65';
        g.stroke();
    }
}
