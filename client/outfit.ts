import { drawRage } from './rage.ts';
import { rageAtlas } from './rageAtlas.ts';
import { costume, fitted } from './costume.ts';
import type { Appearance } from '../shared/appearance.ts';
import { appearance } from '../shared/appearance.ts';
import { dressingView } from './wardrobeScene.ts';
import { JADE_IDLE } from './jadeIdle.ts';
import { jadeStill } from './jadeStill.ts';
import { drawCaster } from './casters.ts';
import { cloth } from './cloth.ts';
import { armorTrim } from './armorTrim.ts';
import type { GearState, Piece } from '../shared/equipment.ts';
import { GEAR } from '../configs/equipment.ts';
type Pen = CanvasRenderingContext2D;
import { SWORD as sword, WIZARD as wizard } from './wearPoses.ts';
import { stride } from './stride.ts';
const palette = [
    ['#174da0', '#30cce6', '#dbffff', '#ffe79a'],
    ['#47247d', '#ad6df6', '#fff4ff', '#ffcf68'],
    ['#066154', '#42cc95', '#d4ffbd', '#ffb84a'],
];
function ornament(g: Pen, set: number, x: number, y: number, r: number) {
    const [dark, mid, light, gold] = palette[set];
    g.save();
    g.translate(x, y);
    g.scale(r / 20, r / 20);
    g.lineJoin = 'round';
    g.lineWidth = 3;
    g.strokeStyle = '#935328';
    g.fillStyle = gold;
    g.beginPath();
    const n = set === 1 ? 5 : 4;
    for (let i = 0; i < 2 * n; i++) {
        const a = (i * Math.PI) / n - Math.PI / 2;
        const d = i % 2 ? (set === 1 ? 13 : 16) : 23;
        g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    g.closePath();
    g.stroke();
    g.fill();
    const gem = g.createRadialGradient(4, -6, 0, 0, 1, 14);
    gem.addColorStop(0, light);
    gem.addColorStop(0.52, mid);
    gem.addColorStop(1, dark);
    g.fillStyle = gem;
    g.beginPath();
    g.ellipse(0, 0, set === 2 ? 9 : 12, 14, 0.3, 0, 7);
    g.fill();
    g.fillStyle = 'white';
    g.beginPath();
    g.arc(4, -6, 3, 0, 7);
    g.fill();
    g.restore();
}
function metal(g: Pen, set: number, span: number) {
    const [dark, mid, light] = palette[set];
    const wash = g.createLinearGradient(0, -span, 0, span);
    wash.addColorStop(0, light);
    wash.addColorStop(0.35, mid);
    wash.addColorStop(1, dark);
    g.fillStyle = wash;
    g.strokeStyle = palette[set][3];
    g.lineWidth = 3;
    g.lineJoin = 'round';
}
function inlay(
    g: Pen,
    set: number,
    x: number,
    y: number,
    size: number,
    tilt: number,
    path: string,
) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.scale(size, size);
    metal(g, set, 22);
    const shape = new Path2D(path);
    g.fill(shape);
    g.stroke(shape);
    g.restore();
}
let sheet: HTMLImageElement | undefined;
function atlas() {
    if(!sheet && typeof Image!=='undefined') {
        sheet=new Image();
        sheet.src='client/assets/cloth_fit.webp';
    }
    return sheet;
}
export function paint(g: Pen, mage: boolean, frame: number, look: Appearance, upper: number, moving?: number[], job?: string, time?: number, step?: number, view=-1) {
    const pose = moving ?? (upper ? stride(mage, frame, upper).pose : mage ? wizard[Math.max(0, frame)] : sword[frame + 1]);
    const fit=atlas();
    if (fitted(fit)) return costume(g,fit,job,mage,pose,look,time,step,view);
    const [
        baseX,
        baseY,
        tipX,
        tipY,
        headX,
        headY,
        shoulderX,
        shoulderY,
        waistX,
        waistY,
        bootX,
        bootY,
        otherX,
        otherY,
        neckX,
        neckY,
        handX,
        handY,
        wristX,
        wristY,
    ] = pose;
    for(let slot=4;slot>=0;slot--) cloth(g,slot,look.sets[slot],look.qualities?.[slot]??0,pose,mage);
    const [weapon, , coat, belt, boots, necklace, ring, bracelet] =
        look.sets;
    const scale = !mage && frame < 0 ? 0.83 : 1;
    if (boots >= 0) {
        for (const [x, y, tilt] of [
            [bootX, bootY, 0.52],
            [otherX, otherY, -0.24],
        ]) {
            inlay(
                g,
                boots,
                x,
                y,
                scale * 0.88,
                tilt,
                'M-23 -12 Q-2 -4 23 -15 L17 9 Q4 24 -19 8Z',
            );
            ornament(g, boots, x, y, 7);
        }
    }
    if (belt >= 0) {
        inlay(
            g,
            belt,
            waistX,
            waistY,
            scale,
            -0.09,
            'M-47 -9 Q-8 0 22 -10 L25 7 L9 10 L-7 40 L-20 15 L-46 9Z',
        );
        ornament(g, belt, waistX, waistY + 1, 11);
    }
    if (coat >= 0) {
        inlay(
            g,
            coat,
            shoulderX,
            shoulderY,
            scale,
            -0.36,
            'M-35 9 Q-34 -23 -1 -26 Q24 -24 31 0 L17 25 L-20 18Z',
        );
        inlay(
            g,
            coat,
            shoulderX - 6,
            shoulderY - 4,
            scale,
            -0.36,
            'M-38 0 Q-20 -30 6 -18 L27 -4 Q2 13 -38 0Z',
        );
        ornament(g, coat, shoulderX + 3, shoulderY + 1, 7);
    }
    if (look.armor) for (const slot of [4, 2, 3, 1])
        armorTrim(g, slot, look.armor[slot], pose, mage);
    if (necklace >= 0) ornament(g, necklace, neckX, neckY, 8 * scale);
    if (bracelet >= 0) {
        inlay(
            g,
            bracelet,
            wristX,
            wristY,
            scale,
            Math.atan2(wristY - handY, wristX - handX),
            'M-7 -19 Q6 -25 12 -18 L10 17 Q0 21 -8 16Z',
        );
        ornament(g, bracelet, wristX, wristY, 7 * scale);
    }
    if (ring >= 0) ornament(g, ring, handX, handY, 7 * scale);
    if (weapon < 0) return;
    const [dark, mid, light, gold] = palette[weapon];
    g.save();
    g.translate(baseX, baseY);
    g.rotate(Math.atan2(tipY - baseY, tipX - baseX));
    const length = Math.hypot(tipX - baseX, tipY - baseY);
    if (look.glow > 0) {
        g.shadowBlur = 4 + look.glow;
        g.shadowColor = look.glow >= 10 ? '#ffcd40' : mid;
    }
    if (mage) {
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.strokeStyle = gold;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(length, 0);
        g.stroke();
        g.strokeStyle = light;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(length, 0, 29, -2, 2);
        g.stroke();
        ornament(g, weapon, length, 0, 26);
    } else {
        metal(g, weapon, 13);
        g.beginPath();
        g.moveTo(0, -10);
        g.lineTo(length * 0.73, -12);
        g.lineTo(length, 0);
        g.lineTo(length * 0.74, 12);
        g.lineTo(0, 10);
        g.closePath();
        g.fill();
        g.strokeStyle = light;
        g.stroke();
        g.fillStyle = dark;
        g.beginPath();
        g.moveTo(6, 1);
        g.lineTo(length, 0);
        g.lineTo(length * 0.7, 9);
        g.lineTo(5, 8);
        g.fill();
        g.fillStyle = 'white';
        g.beginPath();
        g.moveTo(8, -3);
        g.lineTo(length - 3, 0);
        g.lineTo(8, 1);
        g.fill();
        inlay(g, weapon, 0, 0, 1, 0, 'M-5 -21 L17 -26 L6 0 L17 26 L-5 21Z');
        ornament(g, weapon, 0, 0, 12);
    }
    g.restore();
}
// 8 个动作加站姿，每个窗口最多四个角色。按可见外观共享，换装时淘汰旧资源。
const layers = new Map<string, HTMLCanvasElement>();
export function drawWear(
    g: Pen,
    mage: boolean,
    frame: number,
    look: Appearance | undefined,
    x: number,
    y: number,
    w: number,
    upper = 0,
    moving?: { step: number; anchors: number[] },
    job?: string,
) {
    if (!look || look.sets.every((v) => v < 0)) return;
    if (fitted(atlas())) {
        g.save(); g.translate(x,y); g.scale(w/444,w/444);
        paint(g,mage,frame,look,upper,moving?.anchors,job,0,moving?.step);
        g.restore(); return;
    }
    const key = (job || '') +
        Number(mage) +
        ':' +
        frame +
        ':' +
        upper +
        ':' +
        (moving?.step ?? -1) +
        ':' +
        look.sets.join(',') +
        ':' +
        (look.qualities?.join(',') ?? '') +
        ':' + (look.armor?.join(',') ?? '') +
        ':' +
        look.glow;
    let layer = layers.get(key);
    if (layer) layers.delete(key);
    else {
        layer = document.createElement('canvas');
        layer.width = layer.height = 288;
        const pen = layer.getContext('2d')!;
        pen.scale(288 / 444, 288 / 444);
        paint(pen, mage, frame, look, upper, moving?.anchors,job);
        if (layers.size >= 36) layers.delete(layers.keys().next().value!);
    }
    layers.set(key, layer);
    g.drawImage(layer, x, y, w, w);
}
import { drawVanguard, swordJob } from './vanguard.ts';
export function wardrobe(
    canvas: HTMLCanvasElement,
    state: GearState,
    mage: boolean,
    selected?: Piece,
    online = false,
    jade = false,
    job = mage?'法师':'剑士',
) {
    const look = appearance(state, true);
    const image = new Image();
    const label =
        canvas.parentElement!.querySelector<HTMLElement>('.wear-label')!;
    const g = canvas.getContext('2d')!;
    let preview = false;
    let shown = look;
    const draw = dressingView(canvas, mage, () => paintFlat(shown), online, jade, job);
    function show() {
        const outfit = {
            sets: [...look.sets],
            armor: look.armor?.slice() ?? [],
            qualities: look.qualities?.slice() ?? Array<number>(look.sets.length).fill(0),
            glow: look.glow,
        };
        if (preview && selected) {
            const removing = state.worn[selected.slot] === selected.id;
            outfit.sets[selected.slot] = removing ? -1 : selected.set;
            outfit.armor[selected.slot] = removing ? undefined : selected.armor;
            outfit.qualities[selected.slot] = removing ? 0 : selected.quality;
            if (!selected.slot) outfit.glow = removing ? 0 : selected.plus;
        }
        canvas.dataset.outfit = outfit.sets.join(',');
        canvas.closest('button')!.setAttribute('aria-pressed', String(preview));
        label.textContent = !selected
            ? '当前穿戴'
            : preview
              ? '还原外观'
              : state.worn[selected.slot] === selected.id
                ? '预览卸下'
                : '试穿' + GEAR.sets[selected.set];
        shown = outfit;
        draw(outfit);
    }
    function paintFlat(outfit: Appearance) {
        g.clearRect(0, 0, 444, 444);
        if(job==='血怒战士'&&rageAtlas().naturalWidth&&drawRage(g,rageAtlas(),job,outfit,-1,undefined,false,true))return;
        if (!image.naturalWidth) return;
        if(jade){
            jadeStill(g,image,outfit.sets[0]>=0);
            drawWear(g,false,-1,outfit,0,0,444,0,{step:-7,anchors:JADE_IDLE}, job);
            return;
        }
        const caster = drawCaster(g,image,job,outfit.sets[0]>=0,-1,undefined,false,0,1,0,4);
        if(caster)return paint(g,true,0,outfit,0,caster,job,0,undefined,4);
        const pose = drawVanguard(g, image, job, outfit.sets[0] >= 0, -1, undefined, false, false, true);
        if (pose) {
            paint(g, false, -1, outfit, 0, pose,job);
            return;
        }
        if (mage)
            g.drawImage(
                image,
                0,
                0,
                image.width / 4,
                image.height / 2,
                0,
                0,
                444,
                444,
            );
        else g.drawImage(image, 0, 0, 444, 444);
        drawWear(g, mage, mage ? 0 : -1, outfit, 0, 0, 444, 0, undefined, job);
    }
    const toggle = () => {
        if (selected) {
            preview = !preview;
            show();
        }
    };
    const button = canvas.closest('button')!;
    button.disabled = !selected && !jade;
    button.onclick = (e) => {
        e.stopPropagation();
        toggle();
    };
    const fit=atlas();
    if(fit && !fit.complete) fit.addEventListener('load',()=>{
        if(canvas.isConnected && canvas.dataset.view==='flat') paintFlat(shown);
    },{once:true});
    image.onload = () => {
        if (canvas.dataset.view === 'flat') paintFlat(shown);
    };
    if(mage)image.onerror=()=>{image.onerror=null;image.src='client/assets/mage.webp'};
    if(job==='血怒战士'&&!rageAtlas().naturalWidth)rageAtlas().addEventListener('load',()=>{
        if(canvas.isConnected&&canvas.dataset.view==='flat')paintFlat(shown);
    },{once:true});
    if (swordJob(job)) image.onerror = () => {
        image.onerror = null;
        image.src = 'client/assets/hero.webp';
    };
    image.src = jade ? 'client/assets/jade_idle.webp' : 'client/assets/' + (mage ? 'casters' : swordJob(job) ? 'vanguard' : 'hero') + '.webp';
    show();
}
