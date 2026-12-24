import { drawRage } from './rage.ts';
import { rageAtlas } from './rageAtlas.ts';
import { drawVanguard, swordJob, vanguardReady } from './vanguard.ts';
import type { Appearance } from '../shared/appearance.ts';
import { paint } from './outfit.ts';

let atlas: HTMLImageElement | undefined;
export function swordImage(job: string) {
    if (!swordJob(job)) return;
    if(job==='血怒战士'){
        const image=rageAtlas();
        if(image.naturalWidth)return image;
    }
    if (!atlas) {
        atlas = new Image();
        atlas.src = 'client/assets/vanguard.webp';
    }
    return vanguardReady(atlas, job) ? atlas : undefined;
}
export function webSword(g: CanvasRenderingContext2D, image: HTMLImageElement, job: string, look: Appearance | undefined,
    phase: number, arc: { time: number; stage?: number } | undefined, ready: boolean, third = false, face = 1, quiet = false) {
    if(drawRage(g,image,job,look,phase,arc,ready))return;
    const anchors = drawVanguard(g, image, job, (look?.sets[0] ?? -1) >= 0, phase, arc, ready, third, false, face, quiet);
    if (look && anchors) paint(g, false, -1, look, 0, anchors,job,0,phase);
}
