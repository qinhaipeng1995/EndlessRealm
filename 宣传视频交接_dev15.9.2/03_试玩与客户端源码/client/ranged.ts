import { RANGED } from '../configs/ranged.ts';
import type { Battle } from '../shared/battle.ts';
import type { Enemy } from '../shared/waves.ts';

type Pen = CanvasRenderingContext2D;
export function drawShooter(g: Pen,e: Enemy,img: HTMLImageElement,time: number,quiet: boolean) {
    const bat = e.ranged === 'bat';
    const charge = e.cast ? 1 - e.cast.left / RANGED[e.ranged!].cast : 0;
    const bob = quiet ? 0 : Math.sin(time / (bat ? 96 : 150) + e.id);
    const width = (bat ? 62 : 51) + charge * 6;
    const lift = bat ? 16 + bob * 3 : 6 + Math.abs(bob) * 2;
    g.save();
    g.translate(e.x,e.y);
    g.fillStyle = '#24392744';
    g.beginPath();
    g.ellipse(0,9,16,5,0,0,Math.PI*2);
    g.fill();
    const y = -lift - 9;
    const h = (bat ? 60 : 51) - charge * 5;
    if (e.flash > 95) g.globalAlpha = .62;
    g.drawImage(img,bat ? 256 : 0,0,256,256,-width/2,y-h/2,width,h);
    g.globalAlpha = 1;
    if (e.hp < e.max) {
        g.fillStyle = '#352942aa';
        g.fillRect(-15,y-27,30,4);
        g.fillStyle = '#ff8064';
        g.fillRect(-14,y-26,28 * Math.max(0,e.hp/e.max),2);
    }
    g.restore();
}
export function drawVolley(g: Pen,b: Battle) {
    g.save();
    for (const e of b.enemies) {
        if (!e.ranged || !e.cast || e.hp <= 0) continue;
        const spec = RANGED[e.ranged];
        const t = 1 - e.cast.left / spec.cast;
        g.strokeStyle = e.ranged === 'bat' ? '#af35d6' : '#ce7413';
        g.lineWidth = 2;
        g.globalAlpha = .45 + t * .5;
        for (const offset of spec.spread) {
            g.save();
            g.translate(e.x,e.y-10);
            g.rotate(e.cast.angle + offset);
            g.beginPath();
            for (let x=25; x<70+65*t; x+=12) { g.moveTo(x,0); g.lineTo(x+7,0); }
            g.stroke();
            g.restore();
        }
        g.beginPath();
        g.arc(e.x,e.y-10,23,-Math.PI/2,Math.PI*(2*t-.5));
        g.stroke();
    }
    g.globalAlpha = 1;
    for (const s of b.waves.shots ?? []) {
        const bat = s.source.ranged === 'bat';
        g.save();
        g.translate(s.x,s.y-10);
        g.rotate(Math.atan2(s.vy,s.vx));
        g.fillStyle = bat ? '#cd58ffaa' : '#ffbf26bb';
        g.beginPath();
        g.moveTo(-31,0); g.lineTo(0,-5); g.lineTo(0,5); g.fill();
        g.strokeStyle = bat ? '#8f29ce' : '#cc6c03';
        g.lineWidth = 3;
        g.beginPath();
        if (bat) {
            g.moveTo(-4,-8);
            g.bezierCurveTo(12,-7,12,7,-4,8);
            g.bezierCurveTo(3,3,3,-3,-4,-8);
        } else g.ellipse(0,0,9,6,0,0,2*Math.PI);
        g.fillStyle = bat ? '#fff5ff' : '#acdf15';
        g.stroke(); g.fill();
        if (!bat) {
            g.lineWidth = 1.5;
            g.strokeStyle = '#ffffce'; g.stroke();
            g.fillStyle = 'white'; g.fillRect(-2,-4,5,2);
        }
        g.restore();
    }
    g.restore();
}
