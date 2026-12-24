import { drawRage } from '../rage.ts';
import { costume, fitted } from '../costume.ts';
import { appearance } from '../../shared/appearance.ts';
import { drawVanguard } from '../vanguard.ts';
import { hasCape } from '../cape.ts';
import { drawCaster,casterView } from '../casters.ts';
import type { Appearance } from '../../shared/appearance.ts';
import type { Battle } from '../../shared/battle.ts';
import type { Piece } from '../../shared/equipment.ts';

import { anchors, drawActor, IDLE } from './heroPose.ts';
import { JADE_IDLE } from '../jadeIdle.ts';
import { jadeStill } from '../jadeStill.ts';
import { drawClothFit } from './clothFit.ts';
import { cloth } from '../cloth.ts';
import { armorTrim } from '../armorTrim.ts';
const OFFSETS = [0, 4, 6, 8, 10, 14, 16, 18];
const ORDER = [4, 2, 3, 1, 5, 7, 6, 0];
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
function gem(g: Pen, set: number, quality: number, r: number) {
    g.save();
    g.scale(r, r);
    g.lineWidth = 0.26;
    g.strokeStyle = '#77402c';
    g.fillStyle = '#ffda7c';
    polygon(g, [0, -1.25, 1, 0, 0, 1.25, -1, 0]);
    g.strokeStyle = SETS[set][0];
    g.fillStyle = QUALITY[quality];
    polygon(g, [0, -0.78, 0.62, 0, 0, 0.78, -0.62, 0]);
    g.fillStyle = 'white';
    g.beginPath();
    g.arc(-0.1, -0.31, 0.18, 0, 7);
    g.fill();
    g.restore();
}
function overlay(
    g: Pen,
    slot: number,
    set: number,
    quality: number,
    plus: number,
    mage: boolean,
    pose: number[],
    remote: boolean,
    secondBoot = false,
) {
    const i = OFFSETS[slot],
        x = pose[i],
        y = pose[i + 1],
        tx = pose[i + 2],
        ty = pose[i + 3];
    const [dark, mid, light] = SETS[set];
    g.save();
    g.translate(secondBoot ? tx : x, secondBoot ? ty : y);
    if (slot && !mage) g.scale(0.83, 0.83);
    g.rotate(
        slot === 0
            ? Math.atan2(ty - y, tx - x)
            : slot === 4
              ? secondBoot
                  ? -0.24
                  : 0.52
              : slot === 7
                ? -0.55
                : -0.2,
    );
    if (remote && slot !== 0 && slot !== 2) {
        g.fillStyle = mid;
    } else if (slot !== 5 && slot !== 6) {
        const metal = g.createLinearGradient(0, -19, 0, 17);
        metal.addColorStop(0, light);
        metal.addColorStop(0.47, mid);
        metal.addColorStop(1, dark);
        g.fillStyle = metal;
    }
    g.lineJoin = 'round';
    g.strokeStyle = plus >= 10 ? '#ffd350' : '#ffe9a6';
    g.lineWidth = plus >= 10 ? 5 : 3;
    if (!remote && (quality >= 2 || plus)) {
        g.shadowColor = plus >= 10 ? '#ffcd40' : QUALITY[quality];
        g.shadowBlur = quality + Math.min(6, plus);
    }
    switch (slot) {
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
                seal(g, set, light, mid, plus);
                gem(g, set, quality, 17);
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
                g.scale(0.78, 0.78);
                seal(g, set, light, mid, plus);
                gem(g, set, quality, 13);
            }
            break;
        }
        case 2:
            g.beginPath();
            g.moveTo(-32, 5);
            g.bezierCurveTo(-30, -33, 12, -37, 29, -2);
            g.quadraticCurveTo(16, 24, -26, 14);
            g.closePath();
            g.fill();
            g.stroke();
            g.fillStyle = '#fffc';
            g.beginPath();
            g.moveTo(-23, -4);
            g.quadraticCurveTo(-13, -23, 6, -16);
            g.quadraticCurveTo(-11, -15, -23, -4);
            g.fill();
            gem(g, set, quality, 12);
            break;
        case 3:
            polygon(
                g,
                [
                    -47, -9, -8, 0, 22, -10, 25, 7, 9, 10, -7, 40, -20, 15, -46,
                    9,
                ],
            );
            gem(g, set, quality, 12);
            break;
        case 4:
            polygon(g, [-23, -12, -2, -5, 23, -15, 17, 9, 4, 18, -19, 8]);
            gem(g, set, quality, 8);
            break;
        case 5:
            gem(g, set, quality, 8);
            break;
        case 6:
            gem(g, set, quality, 9);
            break;
        case 7:
            polygon(g, [-7, -19, 12, -18, 10, 17, -8, 16]);
            gem(g, set, quality, 8);
            break;
    }
    g.restore();
}
// 晨风双翼、星砂星芒、青岚叶冠。以动作中的手持锚点为原点。
const WING = [-6, 0, -13, -19, -5, -34, 12, -25, 27, -29, 17, -14, 5, -9];
const LEAF = [-7, 0, -11, -17, 7, -39, 11, -23, 24, -19, 17, -9, 4, -4];
const STAR = [-9, 0, -20, -22, -5, -18, 0, -40, 7, -17, 22, -20, 12, -3];
function seal(g: Pen, set: number, light: string, mid: string, plus: number) {
    g.save();
    g.strokeStyle = plus >= 10 ? '#ffd350' : '#ffedb0';
    g.lineWidth = plus >= 10 ? 4.5 : 3;
    for (let side = 0; side < 2; side++) {
        g.fillStyle = mid;
        polygon(g, set === 0 ? WING : set === 1 ? STAR : LEAF);
        g.beginPath();
        g.moveTo(0, -8);
        g.lineTo(set === 2 ? 7 : 0, -27);
        g.lineTo(10, -16);
        g.closePath();
        g.fillStyle = light;
        g.fill();
        g.scale(1, -1);
    }
    g.restore();
}
function layer(
    g: Pen,
    slot: number,
    set: number,
    quality: number,
    plus: number,
    pose: number[],
    mage: boolean,
    remote: boolean,
    sheet?: HTMLImageElement,
    time?: number,
    step?: number,
) {
    if (
        slot >= 1 &&
        slot <= 4 &&
        sheet &&
        sheet.width === 576 &&
        sheet.height === 576
    ) {
        drawClothFit(
            g,
            sheet,
            slot,
            set,
            quality,
            pose,
            mage,
            QUALITY[quality],
            time,
            step,
        );
        return;
    }
    cloth(g, slot, set, quality, pose, mage);
    if (slot !== 1) overlay(g, slot, set, quality, plus, mage, pose, remote);
    if (slot === 4)
        overlay(g, slot, set, quality, plus, mage, pose, remote, true);
}
// 队友仅使用公开数据，避免同屏多层模糊，旧快照沿用品质零。
export function drawPeerWear(
    g: Pen,
    look: Appearance | undefined,
    pose: number[],
    mage: boolean,
    sheet?: HTMLImageElement,
    time?: number,
    step?: number,
    job?: string,
    cache=false,
) {
    if (!look || !Array.isArray(look.sets)) return;
    if (fitted(sheet)) return costume(g,sheet,job,mage,pose,look,time,step,-1,cache);
    for (const slot of ORDER) {
        const set = look.sets[slot];
        if (!Number.isInteger(set) || set < 0 || set >= SETS.length) continue;
        const quality = look.qualities?.[slot] ?? 0;
        const plus = slot === 0 && Number.isInteger(look.glow) ? look.glow : 0;
        layer(
            g,
            slot,
            set,
            Number.isInteger(quality) &&
                quality >= 0 &&
                quality < QUALITY.length
                ? quality
                : 0,
            plus,
            pose,
            mage,
            true,
            sheet,
            time,
            step,
        );
    }
}
export function drawDressed(
    g: Pen,
    b: Battle,
    images: Record<string, HTMLImageElement>,
    x: number,
    y: number,
    size: number,
    preview?: Piece,
    angle = .5,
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
    if(images.rage&&b.job==='血怒战士'&&drawRage(g,images.rage,b.job,wornLook(b,preview),-1,undefined,false,true)){
        g.restore();
        return;
    }
    if(b.job==='御剑使'&&images.jade_idle){
        const id=b.inventory.worn[0];
        jadeStill(g,images.jade_idle,preview?.slot===0?preview.id!==id:!!id);
        drawWearPose(g,b,IDLE,preview,JADE_IDLE,images.cloth_fit);
        g.restore();
        return;
    }
    const worn = b.inventory.worn[2];
    const coat =
        preview?.slot === 2
            ? preview.id === worn
                ? undefined
                : preview
            : worn
              ? b.inventory.items.find((p) => p.id === worn && p.slot === 2)
              : undefined;
    const view=casterView(angle);
    if(mage && Math.sin(angle)<0 && (view===5||view===7)){g.translate(444,0);g.scale(-1,1);}
    const weapon = b.inventory.worn[0];
    const armed = preview?.slot === 0 ? preview.id !== weapon : !!weapon;
    const pose = drawCaster(g,images.mage,b.job,armed,-1,undefined,false,0,1,0,view) ?? drawVanguard(g, images.vanguard, b.job, armed, -1, undefined, false, false, true);
    if (!pose) drawActor(g, images, mage, IDLE, hasCape(images.cloth_fit, coat?.set));
    drawWearPose(g, b, IDLE, preview, pose, images.cloth_fit, undefined, undefined, mage ? view : -1);
    g.restore();
}
let previous: Battle['inventory'] | undefined, revision = -1, cached: Appearance;
export function wornLook(b:Battle,preview?:Piece){
    const state=b.inventory;
    if (previous!==state || revision!==state.revision) {
        cached=appearance(state,true);
        previous=state;
        revision=state.revision;
    }
    let look=cached;
    if (preview) {
        const worn=state.worn.slice();
        worn[preview.slot]=worn[preview.slot]===preview.id?0:preview.id;
        look=appearance({...state,worn},true);
    }
    return look;
}
export function drawWearPose(
    g: Pen,
    b: Battle,
    frame: number,
    preview?: Piece,
    movingPose?: number[],
    sheet?: HTMLImageElement,
    time?: number,
    step?: number,
    view = -1,
    cache=false,
) {
    const mage = b.isMage;
    const pose = movingPose ?? anchors(mage, frame);
    if (fitted(sheet)) {
        const look=wornLook(b,preview);
        return costume(g,sheet,b.job,mage,pose,look,time,step,view,cache);
    }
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
        layer(
            g,
            slot,
            item.set,
            item.quality,
            item.plus,
            pose,
            mage,
            false,
            sheet,
            time,
            step,
        );
        armorTrim(g, slot, item.armor, pose, mage);
    }
}
