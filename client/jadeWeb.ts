import type { Appearance } from '../shared/appearance.ts';
import { drawJade } from './jade.ts';
import { paint } from './outfit.ts';

let atlas: HTMLImageElement | undefined;
export function jadeImage(job: string) {
    if (job !== '御剑使') return;
    if (!atlas) {
        atlas = new Image();
        atlas.src = 'client/assets/jade.webp';
    }
    return atlas.naturalWidth === 2304 && atlas.naturalHeight === 1368 ? atlas : undefined;
}

export function webJade(
    g: CanvasRenderingContext2D, image: HTMLImageElement, look: Appearance | undefined,
    phase: number, arc: {time: number; stage?: number} | undefined,
    ready: boolean, hurt: number | undefined, time: number,
) {
    const anchors = drawJade(g, image, '御剑使', (look?.sets[0] ?? -1) >= 0, phase, arc, ready, hurt, time);
    // 长剑会越过正方形的穿戴缓存，直接按投影坐标绘制。
    if (look && anchors) paint(g, false, -1, look, 0, anchors, '御剑使', time, phase);
}
