import type { Battle } from '../shared/battle.ts';
import type { Camp } from '../shared/camps.ts';
import { CAMPS } from '../configs/camps.ts';
import { foot } from '../shared/boundaries.ts';

// WR01-C B。安全圈以脚底为准，建筑锚点只影响绘制。
export function campArt(g: CanvasRenderingContext2D, b: Battle, c: Camp, image: HTMLImageElement,
    shift = 0, flora?: HTMLImageElement) {
    const p = foot(b.player);
    const dx = p.x - c.x, dy = p.y - c.y;
    const inside = Math.hypot(dx,dy) <= CAMPS.radius;
    g.save();
    g.translate(c.x,c.y);
    g.beginPath();
    g.arc(0,0,CAMPS.radius,0,Math.PI*2);
    g.fillStyle = inside ? '#35d6ab1c' : '#66d39214';
    g.fill();
    if (inside) {
        g.lineWidth = 7;
        g.strokeStyle = '#5cffe753';
        g.stroke();
    }
    g.lineWidth = 2;
    g.strokeStyle = inside ? '#b1fff3' : '#edffe1bc';
    g.stroke();
    function tile(index:number,x:number,y:number,w:number) {
        const side=image.width/2;
        g.save();
        if (dy < y-6 && dy > y-w && Math.abs(dx-x) < w*.51) g.globalAlpha *= .26;
        g.fillStyle='#34532547';
        g.beginPath();
        if (g.ellipse) g.ellipse(x,y-1,w*.39,w*.085,0,0,7);
        g.fill();
        g.drawImage(image,(index%2)*side,Math.floor(index/2)*side,side,side,x-w/2,y-.89*w,w,w);
        g.restore();
    }
    if (flora) {
        const d=flora.width/3;
        for (let i=0;i<4;i++) {
            const x = i%2 ? -9 : 4;
            g.drawImage(flora,2*d,0,d,d,x-14,9+i*14,28,20);
        }
    }
    // 相邻地标优先，让同侧小物件避开地标。圈心和复活落点始终一致。
    tile(0,shift || -17,-72,shift ? 126 : 154);
    if (shift>=0) tile(1,81,-6,78);
    if (shift<=0) {
        if (!b.world.completed?.[c.key]) tile(2,-85,-39,48);
        tile(3,-82,3,62);
    }
    g.restore();
    return inside;
}
