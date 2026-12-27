import { RULES } from '../../configs/battle.ts';
import type { Battle, Effect } from '../../shared/battle.ts';

type Pen = CanvasRenderingContext2D;
const TAU = 2 * Math.PI;

function glint(g: Pen, x: number, y: number, r: number, tint: string) {
    g.fillStyle = tint;
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r * 0.72, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r * 0.72, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.fill();
}

function stroke(g: Pen, width: number, tint: string, alpha: number) {
    g.globalAlpha = alpha;
    g.lineWidth = width;
    g.strokeStyle = tint;
    g.stroke();
}

function lightning(g: Pen, b: Battle, f: Effect, quiet: boolean, t: number) {
    const points = f.path;
    if (!points || points.length < 2) return;
    const combo = f.combo ?? b.evolved(1);
    const extra = f.stage === 2;
    const strong = (f.rank ?? b.ranks[1]) >= RULES.evolution;
    const rim = extra
        ? '#bc48e9'
        : combo
          ? '#802dee'
          : strong
            ? '#4956fb'
            : '#197edb';
    const edge = extra ? '#ffdc7a' : combo ? '#f7a6ff' : '#83f5ff';
    const width = extra ? 8 : combo ? 6 : strong ? 5 : 4;
    const fade = Math.min(1, (1 - t) * 1.55) * (quiet ? 0.69 : 1);
    const frame = Math.floor(f.time / 74);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(points[0].x - f.x, points[0].y - f.y);
    // 只沿实际命中的相邻节点抖动。短链缩小折角，不增加虚假命中路径。
    for (let j = 1; j < points.length; j++) {
        const a = points[j - 1],
            end = points[j];
        const dx = end.x - a.x,
            dy = end.y - a.y;
        const len = Math.hypot(dx, dy);
        const segments = quiet ? 3 : Math.min(12, 2 + Math.floor(len / 15));
        const bend = Math.min(0.085, (quiet ? 4 : 10) / Math.max(1, len));
        for (let i = 1; i < segments; i++) {
            const u = i / segments;
            const jitter =
                bend *
                (i % 2 ? 1 : -1) *
                (0.5 + ((frame * 13 + j * 11 + i * 7) % 17) / 26);
            g.lineTo(
                a.x - f.x + dx * u - dy * jitter,
                a.y - f.y + dy * u + dx * jitter,
            );
        }
        g.lineTo(end.x - f.x, end.y - f.y);
    }
    if (!quiet) stroke(g, width * 2.2, rim, fade * 0.23);
    stroke(g, width, rim, fade);
    if (!quiet) stroke(g, width * 0.66, edge, fade);
    stroke(g, width * 0.34, '#ffffff', fade);
    if (quiet && !extra) return;
    // 节点的亮点沿链依次掠过，追加落雷使用独立的金色星核。
    for (let i = 1; i < points.length; i++) {
        const x = points[i].x - f.x,
            y = points[i].y - f.y;
        const pulse = Math.max(
            0,
            1 - Math.abs(t - (0.5 * i) / points.length) * 5,
        );
        const r = (extra ? 18 : strong ? 10 : 7) + pulse * 6;
        if (combo || extra) {
            g.beginPath();
            g.arc(x, y, r, 0, TAU);
            stroke(g, 2, edge, fade * 0.75);
        }
        g.globalAlpha = fade;
        glint(g, x, y, r, edge);
        glint(g, x, y, r * 0.58, '#fff');
    }
    if (extra && !quiet) {
        const origin = points[0];
        glint(g, origin.x - f.x, origin.y - f.y, 17, '#ffc458');
        glint(g, origin.x - f.x, origin.y - f.y, 11, '#fffcdf');
    }
}

// 前缘位于判定轴上，双尖与实际 32 单位半宽一致。
function crescent(
    g: Pen,
    x: number,
    half: number,
    thickness: number,
    tint: string,
) {
    g.fillStyle = tint;
    g.beginPath();
    g.moveTo(x - 34, -half);
    g.quadraticCurveTo(x + 34, 0, x - 34, half);
    g.quadraticCurveTo(x + 34 - 2 * thickness, 0, x - 34, -half);
    g.fill();
}

function moon(g: Pen, b: Battle, f: Effect, quiet: boolean, t: number) {
    const rank = f.rank ?? b.extras[0];
    const combo = f.combo ?? b.evolved(3);
    const count = f.stage ?? (combo ? 4 : rank >= RULES.evolution ? 2 : 1);
    const edge = count === 4 ? '#ffda63' : count === 2 ? '#7dfaff' : '#dfc4ff';
    const rim = count === 4 ? '#d77327' : count === 2 ? '#2578d9' : '#8344df';
    const fade = Math.min(1, 3 * (1 - t)) * (quiet ? 0.68 : 1);
    const head = f.amount * Math.min(1, 0.18 + t * 1.26);
    g.rotate(f.angle);
    if (!quiet) {
        const tail = Math.max(0, head - 114);
        g.beginPath();
        for (let side = -1; side <= 1; side += 2) {
            g.moveTo(tail, side * 12);
            g.quadraticCurveTo(head - 61, side * 10, head - 29, side * 29);
        }
        stroke(g, 5, rim, fade * 0.24);
        stroke(g, 1.5, edge, fade * 0.8);
        g.globalAlpha = fade * 0.35;
        crescent(g, head - 15, 25, 7, edge);
        if (rank >= 3) crescent(g, head - 27, 18, 5, edge);
    }
    g.globalAlpha = fade;
    crescent(g, head, 32, 10, rim);
    crescent(g, head - 1, 30, 7, edge);
    crescent(g, head - 2, 28, 3, '#fffefa');
    if (quiet) return;
    glint(g, head - 5, 0, 8 + 3 * Math.sin(t * TAU), '#fff');
    for (let j = 0; j < count + 2; j++) {
        const u = (t + j * 0.382) % 1;
        glint(
            g,
            head - 36 - 70 * u,
            (j % 2 ? -1 : 1) * (8 + u * 22),
            4 * (1 - u),
            edge,
        );
    }
}

export function drawChainArt(
    g: Pen,
    b: Battle,
    f: Effect,
    quiet: boolean,
): void {
    const t = f.time / 480;
    if (t < 0 || t >= 1) return;
    if (f.kind === 'bolt') lightning(g, b, f, quiet, t);
    if (f.kind === 'moon') moon(g, b, f, quiet, t);
}
