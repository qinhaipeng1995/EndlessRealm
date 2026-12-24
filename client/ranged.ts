import { fungus, poisonFront } from './poisonArt.ts';
import { RANGED, VENOM } from '../configs/ranged.ts';
import { hasPoses, poseTile } from './monsterArt.ts';
import { stroke, tile } from './fxSheet.ts';
import { basis, place } from './mini/bladeBatch.ts';
import type { Battle } from '../shared/battle.ts';
import type { Enemy } from '../shared/waves.ts';

type Pen = CanvasRenderingContext2D;
export function drawShooter(g: Pen,e: Enemy,img: HTMLImageElement,time: number,quiet: boolean,playerX=e.x+1) {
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
    if (e.flash > 95) g.globalAlpha = .82;
    if (hasPoses(img)) {
        const flip = e.cast ? Math.cos(e.cast.angle)<0 : (e.bottle?.x ?? playerX)<e.x;
        const thrown = e.cooldown > VENOM.interval - VENOM.flight - VENOM.wind;
        const charging = !!e.cast;
        const id = e.toxic ? e.bottle ? 5 : thrown ? 6 : 2
            : (bat ? 1 : 0) + (charging ? 3 : e.flash>0 ? 7 : 0);
        const w = e.toxic ? (e.bottle ? 60 : 55) : width;
        const dy = e.toxic ? -18 : bat ? y-3 : y;
        g.save();
        if (flip) g.scale(-1,1);
        const press = quiet ? 0 : charge*.09;
        poseTile(g,img,id,0,dy+press*12,w,w*(1-press));
        g.restore();
    }
    else if(e.toxic)fungus(g,0,y,e.bottle ? .84 : .76,!e.bottle);
    else g.drawImage(img,bat ? 256 : 0,0,256,256,-width/2,y-h/2,width,h);
    g.globalAlpha = 1;
    if (e.hp < e.max) {
        g.fillStyle = '#352942aa';
        const bar = Math.min(y-29, e.toxic ? -55 : bat ? -59 : -46);
        g.fillRect(-15,bar,30,4);
        g.fillStyle = '#ff8064';
        g.fillRect(-14,bar+1,28 * Math.max(0,e.hp/e.max),2);
    }
    g.restore();
}
function missile(g: Pen, img: HTMLImageElement | undefined, bat: boolean, quiet: boolean, art?: HTMLImageElement) {
    if (!quiet) {
        g.beginPath();
        g.moveTo(-4, -2);
        g.quadraticCurveTo(-17, -5, -35, 1);
        g.quadraticCurveTo(-17, 6, -4, 3);
        g.fillStyle = bat ? '#c86aff99' : '#195f46d9';
        g.fill();
        g.beginPath();
        g.moveTo(-29, 1);
        g.lineTo(-7, 0);
        if (!bat) {
            g.moveTo(-14, 0);
            g.lineTo(-20, -3);
            g.moveTo(-16, 0);
            g.lineTo(-21, 3);
        }
        stroke(g, bat ? '#fbdfff' : '#f5ffba', 1.5);
    }
    if (!bat) {
        // 草地上的深墨底、亮边和白色高光在低画质也保留，判定仍由 shared 负责。
        g.beginPath();
        g.ellipse(0,0,11.7,9.1,-.14,0,Math.PI*2);
        g.fillStyle='#143c36';
        g.fill();
        stroke(g,'#fff9b7',1.6);
        if (art && hasPoses(art)) {
            g.rotate(-.14);
            poseTile(g,art,11,0,0,19);
        } else {
            g.beginPath();
            g.ellipse(0,0,9,6.6,-.14,0,Math.PI*2);
            g.fillStyle='#a6d931';
            g.fill();
        }
        g.beginPath();
        g.ellipse(2,-2,3.5,1.55,-.34,0,Math.PI*2);
        g.fillStyle='#ffffde';
        g.fill();
    } else if (art && hasPoses(art)) {
        if (quiet) {
            // 沿月牙弧背垫深色弧，不把扇形三发画成三颗圆点。
            g.beginPath();
            g.moveTo(-6,-8);
            g.bezierCurveTo(12,-14,12,14,-6,8);
            g.quadraticCurveTo(8,0,-6,-8);
            stroke(g,'#411456',3.4);
        }
        poseTile(g,art,12,0,0,quiet ? 20 : 18);
    } else if (img?.width) {
        tile(g, img, 5, -6, 0, 37, 35);
        g.beginPath();
        g.moveTo(-4, -9);
        g.quadraticCurveTo(10, 0, -4, 9);
        stroke(g, '#fff6ff', 1.7);
    } else {
        g.beginPath();
        g.moveTo(-4,-8);
        g.bezierCurveTo(12,-7,12,7,-4,8);
        g.bezierCurveTo(3,3,3,-3,-4,-8);
        stroke(g,'#8f29ce',3);
        g.fillStyle = '#fff5ff';
        g.fill();
    }
}

export function drawVolley(g: Pen, b: Battle, img?: HTMLImageElement, quiet = false, art?: HTMLImageElement, deferShots=false) {
    poisonFront(g,b,quiet,art);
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
        if (t > .45) {
            g.save();
            g.translate(e.x, e.y - 10);
            g.rotate(e.cast.angle);
            g.translate(18, 0);
            g.scale(t, t);
            missile(g, img, e.ranged === 'bat', true, art);
            g.restore();
        }
    }
    g.restore();
    if(!deferShots) flyingShots(g,b,img,quiet,art);
}

// 警戒圈后绘制在途敌弹。投毒与蓄力仍在警戒圈前，不能覆盖冲锋落点。
export function flyingShots(g: Pen, b: Battle, img?: HTMLImageElement, quiet = false, art?: HTMLImageElement) {
    if(!b.waves.shots?.length)return;
    g.save();
    g.globalAlpha=1;
    const base=quiet && b.waves.shots.length>=3 ? basis(g) : undefined;
    for (const s of b.waves.shots ?? []) {
        const bat = s.source.ranged === 'bat';
        const angle=Math.atan2(s.vy,s.vx);
        if(base)place(g,base,s.x,s.y-10,angle);
        else {
            g.save();
            g.translate(s.x,s.y-10);
            g.rotate(angle);
        }
        missile(g, img, bat, quiet, art);
        if(!base)g.restore();
    }
    g.restore();
}
