import type { Battle, Effect } from '../../shared/battle.ts';
import { RULES } from '../../configs/battle.ts';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function rim(g: Pen, r: number, width: number, color: string) {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
}

// 以火头为局部原点，长尾沿圆周内侧收尖。
function flame(g: Pen, scale: number, hue: string) {
    g.scale(scale, scale);
    g.beginPath();
    g.moveTo(0, 10);
    g.bezierCurveTo(-14, 10, -12, -4, -23, -8);
    g.quadraticCurveTo(-17, -10, -10, -7);
    g.quadraticCurveTo(-10, -21, -18, -37);
    g.quadraticCurveTo(-3, -29, 1, -13);
    g.quadraticCurveTo(6, -15, 6, -21);
    g.bezierCurveTo(15, -10, 12, 10, 0, 10);
    g.fillStyle = hue;
    g.fill();
    g.beginPath();
    g.moveTo(-4, -17);
    g.bezierCurveTo(-4, -9, 11, -2, 4, 5);
    g.bezierCurveTo(-3, 12, -11, 2, -4, -17);
    g.fillStyle = '#ffdf54';
    g.fill();
    g.beginPath();
    g.arc(0, 2, 3.5, 0, TAU);
    g.fillStyle = '#fffce8';
    g.fill();
}

function fire(
    g: Pen,
    f: Effect,
    t: number,
    rank: number,
    combo: boolean,
    quiet: boolean,
) {
    const r = f.amount * (1 - 0.78 * (1 - t) ** 4);
    const strong = rank >= RULES.evolution;
    const hue = combo ? '#ed3568' : strong ? '#fa4930' : '#ff8225';
    const fade = Math.min(1, (1 - t) * 1.9);
    const width = quiet ? 5 : combo ? 13 : strong ? 10 : 7;
    if (!quiet) {
        g.globalAlpha = fade * 0.24;
        rim(g, r, width * 2.2, hue);
    }
    g.globalAlpha = fade * (quiet ? 0.62 : 0.92);
    rim(g, r, width, hue);
    rim(g, r - width * 0.12, width * 0.44, '#ffea99');
    const turn = t * (combo ? 1.9 : 1) + 0.28;
    if (combo) {
        // 旋涡内环与外沿错开，火焰扫过屏幕边缘时仍能看出组合形态。
        g.beginPath();
        for (let i = 0; i < 4; i++) {
            const a = turn + (i * TAU) / 4;
            g.moveTo(Math.cos(a) * r * 0.81, Math.sin(a) * r * 0.81);
            g.arc(0, 0, r * 0.81, a, a + 1.09);
        }
        g.strokeStyle = '#ff8554';
        g.lineWidth = quiet ? 2 : 5;
        g.stroke();
    }
    if (!quiet) {
        const n = combo ? 12 : 4 + Math.min(5, rank);
        for (let i = 0; i < n; i++) {
            const a = (i * TAU) / n + turn;
            g.save();
            g.rotate(a);
            g.translate(r, 0);
            flame(
                g,
                (combo ? 1.09 : strong ? 0.9 : 0.65) *
                    (1 + 0.13 * Math.sin(3 * i + 12 * t)),
                hue,
            );
            g.restore();
        }
    }
    if (f.heal && f.heal > 0) {
        g.globalAlpha = Math.min(1, (1 - t) * 3);
        g.font = 'bold 16px sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 3;
        g.strokeStyle = '#136654';
        g.fillStyle = '#aaffb7';
        const y = -58 - 24 * t;
        g.strokeText('+' + f.heal, 0, y);
        g.fillText('+' + f.heal, 0, y);
    }
}

function frost(
    g: Pen,
    f: Effect,
    t: number,
    rank: number,
    combo: boolean,
    quiet: boolean,
) {
    const burst = f.angle === 1;
    const stage = f.stage ?? (burst ? 3 : 1);
    const r = f.amount * (1 - 0.56 * (1 - t) ** 4);
    const fade = Math.min(1, (1 - t) * 1.8);
    const violet = combo || burst;
    const hue = violet ? '#7469ff' : '#219fea';
    g.globalAlpha = fade * (quiet ? 0.48 : 0.79);
    rim(g, r, burst && !quiet ? 10 : 5, hue);
    rim(g, r, 2, '#dcffff');
    const rays = burst ? 12 : 6;
    const reach = r * (burst ? 0.97 : 0.6 + 0.1 * stage);
    const base = reach * (burst ? 0.48 : 0.65);
    g.save();
    g.rotate(((stage - 1) * TAU) / 18 + (burst ? t * 0.42 : 0));
    if (!quiet) {
        g.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (TAU * i) / 6;
            g.lineTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74);
        }
        g.closePath();
        g.strokeStyle = '#edffff';
        g.lineWidth = 2;
        g.stroke();
        g.globalAlpha = fade * 0.13;
        g.fillStyle = hue;
        g.fill();
    }
    // 同一切面合批描画，末段冰爆在六根长晶之间增加六枚短晶。
    const width = (burst ? 13 : 5 + Math.min(rank, 5)) * (quiet ? 0.65 : 1);
    g.globalAlpha = fade * (quiet ? 0.54 : 0.94);
    for (let side = -1; side <= 1; side += 2) {
        g.beginPath();
        for (let i = 0; i < rays; i++) {
            const a = (TAU * i) / rays;
            const x = Math.cos(a),
                y = Math.sin(a);
            const tip = burst && i % 2 ? reach * 0.78 : reach;
            const m = base + (tip - base) * 0.35;
            g.moveTo(base * x, base * y);
            g.lineTo(m * x - side * width * y, m * y + side * width * x);
            g.lineTo(tip * x, tip * y);
            g.closePath();
        }
        g.fillStyle = side === 1 ? hue : '#c1ffff';
        g.fill();
        if (!quiet) {
            g.strokeStyle = '#fff';
            g.lineWidth = 1.1;
            g.stroke();
        }
    }
    g.restore();
}

export function drawElementRing(
    g: Pen,
    b: Battle,
    f: Effect,
    quiet: boolean,
): void {
    const ice = f.kind === 'ice';
    if (!ice && (f.kind !== 'ring' || f.angle === 1)) return;
    if (!(f.amount > 0) || f.time < 0 || f.time >= 480) return;
    const rank = f.rank ?? (ice ? b.frost : b.ranks[0]);
    const combo = f.combo ?? b.evolved(ice ? 8 : 0);
    if (ice) frost(g, f, f.time / 480, rank, combo, quiet);
    else fire(g, f, f.time / 480, rank, combo, quiet);
}
