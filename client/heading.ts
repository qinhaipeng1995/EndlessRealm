import { escapeRay } from './mini/bossEscape.ts';
import type { Battle } from '../shared/battle.ts';

export function drawHeading(g: CanvasRenderingContext2D, b: Battle, quiet: boolean) {
    const p = b.player;
    if (b.hp > 0 && b.started) {
        const dir = b.waves?.phase === 'boss' ? escapeRay(b) : undefined;
        if (dir) return dir;
        // 短单箭头是朝向，压在精英落点上时不能充当撤离指示。
        if (b.enemies?.some(e=>e.hp>0&&e.affix&&e.warning&&
            Math.hypot(e.warning.x-p.x,e.warning.y-p.y)<=e.warning.radius+100))return;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(b.heading);
        // 法系收杖时杖珠最大延伸到脚底投影前方约 50，箭头留出轮廓间隙。
        const radius=b.isMage?(b.pets?82:60):45;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(radius, -6);
        g.lineTo(radius+7, 0);
        g.lineTo(radius, 6);
        g.strokeStyle = '#164e52';
        g.lineWidth = 5;
        g.stroke();
        g.strokeStyle = b.pending ? '#ffdc60' : '#c2fff4';
        g.lineWidth = 2.8;
        g.stroke();
        if (!quiet) {
            const half = b.cone * Math.PI / 360;
            g.beginPath();
            const span=9.9/radius;
            g.arc(0, 0, radius, -half, -half + span);
            g.moveTo(radius * Math.cos(half - span), radius * Math.sin(half - span));
            g.arc(0, 0, radius, half - span, half);
            g.stroke();
        }
        g.restore();
    }
}
