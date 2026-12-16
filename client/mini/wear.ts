import type { Battle } from '../../shared/battle.ts';
import type { Piece } from '../../shared/equipment.ts';

import { anchors, drawActor, IDLE } from './heroPose.ts';
const OFFSETS = [0, 4, 6, 8, 10, 14, 16, 18];
const ORDER = [4, 3, 2, 1, 5, 7, 6, 0];
const SETS = [
    ['#174da0', '#30cce6', '#dbffff'],
    ['#47247d', '#ad6df6', '#fff4ff'],
    ['#066154', '#42cc95', '#d4ffbd'],
];
const QUALITY = [
    '#e0e4ed',
    '#95ff70',
    '#58dfff',
    '#da86ff',
    '#ff984a',
    '#ffe456',
];
type Pen = CanvasRenderingContext2D;
function polygon(g: Pen, points: number[]) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
        g.lineTo(points[i], points[i + 1]);
    g.closePath();
    g.fill();
    g.stroke();
}
function gem(g: Pen, p: Piece, r: number) {
    g.save();
    g.scale(r, r);
    g.lineWidth = 0.26;
    g.strokeStyle = '#77402c';
    g.fillStyle = '#ffda7c';
    polygon(g, [0, -1.25, 1, 0, 0, 1.25, -1, 0]);
    g.strokeStyle = SETS[p.set][0];
    g.fillStyle = QUALITY[p.quality];
    polygon(g, [0, -0.78, 0.62, 0, 0, 0.78, -0.62, 0]);
    g.fillStyle = 'white';
    g.beginPath();
    g.arc(-0.1, -0.31, 0.18, 0, 7);
    g.fill();
    g.restore();
}
function overlay(
    g: Pen,
    p: Piece,
    mage: boolean,
    pose: number[],
    secondBoot = false,
) {
    const i = OFFSETS[p.slot],
        x = pose[i],
        y = pose[i + 1],
        tx = pose[i + 2],
        ty = pose[i + 3];
    const [dark, mid, light] = SETS[p.set];
    g.save();
    g.translate(secondBoot ? tx : x, secondBoot ? ty : y);
    if (p.slot && !mage) g.scale(0.83, 0.83);
    g.rotate(
        p.slot === 0
            ? Math.atan2(ty - y, tx - x)
            : p.slot === 4
              ? secondBoot
                  ? -0.24
                  : 0.52
              : p.slot === 7
                ? -0.55
                : -0.2,
    );
    const metal = g.createLinearGradient(0, -19, 0, 17);
    metal.addColorStop(0, light);
    metal.addColorStop(0.47, mid);
    metal.addColorStop(1, dark);
    g.fillStyle = metal;
    g.lineJoin = 'round';
    g.strokeStyle = '#ffe9a6';
    g.lineWidth = 3;
    if (p.quality >= 2 || p.plus) {
        g.shadowColor = p.plus >= 10 ? '#ffcd40' : QUALITY[p.quality];
        g.shadowBlur = p.quality + Math.min(6, p.plus);
    }
    switch (p.slot) {
        case 0: {
            const length = Math.hypot(tx - x, ty - y);
            if (mage) {
                polygon(g, [0, -6, length, -6, length, 6, 0, 6]);
                g.translate(length, 0);
                g.beginPath();
                g.arc(0, 0, 31, -2.1, 2.1);
                g.lineWidth = 5;
                g.strokeStyle = light;
                g.stroke();
                gem(g, p, 25);
            } else {
                polygon(g, [
                    0,
                    -9,
                    length * 0.74,
                    -13,
                    length,
                    0,
                    length * 0.74,
                    13,
                    0,
                    9,
                ]);
                g.strokeStyle = light;
                g.beginPath();
                g.moveTo(5, 0);
                g.lineTo(length - 3, 0);
                g.stroke();
                g.strokeStyle = '#ffda7c';
                polygon(g, [-5, -21, 17, -26, 6, 0, 17, 26, -5, 21]);
                gem(g, p, 13);
            }
            break;
        }
        case 1:
            polygon(
                g,
                [
                    -42, -23, -16, -10, 0, -36, 17, -10, 41, -23, 30, 13, 0, 20,
                    -31, 16,
                ],
            );
            gem(g, p, 16);
            break;
        case 2:
            polygon(g, [-35, 9, -28, -17, 0, -26, 31, 0, 17, 25, -20, 18]);
            gem(g, p, 12);
            break;
        case 3:
            polygon(
                g,
                [
                    -47, -9, -8, 0, 22, -10, 25, 7, 9, 10, -7, 40, -20, 15, -46,
                    9,
                ],
            );
            gem(g, p, 12);
            break;
        case 4:
            polygon(g, [-23, -12, -2, -5, 23, -15, 17, 9, 4, 18, -19, 8]);
            gem(g, p, 8);
            break;
        case 5:
            gem(g, p, 14);
            break;
        case 6:
            gem(g, p, 9);
            break;
        case 7:
            polygon(g, [-7, -19, 12, -18, 10, 17, -8, 16]);
            gem(g, p, 8);
            break;
    }
    g.restore();
}
export function drawDressed(
    g: Pen,
    b: Battle,
    images: Record<string, HTMLImageElement>,
    x: number,
    y: number,
    size: number,
    preview?: Piece,
) {
    const mage = b.isMage;
    g.save();
    g.translate(x - size / 2, y - size / 2);
    g.scale(size / 444, size / 444);
    g.save();
    g.translate(234, 401);
    g.scale(1, 0.2);
    g.fillStyle = 'rgba(31,83,91,.18)';
    g.beginPath();
    g.arc(0, 0, 143, 0, 7);
    g.fill();
    g.restore();
    drawActor(g, images, mage, IDLE);
    drawWearPose(g, b, IDLE, preview);
    g.restore();
}
export function drawWearPose(
    g: Pen,
    b: Battle,
    frame: number,
    preview?: Piece,
) {
    const mage = b.isMage;
    const pose = anchors(mage, frame);
    for (const slot of ORDER) {
        const actual = b.inventory.worn[slot];
        const id =
            preview?.slot === slot
                ? actual === preview.id
                    ? 0
                    : preview.id
                : actual;
        if (!id) continue;
        const item = b.inventory.items.find(
            (p) => p.id === id && p.slot === slot,
        );
        if (!item) continue;
        overlay(g, item, mage, pose);
        if (slot === 4) overlay(g, item, mage, pose, true);
    }
}
