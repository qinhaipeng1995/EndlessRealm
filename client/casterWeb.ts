import type { Appearance } from '../shared/appearance.ts';
import { casterReady, casterRow, drawCaster } from './casters.ts';
import { paint } from './outfit.ts';

let atlas: HTMLImageElement | undefined;
export function casterImage(job:string) {
    if (casterRow(job)<0) return;
    if (!atlas) {
        atlas = new Image();
        atlas.src = 'client/assets/casters.webp';
    }
    return casterReady(atlas,job) ? atlas : undefined;
}

export function webCaster(g:CanvasRenderingContext2D,image:HTMLImageElement,job:string,
    look:Appearance|undefined,phase:number,shot:Parameters<typeof drawCaster>[5],
    ready:boolean,hurt:number|undefined,face:number,x:number) {
    const a=drawCaster(g,image,job,(look?.sets[0]??-1)>=0,phase,shot,ready,hurt,face,x);
    if(a && look)paint(g,true,0,look,0,a,job,0,phase);
}
