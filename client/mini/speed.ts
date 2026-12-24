import type { Battle } from '../../shared/battle.ts';
import { drawSpeedBook } from '../speedBook.ts';
export { speedChoice } from '../speedBook.ts';
import type { BattleSpeed } from '../battleSpeed.ts';
import { label, pill } from './hud.ts';

type Pen = CanvasRenderingContext2D;
export function speedHit(x: number, y: number) {
    return Math.abs(x - 296) <= 26 && Math.abs(y - 34) <= 22;
}

const colors = ['#295f66', '#80efce', '#ffda86'];
const ink = ['#ffffff', '#105045', '#68410e'];

function arrows(g: Pen, x: number, y: number, color: string) {
    g.strokeStyle = color;
    g.lineWidth = 2.6;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < 2; i++, x += 6) {
        g.moveTo(x,y-5);
        g.lineTo(x+5,y);
        g.lineTo(x,y+5);
    }
    g.stroke();
}

export function drawSpeed(g: Pen, speed: BattleSpeed, online: boolean, b: Battle, atlas?: HTMLImageElement) {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const n = online ? 0 : speed.rate - 1;
    pill(g,270,12,52,44,19,n === 2 ? '#fff4c4' : '#afe8da');
    pill(g,271,13,50,42,18,online ? '#486472' : colors[n]);
    if (online) {
        g.strokeStyle = '#fff';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(282,33,4,Math.PI,Math.PI*2);
        g.stroke();
        pill(g,276,33,12,9,2,'#fff');
    } else if (n) arrows(g,276,34,ink[n]);
    label(g,(n+1)+'×', n || online ? 304 : 296,34,19,ink[n]);
    if (speed.open) {
        g.fillStyle = '#082c3752';
        g.fillRect(-600,-600,1600,2000);
        drawSpeedBook(g, atlas);
    } else if (!speed.obscured(b)) {
        const y = b.waves.phase === 'boss' ? 113 : 105;
        const w = Math.min(194, speed.tip.length * 14 + 28);
        pill(g,209-w/2,y-17,w,34,17,'#0c3848f5');
        label(g,speed.tip,209,y,14,'#fff4cc',w-20);
    }
    g.restore();
}
