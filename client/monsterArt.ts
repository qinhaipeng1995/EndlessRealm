import type { Enemy } from '../shared/waves.ts';

type Pen = CanvasRenderingContext2D;
type Position = { x: number; y: number };

// 复用常驻远程图集，普通怪背向帧不增加高清常驻页。
export function hasPoses(sheet?: HTMLImageElement) {
    return !!sheet?.width && sheet.width * 3 === sheet.height * 5;
}

export function poseTile(g: Pen, sheet: HTMLImageElement, i: number, x: number, y: number, w: number, h=w) {
    const s = sheet.width / 5;
    g.drawImage(sheet, (i % 5) * s, Math.floor(i / 5) * s, s, s, x-w/2, y-h/2, w, h);
}

export function jellyFrame(e: Enemy, p: Position) {
    if (e.flash > 0) return 1;
    const dx = e.x - p.x, dy = e.y - p.y;
    if (!e.elite && dy > 24 && dy > Math.abs(dx) * .9) return 3;
    return e.swing || e.strike || dx*dx + dy*dy < 72*72 ? 2 : 0;
}

export function profile(e: Enemy, p: Position) {
    if (e.flash || e.elite || e.variant || e.swing || e.strike || e.warning) return -1;
    if (e.kind === 'sprinter' && e.y-p.y > Math.abs(e.x-p.x)+16) return 9;
    return e.kind === 'ram' && Math.abs(e.x-p.x) > Math.abs(e.y-p.y)*1.45 ? 10 : -1;
}

export function showDamage(e: Enemy, p: Position, crowded:boolean) {
    if (e.hp >= e.max) return false;
    if (!crowded || e.elite || e.boss || e.variant || e.ranged || e.warning || e.swing || e.strike) return true;
    const x=e.x-p.x, y=e.y-p.y;
    // 确保贴身、斩杀线、出招中的敌人始终有血条。
    return e.hp <= e.max * .3 || x*x+y*y < 108*108;
}
