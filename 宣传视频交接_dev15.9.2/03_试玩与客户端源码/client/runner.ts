import {clipCape} from './cape.ts';
import { LEGS, legFrame } from './legCycle.ts';
import { SWORD, WIZARD } from './wearPoses.ts';
import { MOTION } from '../configs/motion.ts';

type Pen = CanvasRenderingContext2D;
const CELL = 444;

// 每种上身姿态共用固定腰心。腿部换帧不会推移武器、发冠或饰品。
function compose(mage: boolean, pose: number, step: number) {
    const source = mage ? WIZARD[pose] : SWORD[pose + 1];
    const waistX = mage ? 258 : 235;
    const waistY = mage ? 276 : 268;
    const dx = waistX - source[8], dy = waistY - source[9];
    const anchors = source.map((v, i) => v + (i % 2 ? dy : dx));
    for (let i = 0; i < 2; i++) {
        const leg = LEGS[step][i];
        anchors[10 + i * 2] = waistX + leg.ankleX + 10 * Math.sin(leg.roll);
        anchors[11 + i * 2] = waistY + leg.ankleY - 10 * Math.cos(leg.roll);
    }
    return { dx, dy, anchors, waistX, waistY, pose, step, mage };
}

const RUN = Array.from({ length: 168 }, (_, i) =>
    compose(i >= 84, Math.floor(i / 12) % 7, i % 12),
);

export function runPart(mage: boolean, frame: number, upper: number, step: number) {
    return RUN[(mage ? 84 : 0) + (upper || frame) * 12 + step];
}

// 同一贴图分区围绕发带及披风根部摆动，遮罩留出重叠以免露出背景。
function flowing(
    g: Pen, image: HTMLImageElement, sx: number, sy: number, w: number, h: number,
    mage: boolean, sway: number, idle: boolean,
) {
    const cut = mage ? 100 : 126;
    const split = idle ? 189 : 179;
    for (let i = 0; i < 2; i++) {
        const top = i ? split : 0;
        const height = i ? 138 : split;
        const pivot = i ? split + 54 : 90;
        g.save();
        g.translate(cut, pivot);
        g.rotate(sway * (i ? 1 : mage ? 0 : -0.68));
        g.drawImage(image, sx, sy + top * h / CELL, w * (cut + 4) / CELL,
            height * h / CELL, -cut, top - pivot, cut + 4, height);
        g.restore();
    }
    if (idle) {
        const top = split + 138;
        g.drawImage(image, sx, sy + top * h / CELL, cut * w / CELL,
            (CELL - top) * h / CELL, 0, top, cut, CELL - top);
    }
    g.drawImage(image, sx + w * cut / CELL, sy, w * (CELL - cut) / CELL, h,
        cut, 0, CELL - cut, CELL);
}

export function drawRunner(
    g: Pen, body: HTMLImageElement, legs: HTMLImageElement,
    part: ReturnType<typeof compose>, phase: number, lag = 0, tilt = 0, cape=false,
) {
    const { dx, dy, waistX, waistY, pose, step, mage } = part;
    const w = (body.naturalWidth || body.width) / 4;
    const h = (body.naturalHeight || body.height) / 2;
    const cell = step + (mage ? 12 : 0);
    g.drawImage(legs, cell % 6 * 192, Math.floor(cell / 6) * 112, 192, 112,
        waistX - 192, waistY - 36, 384, 224);
    g.save();
    g.beginPath();
    g.moveTo(-60, -60);
    g.lineTo(-60, waistY + (mage ? 50 : 16));
    g.lineTo(80, waistY + (mage ? 40 : 16));
    g.quadraticCurveTo(136, waistY + 37, 177, waistY + 7);
    g.quadraticCurveTo(waistX, waistY + 29, waistX + 50, waistY + 6);
    if (pose === 5) {
        g.lineTo(waistX + 78, waistY + (mage ? 36 : 14));
        g.lineTo(510, waistY + 110);
    } else g.lineTo(510, waistY + 8);
    g.lineTo(510, -60);
    g.closePath();
    g.clip();
    g.translate(waistX, waistY); g.rotate(tilt); g.translate(dx-waistX, dy-waistY);
    if(cape)clipCape(g,mage,pose);
    const sway = 0.065 * Math.sin(phase * Math.PI / (2 * MOTION.stepMs) - 0.8) + lag;
    flowing(g, body, pose % 4 * w, Math.floor(pose / 4) * h, w, h, mage, sway, false);
    g.restore();
}

export function drawRest(g: Pen, atlas: HTMLImageElement, mage: boolean, time: number, drift = 0,cape=false) {
    const w = atlas.width / 3, h = atlas.height / 2;
    const breath = Math.sin(time * 0.003);
    if(cape){g.save();clipCape(g,mage,8);}
    flowing(g, atlas, 0, mage ? h : 0, w, h, mage, breath * 0.04 + drift, true);
    if(cape)g.restore();
    // 两次眨眼之间留出不同的间隔，按暂停时冻结的表现时钟播放。
    const t = time % 7100;
    const blink = Math.min(Math.abs(t - 2240), Math.abs(t - 6390));
    if (blink > 72) return;
    g.save();
    g.globalAlpha *= Math.min(1, (72 - blink) / 32);
    g.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
        const x = (mage ? (i ? 177 : 155) : (i ? 181 : 157)) * CELL / 256;
        const y = (mage ? (i ? 94 : 100) : (i ? 100 : 105)) * CELL / 256;
        g.save();
        g.translate(x, y);
        g.rotate(-0.23);
        g.scale(i ? 0.69 : 1, 1);
        g.fillStyle = '#ffc6a3';
        g.beginPath();
        g.arc(0, 0, 15, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#502d37';
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(-10, 0);
        g.quadraticCurveTo(0, 8, 10, -1);
        g.stroke();
        g.restore();
    }
    g.restore();
}

export { legFrame };
