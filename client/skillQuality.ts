import type { Peer } from './partyView.ts';
import type { Battle } from '../shared/battle.ts';
export const modes = ['华丽', '标准', '精简'];
export const style = {
    level: 1,
    get lite() {
        return this.level === 2;
    },
    peer(quiet: boolean) {
        return quiet || this.lite ? 0.09 : this.level === 0 ? 0.43 : 0.26;
    },
    change(level: number) {
        this.level = level;
        try {
            save?.(String(level));
        } catch {
            /* 存储不可用时保留本次画质 */
        }
    },
};
let save: ((level: string) => void) | undefined;
export function initQuality(
    read: () => unknown,
    write: (level: string) => void,
) {
    save = write;
    try {
        const key = read();
        if (key === '0' || key === '1' || key === '2')
            style.level = Number(key);
    } catch {
        /* 默认标准 */
    }
}

// 在预警和人物之前绘制队友电弧，只连接本次同步的实际落点。
export function peerLightning(
    g: CanvasRenderingContext2D,
    b: Battle,
    peers?: readonly Peer[],
    reduced = false,
    origin?: (p:Peer)=>{x:number;y:number}|undefined,
) {
    if (!peers) return;
    for (const p of peers) {
        const points = p.lightning;
        if (p.hp <= 0 || !points || points.length < 2) continue;
        g.save();
        g.globalAlpha = style.peer(reduced || b.effects.length > 36);
        g.lineJoin = 'round';
        g.beginPath();
        const start=origin?.(p);
        let x = start?.x ?? points[0].x,
            y = start?.y ?? (points[0].y - 30);
        g.moveTo(x, y);
        for (let i = 1; i < points.length; i++) {
            const q = points[i],
                dx = q.x - x,
                dy = q.y - y;
            const segments=reduced && start ? 3 : 6;
            for (let j = 1; j < segments; j++) {
                const k = j / segments,
                    offset = (j % 2 ? 1 : -1) * 0.063;
                g.lineTo(x + dx * k - dy * offset, y + dy * k + dx * offset);
            }
            x = q.x;
            y = q.y;
            g.lineTo(x, y);
        }
        g.strokeStyle = '#9929ff';
        g.lineWidth = style.lite || (reduced && start) ? 3 : 7;
        g.stroke();
        g.strokeStyle = '#fffaff';
        g.lineWidth = 2;
        g.stroke();
        g.restore();
    }
}
