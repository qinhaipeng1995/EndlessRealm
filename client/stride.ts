import { SWORD, WIZARD } from './wearPoses.ts';

// 原画每格的构图略有偏移。走攻固定腰带，普通跑步固定头部，
// 保留腿部姿态差异，身体起伏交给按距离连续变化的步态曲线。
function makeOffset(mage: boolean, leg: number, attacking: boolean) {
    const frames = mage ? WIZARD : SWORD;
    const index = attacking ? 8 : 4;
    const start = mage ? 0 : 1;
    let x = 0, y = 0;
    for (let i = 0; i < 4; i++) {
        x += frames[start + i][index] / 4;
        y += frames[start + i][index + 1] / 4;
    }
    const frame = frames[start + leg];
    return { x: x - frame[index], y: y - frame[index + 1] };
}

const OFFSETS = Array.from({ length: 16 }, (_, i) =>
    makeOffset(i >= 8, i % 4, (i & 4) !== 0),
);

export function alignStep(
    g: CanvasRenderingContext2D,
    mage: boolean,
    leg: number,
    attacking: boolean,
    size: number,
) {
    const offset = OFFSETS[(mage ? 8 : 0) + (attacking ? 4 : 0) + leg];
    g.translate(offset.x * size / 444, offset.y * size / 444);
}

// 图集原有四个步态与三种出招姿势独立组合。第七格是整身蹲姿，不用于跑动。
export function upperFrame(ready: boolean, time?: number, stage = 1) {
    if (time === undefined || time >= 240) return ready ? 4 : 0;
    if (stage === 2) return time < 80 ? 5 : time < 170 ? 6 : 4;
    if (stage === 3) return time < 55 ? 6 : time < 195 ? 5 : 6;
    return time < 85 ? 6 : 5;
}

function makeStride(mage: boolean, leg: number, upper: number) {
    const base = mage ? WIZARD[leg] : SWORD[leg + 1];
    const torso = mage ? WIZARD[upper] : SWORD[upper + 1];
    const dx = base[8] - torso[8];
    const dy = base[9] - torso[9];
    const pose = torso.map((v, i) =>
        i >= 8 && i < 14 ? base[i] : v + (i % 2 ? dy : dx),
    );
    return { dx, dy, pose, leg, upper, mage };
}

const STRIDES = Array.from({ length: 24 }, (_, i) =>
    makeStride(i >= 12, i % 4, 4 + Math.floor((i % 12) / 4)),
);

export function stride(mage: boolean, leg: number, upper: number) {
    return STRIDES[(mage ? 12 : 0) + (upper - 4) * 4 + leg];
}

// 以腰带为接缝。下层保留跑步衣摆与靴子，上层沿手和武器轮廓外扩。
export function drawStride(
    g: CanvasRenderingContext2D,
    image: HTMLImageElement,
    part: ReturnType<typeof stride>,
    x = 0,
    y = 0,
    size = 444,
) {
    const { dx, dy, leg, upper, mage, pose } = part;
    const w = (image.naturalWidth || image.width) / 4;
    const h = (image.naturalHeight || image.height) / 2;
    const waist = pose[9];
    g.save();
    g.translate(x, y);
    g.scale(size / 444, size / 444);
    g.save();
    g.beginPath();
    g.moveTo(0, waist + 30);
    g.lineTo(130, waist + 30);
    g.quadraticCurveTo(165, waist + 29, 182, waist - 5);
    g.lineTo(330, waist - 5);
    g.lineTo(444, waist + 30);
    g.lineTo(444, 444);
    g.lineTo(0, 444);
    g.closePath();
    g.clip();
    g.drawImage(image, leg * w, 0, w, h, 0, 0, 444, 444);
    g.restore();
    g.beginPath();
    g.moveTo(-60, -60);
    // 法师披风比剑士后襟宽，沿衣摆向腰侧收拢，避免并腿时横切出直边。
    g.lineTo(-60, waist + 18);
    g.lineTo(80, waist + 18);
    g.quadraticCurveTo(133, waist + (mage ? 56 : 46), 178, waist + 14);
    g.quadraticCurveTo(pose[8], waist + 23, pose[8] + 50, waist + 8);
    if (upper === 5) {
        g.lineTo(pose[8] + 78, waist + (mage ? 36 : 13));
        g.lineTo(510, waist + 110);
    } else g.lineTo(510, waist + 13);
    g.lineTo(510, -60);
    g.closePath();
    g.clip();
    g.drawImage(image, (upper - 4) * w, h, w, h, dx, dy, 444, 444);
    g.restore();
}
