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
    } else if (k === 'star' && f.path?.[0]) {
        const p = f.path[0];
        const r = f.amount * Math.sqrt(t);
        for (let i = 0; i < 3; i++) {
            const a = (i * TAU) / 3 + t * 3;
            facet(
                g,
                p.x - f.x + r * Math.cos(a),
                p.y - f.y + r * Math.sin(a),
                a + 1.57,
                18 * (1 - t),
                true,
                '#8d66ff',
            );
        }
    } else if (k === 'ice' || (k === 'ring' && f.angle !== 1)) {
        const ice = k === 'ice';
        const r = f.amount * (1 - (ice ? 0.56 : 0.78) * (1 - t) ** 4);
        const color = ice ? '#418de7' : '#ff712e';
        const rise = Math.sin(Math.PI * Math.sqrt(t));
        for (let i = 0; i < 6; i++) {
            const a = (i * TAU) / 6 + (ice ? 0 : t * 2);
            const depth = Math.sin(a);
            const x = r * Math.cos(a),
                y = r * depth;
            const h = (mage ? 19 : 31) * rise * (1 + depth * 0.22);
            g.save();
            g.fillStyle = 'rgba(39,41,85,.25)';
            g.beginPath();
            g.save();
            g.translate(x, y);
            g.scale(1, 0.32);
            g.arc(0, 0, h * 0.34, 0, TAU);
            g.restore();
            g.fill();
            facet(
                g,
                x,
                y - (mage ? rise * 14 : 0),
                ice ? 0.28 * Math.cos(a) : a + 1.57,
                h,
                mage,
                color,
            );
            g.restore();
        }
    } else if (k === 'bolt' && f.path && t < 0.72) {
        for (let i = 1; i < f.path.length; i++) {
            const p = f.path[i];
            const y = p.y - f.y;
            facet(
                g,
                p.x - f.x,
                y - (mage ? 13 + 12 * t : 30),
                mage ? 0 : Math.PI,
                (mage ? 18 : 30) * (1 - t * 0.7),
                mage,
                mage ? '#b464ff' : '#168edc',
            );
        }
    } else if (k === 'moon') {
        const d = f.amount * Math.min(1, 0.18 + t * 1.26) - 32;
        facet(
            g,
            d * Math.cos(f.angle),
            d * Math.sin(f.angle),
            f.angle + Math.PI / 2 + (mage ? t * TAU : 0),
            mage ? 23 : 36,
            mage,
            mage ? '#c075ff' : '#18becb',
        );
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
