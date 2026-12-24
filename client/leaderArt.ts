import type { Enemy } from '../shared/waves.ts';
import { motion,poseLayers } from './leaderMotion.ts';
import { bossPose } from './mini/bossPhase.ts';

type Pen = CanvasRenderingContext2D;

// 上排为首领常态，下排只替换对应的精英起手。词缀和怪物种类互相独立。
export function bodyCell(e: Enemy) {
    if (e.boss) return e.kind === 'king' ? 0 : e.kind === 'elder' ? 1 : 2;
    if (!e.elite || e.variant || !e.warning || !e.affix || e.ranged) return -1;
    return e.kind === 'shell' ? 3 : e.kind === 'guard' ? 4 : e.kind === 'sprinter' ? 5 : -1;
}

export function leaderFrame(
    g: Pen,
    e: Enemy,
    bodies: HTMLImageElement,
    actions: HTMLImageElement,
    facing: number,
    size: number,
    lift: number,
    shift: number,
    reduced: boolean,
    clock=e.age??0,
    sparse=false,
) {
    const body = bodyCell(e);
    if (body < 0 || !bodies?.width || bodies.width * 2 !== bodies.height * 3) return false;
    const pose = actions?.width && actions.width === actions.height ? bossPose(e) : -1;
    const atlas = pose < 0 ? bodies : actions;
    const index = pose < 0 ? body : pose;
    const cell = atlas.width / 3;
    const {height,squash,tilt,charge,hit}=motion(e,body,clock,reduced,lift);
    const side = body === 5 ? Math.sign(e.warning!.x - e.x) || facing : facing;
    const flip = body === 4 || body === 5 ? -side : side;
    g.save();
    g.translate(e.x + shift, e.y);
    g.save();
    g.translate(-size * 0.07, size * 0.28);
    g.scale(1, 0.32);
    const r = size * (0.51 + squash*.14 - Math.max(0,height)*.003);
    const shadow = g.createRadialGradient(0, 0, 0, 0, 0, r);
    shadow.addColorStop(0, '#342613a8');
    shadow.addColorStop(0.55, '#43321658');
    shadow.addColorStop(1, '#41341900');
    g.fillStyle = shadow;
    g.globalAlpha *= 1 - Math.min(0.53, Math.max(0, height) / 36);
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
    g.scale(flip, 1);
    g.translate(0, -height);
    g.save();
    g.translate(0,size*.28);g.rotate(tilt);g.scale(1+squash*.67,1-squash);g.translate(0,-size*.28);
    g.scale(size/320,size/320);g.translate(-160,-192);
    // 转向时整格一起镜像，杖头和爪尖始终跟随身体。
    const draw=()=>g.drawImage(
        atlas,
        (index % 3) * cell,
        Math.floor(index / 3) * cell,
        cell,
        cell,
        0,0,320,320,
    );
    if (reduced || sparse || (pose < 0 && e.warning && e.boss)) draw();
    else poseLayers(g,e,body,pose,clock,charge,hit,draw);
    g.restore();
    if (!reduced && e.flash > 108) {
        // 只在迎击侧闪光，避免消掉眼神或露出下层预警。
        g.translate(size * 0.3, -size * 0.12);
        g.strokeStyle = '#fff6c1';
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < 4; i++) {
            g.moveTo(3, 0);
            g.lineTo(6 + (e.flash - 108) * 0.07, 0);
            g.rotate(Math.PI / 2);
        }
        g.stroke();
    }
    g.restore();
    return true;
}
