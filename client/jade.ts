import { legFrame } from './legCycle.ts';
import { BALANCE, EDGES, JADE, SOLES } from './jadeAnchors.ts';
import { MOTION } from '../configs/motion.ts';
import { RULES } from '../configs/battle.ts';

export function jadeReady(image: HTMLImageElement | undefined, job: string): image is HTMLImageElement {
    return job === '御剑使' && image?.width === 2304 && image.height === 1368;
}

// 固定后跟与前掌的投影中心，按各区域最低点淡出离地阴影。
function shadow(g: CanvasRenderingContext2D, index: number) {
    const p = (index < 24 ? index : 24 + index % 12) * 12;
    for (let j = p; j < p + 12; j += 3) {
        const h = (SOLES.charCodeAt(j + 2) - 33) / 1000;
        if (h > .13) continue;
        const x = (SOLES.charCodeAt(j) - 33) * 2;
        const y = (SOLES.charCodeAt(j + 1) - 33) * 2;
        const r = 26 + h * 80;
        g.save();
        g.translate(x, y);
        g.scale(1, .31);
        const shade = g.createRadialGradient(0, 0, 1, 0, 0, r);
        shade.addColorStop(0, 'rgba(53,32,19,' + .42 * Math.exp(-h * 19) + ')');
        shade.addColorStop(1, 'rgba(57,42,23,0)');
        g.fillStyle = shade;
        g.fillRect(-r, -r, 2 * r, 2 * r);
        g.restore();
    }
}

const poses: number[][] = [];
export function drawJade(
    g: CanvasRenderingContext2D, image: HTMLImageElement | undefined, job: string,
    armed: boolean, phase: number, arc: { time: number; stage?: number } | undefined,
    ready: boolean, hurt: number | undefined, time: number,
) {
    if (!jadeReady(image, job)) return;
    const t = arc && arc.time < 260 ? arc.time : -1;
    const index = phase >= 0
        ? legFrame(phase) + (ready ? 36 : t < 0 ? 24 : t < 95 ? 48 : 60)
        : ready ? 7
        : t >= 0 ? 8 + 5 * Math.max(0, Math.min(2, (arc?.stage || 1) - 1)) + Math.floor(t / 52)
        : hurt !== undefined && hurt < 150 ? 4 + Math.floor(hurt / 50)
        : Math.floor(time / 180) % 4;
    const i = index % 12;
    if (phase >= 0) {
        // 与外层穿戴共享这次平移，出招期间仍按实际位移更新原步相。
        const fraction = (phase * 3 / MOTION.stepMs) % 1;
        const dx = (.5 - fraction) * RULES.speed * MOTION.stepMs / 3000 * 444 / 106;
        g.translate(BALANCE[i] + (i % 6 <= (i < 6 ? 3 : 2) ? dx : 0), 0);
    }
    shadow(g, index);
    const scale = 444 / 180;
    g.drawImage(image, i * 192, Math.floor(index / 12) * 180, 192, 180, 0, 0, 192 * scale, 444);
    if (!armed) {
        const j = index * 4;
        const x = EDGES.charCodeAt(j) - 33, y = EDGES.charCodeAt(j + 1) - 33;
        const w = EDGES.charCodeAt(j + 2) - 33, h = EDGES.charCodeAt(j + 3) - 33;
        g.drawImage(image, index % 24 * 96 + 1, 1081 + Math.floor(index / 24) * 96,
            w, h, x * scale, y * scale, w * scale, h * scale);
    }
    return poses[index] ??= Array.from(JADE[index], c => (c.charCodeAt(0) - 32) * 5);
}
