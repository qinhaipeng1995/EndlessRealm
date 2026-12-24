import { legFrame } from './legCycle.ts';
import { BLADES, FEET, POSES } from './vanguardFrames.ts';

export const swordJob = (job?: string) => job === '剑士' || job === '血怒战士';
export function vanguardReady(image: HTMLImageElement | undefined, job?: string): image is HTMLImageElement {
    return swordJob(job) && ((image?.width === 1280 && image.height === 1776) ||
        (image?.width === 640 && image.height === 888));
}

type Pen = CanvasRenderingContext2D;
type Swing = { time: number; stage?: number };
const swingCells = [1, 2, 3, 4, 7, 8];
const gaitPoses: number[][] = [];

// 12 步相按实际位移推进。姿势值 0～11 为全身，12～17 为可搭配步态的半身。
export function swordCell(rage: boolean, phase: number, pending: boolean, arc?: Swing, third = false, face = 1) {
    const moving = phase >= 0;
    const t = arc?.time ?? Infinity;
    if (rage && pending && third) return 9;
    if (rage && !pending && arc?.stage === 3 && t < 150) return 10;
    // R1 左右跑各有持剑姿势，一次横跑不随步相换手。
    const low = face < 0;
    if (pending) return rage ? moving ? 16 : 7 : moving ? 14 : 3;
    if (t < 118) return rage ? moving ? 17 : 8 : moving ? 15 : 4;
    if (t < 202) return rage ? moving ? 16 : 7 : moving ? 12 : 3;
    return moving ? (rage ? 16 : 12) + +low : rage ? 6 : 0;
}

function sole(g: Pen, x: number, y: number, quiet: boolean) {
    if (quiet && typeof g.ellipse === 'function') {
        g.beginPath();
        g.ellipse(x, y, 23, 5, 0, 0, Math.PI*2);
        g.fillStyle = 'rgba(54,29,18,.21)';
        g.fill();
        return;
    }
    g.save();
    g.translate(x, y);
    g.scale(1, .23);
    const wash = g.createRadialGradient(0, 0, 1, 0, 0, 35);
    wash.addColorStop(0, 'rgba(54,29,18,.41)');
    wash.addColorStop(1, 'rgba(54,29,18,0)');
    g.fillStyle = wash;
    g.fillRect(-35, -35, 70, 70);
    g.restore();
}

// 仅第三斩收刃时在刃尖下方留五点碎火，避开人物和地面预警。
function embers(g: Pen, t: number) {
    g.save();
    g.translate(407, 398);
    g.globalAlpha *= 1 - t;
    for (let i = 0; i < 5; i++) {
        const x = (i - 1.7) * (9 + t * 25);
        const y = (36 * t - 64 - i % 2 * 47) * t;
        g.fillStyle = i % 2 ? '#ff8335' : '#ffdf6b';
        g.beginPath();
        g.lineTo(x - 5, y);
        g.lineTo(x + (i - 2) * 7, y - 19);
        g.lineTo(x + 5, y + 2);
        g.fill();
    }
    g.restore();
}

// 所有挂点使用人物局部 444 坐标。保持握柄和护手，只有原刃在换装时隐藏。
export function drawVanguard(
    g: Pen, image: HTMLImageElement | undefined, job: string, armed: boolean,
    phase = -1, arc?: Swing, pending = false, third = false, front = false, face = 1, quiet = false,
) {
    if (!vanguardReady(image, job)) return;
    // 同一份动作切片。只改变原图采样框，人物坐标、脚底和八槽挂点始终沿用原稿。
    const s = image.width / 1280;
    const rage = job === '血怒战士';
    const k = front ? rage ? 11 : 5 : swordCell(rage, phase, pending, arc, third, face);
    const blade = k < 12 ? k : swingCells[k - 12];
    let pose = POSES[k];
    let dy = 0;
    if (k >= 12) {
        const step = legFrame(phase);
        const cell = step + (rage ? 12 : 0);
        const feet = FEET[step];
        const ground = Math.max(feet[3], feet[7] + 10);
        const y = 400 - ground - (step % 6 === 5 ? 9 : 0);
        dy = y - pose[9] + 8;
        const key = (k - 12) * 12 + step;
        if (!gaitPoses[key]) {
            const p = pose.map((a, i) => i % 2 ? a + dy : a);
            for (const j of [0, 4]) {
                const i = j ? 12 : 10;
                p[i] = 222 + feet[j];
                p[i + 1] = y + feet[j + 1];
            }
            gaitPoses[key] = p;
        }
        pose = gaitPoses[key];
        if (y + feet[3] > 394) sole(g, 222 + feet[2], 400, quiet);
        if (y + feet[7] > 384) sole(g, 222 + feet[6], 390, quiet);
        g.drawImage(image, cell % 8 * 160 * s, (1488 + Math.floor(cell / 8) * 96) * s,
            160 * s, 96 * s, 62, y - 38, 320, 192);
    } else {
        if (pose[11] > 340) sole(g, pose[10], k === 10 ? 375 : 400, quiet);
        if (pose[13] > 330) sole(g, pose[12] + 9, k === 9 || k === 3 ? 383 : 398, quiet);
    }
    g.drawImage(image, k % 4 * 320 * s, Math.floor(k / 4) * 240 * s,
        320 * s, 240 * s, -98, -44 + dy, 640, 480);
    if (!armed) {
        const edge = BLADES[blade];
        g.drawImage(image, blade % 8 * 160 * s, (1200 + Math.floor(blade / 8) * 144) * s,
            160 * s, 144 * s, edge[0], edge[1] + dy, 320, 288);
    }
    if (k === 10 && !quiet) embers(g, (arc?.time ?? 0) / 150);
    return pose;
}
