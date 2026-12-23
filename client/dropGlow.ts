import type { Battle } from '../shared/battle.ts';
import type { Piece } from '../shared/equipment.ts';
import { GEAR } from '../configs/equipment.ts';

export const LIGHT = ['#f0faff', '#85ffc6', '#8deaff', '#f2c0ff', '#ffc58a', '#ffed8f'];
export const TINT = ['#c7d7e0', '#0ba97a', '#228de8', '#9a45eb', '#f66a26', '#f9ac08'];
export const HEIGHT = [0, 0, 56, 74, 95, 118];

export function pickupQuality(p: Piece) {
    return p.quality === 5 ? '获得史诗' : GEAR.qualities[p.quality];
}

// 包含副圈与正在锁定方向的远程怪。可视范围外的普通攻击不打断拾取提示。
export function lootDanger(b: Battle) {
    const { x, y } = b.player;
    for (const e of b.enemies) {
        if (e.hp <= 0) continue;
        if (e.cast && Math.abs(e.x - x) < 220 && Math.abs(e.y - y) < 390) return true;
        const w = e.warning;
        if (!w) continue;
        const dx = 220 + w.radius, dy = 390 + w.radius;
        if (e.boss || (Math.abs(w.x - x) <= dx && Math.abs(w.y - y) <= dy)) return true;
        if (w.extras?.some(p => Math.abs(p.x - x) <= dx && Math.abs(p.y - y) <= dy))
            return true;
    }
    return false;
}

// 普通只留脚下白色底托，精良轻微呼吸，传说橙环向外扩散。
export function groundGlow(
    g: CanvasRenderingContext2D, q: number, x: number, y: number,
    timer: number, id: number, reduced: boolean,
) {
    if (q !== 0 && q !== 1 && q !== 4) return;
    const phase = reduced ? 0.45 : (timer / 1250 + id * 0.27) % 1;
    const pulse = Math.sin(phase * Math.PI);
    g.save();
    g.translate(x, y);
    g.scale(1, 0.31);
    g.beginPath();
    g.arc(0, 0, q === 4 ? 23 + phase * 23 : q === 1 ? 19 + 3 * pulse : 14, 0, 2 * Math.PI);
    if (q === 4) {
        g.globalAlpha = 0.9 * (1 - phase);
        g.strokeStyle = TINT[q];
        g.lineWidth = 4;
        g.stroke();
    } else {
        g.globalAlpha = q === 0 ? 0.45 : 0.48 + pulse * 0.3;
        g.fillStyle = TINT[q];
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = LIGHT[q];
        g.stroke();
    }
    g.restore();
}
