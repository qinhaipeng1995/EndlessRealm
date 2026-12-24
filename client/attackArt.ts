import type { Battle, Effect } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
import { swordSweep } from '../shared/skillValues.ts';
import { careerImpact } from './careerArt.ts';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

// 只移动绘制锚点。提前收住踏步，收招期平滑回到碰撞中心。
export function attackPose(b: Battle, arc?: Effect) {
    if (b.hp <= 0) return { x: 0, y: 0, lift: 0 };
    const t = Math.min(1, (arc?.time ?? 260) / 260);
    const charge = b.pending ? 1 - b.pending.left / RULES.windup : 0;
    const angle = b.pending?.angle ?? arc?.angle ?? 0;
    const kick = t < 0.23 ? 1 - (1 - t / 0.23) ** 3 : (1 - t) ** 2 / 0.77 ** 2;
    const distance = b.isMage ? -4 * kick : 13 * kick - 5 * charge;
    return {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        lift: b.isMage ? 8 * (charge + (1 - t) ** 2) : 3 * kick - 3 * charge,
    };
}

// 两面受光的短剑或星晶。局部原点为底座，纵轴向上。
function facet(
    g: Pen,
    x: number,
    y: number,
    a: number,
    h: number,
    mage: boolean,
    color: string,
) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const w = h * (mage ? 0.34 : 0.16);
    const hip = mage ? 0.48 : 0.24;
    for (let side = -1; side <= 1; side += 2) {
        g.beginPath();
        g.moveTo(0, -h);
        g.lineTo(w * side, -h * hip);
        g.lineTo(0, 0);
        g.closePath();
        g.fillStyle = side < 0 ? '#ffffed' : color;
        g.fill();
    }
    if (!mage) {
        g.fillStyle = '#ffd17a';
        g.fillRect(-w * 1.65, -h * 0.16, w * 3.3, 2.5);
        g.fillRect(-1.3, -h * 0.1, 2.6, h * 0.22);
    }
    g.restore();
}

export function drawProfession(g: Pen, b: Battle, f: Effect) {
    const t = f.time / 480;
    if (t < 0 || t >= 1) return;
    const mage = b.isMage;
    const k = f.kind;
    careerImpact(g, b, f, t);
    if (k === 'arc' && t < 0.52) {
        const u = t / 0.52;
        const span = swordSweep(f.rank ?? b.ranks[2]);
        // 刃尖沿扇区扫过，背面压暗，前缘随高度变化。
        const a =
            f.angle + span * (f.stage === 2 ? -1 : 1) * (1 - 2 * (1 - u) ** 3);
        const r = f.amount * (1 - 0.2 * (1 - u) ** 3);
        g.save();
        g.globalAlpha *= 1 - u * u;
        g.translate(Math.cos(a) * r, Math.sin(a) * r);
        g.rotate(a);
        g.beginPath();
        g.moveTo(3, 9);
        g.quadraticCurveTo(6, -16, -13, -43);
        g.lineTo(-11, -6);
        g.fillStyle = '#1584be';
        g.fill();
        facet(
            g,
            -4,
            10,
            0.08,
            f.stage === 3 ? 48 : 34,
            true,
            f.stage === 3 ? '#ffc344' : '#80ffef',
        );
        g.restore();
    }
}

export function slowMark(g: Pen, x: number, y: number) {
    g.save();
    g.translate(x, y + 14);
    g.scale(1, 0.36);
    g.strokeStyle = '#85eaff';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, 20, 0, Math.PI);
    g.stroke();
    g.restore();
}
