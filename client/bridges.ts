import { BRIDGE_HALF, BRIDGE_STEP, bridgeBand, bridgeSlope, bridgeY, riverBase, riverIndex, riverX } from '../shared/navigation.ts';
import type { Position } from '../shared/world.ts';
type Pen = CanvasRenderingContext2D;

const edge = (x: number) =>
    BRIDGE_HALF * (1 + .23 * Math.min(1, Math.max(0, (Math.abs(x) - 16) / 38)));

// 使用 deck 的 dx 和 off。水上止于 ±59，只有两岸的石阶延伸到干地上，盖住底图旧桥台。
const STONE_SIDE = [
    [-59, -edge(59)], [-54, -edge(54)], [-16, -edge(16)], [16, -edge(16)], [30, -edge(30)],
    [91, 30], [92, 36], [86, 42], [73, 48], [59, 54],
];
const RAIL = [-30, -16, 16, 56];
const STONE_LIPS = [2, 4, 6, 4, 2];
const STEP_ANGLE = Math.atan2(12.5, 13);

function stoneDeck(g: Pen, img: HTMLImageElement, slope: number) {
    const w = img?.width, h = img?.height;
    const textured = w && h;
    // 直接投影轮廓和栏柱。即使画布没有 transform，铺面也仍与通行范围对齐。
    g.save();
    for (const dy of [7, 3, 1, 0]) {
        g.beginPath();
        for (const dir of [-1, 1])
            for (const [x, off] of STONE_SIDE)
                g.lineTo(dir * x, dir * (off + slope*x) + dy);
        g.closePath();
        g.fillStyle = dy === 7 ? '#2d37183d' : dy === 3 ? '#a47b62' : dy ? '#ffe9c6' : '#efd2ac';
        g.fill();
    }
    g.clip();
    // 仅变换石板。横缝顺着河岸，纵缝指向来路。没有斜切时用旋转铺满同一轮廓。
    const shear = typeof g.transform === 'function';
    if (shear) g.transform(1, slope, .64, 1 + .64*slope, 0, 0);
    else g.rotate(Math.atan(slope));
    if (textured) {
        const width = shear ? 182 : 212;
        for (const row of [-1, 0, 1])
            g.drawImage(img, .109*w, .363*h, .78*w, .292*h,
                -width/2 + (row ? 5 : -6), row*55-28, width, 56);
    } else {
        g.fillStyle = '#c19773';
        g.fillRect(-110, -86, 220, 172);
        for (let j = -5; j < 5; j++) {
            g.fillStyle = j % 2 ? '#fae2bd' : '#f1d4ad';
            for (let x = -120 + (j & 1)*12; x < 110; x += 24)
                g.fillRect(x+1, 17*j+1, 23, 16);
        }
    }
    g.restore();

    for (const dir of [-1, 1]) {
        // 用几块短踏石把铺面收进两侧草地，避免裁切线横穿路面。
        for (let j = 0; j < STONE_LIPS.length; j++) {
            const x = 30 + j*13, y = slope*30 - edge(30) + j*12.5;
            g.save();
            g.translate(dir*x, dir*y);
            g.rotate(STEP_ANGLE + (dir < 0 ? Math.PI : 0));
            const lip = STONE_LIPS[j];
            for (let layer = 1; layer >= 0; layer--) {
                const dy = layer * dir * 2.5;
                g.beginPath();
                g.lineTo(1, 11 + dy);
                g.lineTo(0, 8 + dy);
                g.lineTo(1, 1 - lip + dy);
                g.lineTo(4, dy - lip);
                g.lineTo(15, dy - lip);
                g.lineTo(18, 3 - lip + dy);
                g.lineTo(18, 9 + dy);
                g.lineTo(14, 12 + dy);
                g.closePath();
                g.fillStyle = dy ? '#a77d5d' : '#f6dcb8';
                g.fill();
            }
            if (textured) {
                g.clip();
                g.drawImage(img, (j%2 ? .398 : .282)*w, (j%2 ? .399 : .484)*h,
                    .108*w, .143*h, 0, -lip, 18, 13+lip);
            }
            g.restore();
        }
        // 石栏随桥口展开，桥下加深，压住河面。两岸入口不画横栏。
        for (let i = 1; i < RAIL.length; i++) {
            const a = RAIL[i-1], b = RAIL[i];
            const rise = (edge(b)-edge(a))/(b-a);
            const x = dir < 0 ? -b : a;
            const angle = Math.atan(slope+rise);
            const span = (b-a)/Math.cos(angle)+.5;
            g.save();
            g.translate(x, slope*x + dir*edge(x));
            g.rotate(angle);
            g.fillStyle = '#3f281d46';
            g.fillRect(0, 0, span, dir < 0 ? 8 : 18);
            if (dir > 0) {
                g.fillStyle = '#93664a';
                g.fillRect(0, 1, span, 12);
            }
            if (textured) {
                g.drawImage(img, (i === 1 ? .25 : i === 2 ? .46 : .15)*w,
                    (dir < 0 ? .165 : .68)*h, (i === 1 ? .16 : .36)*w, .155*h,
                    0, dir < 0 ? -12 : -6, span, 18);
            } else {
                g.fillStyle = '#bd946b';
                g.fillRect(0, -5, span, 13);
                g.fillStyle = '#ffedc4';
                g.fillRect(0, -7, span, 8);
            }
            g.restore();
        }
        for (const u of [RAIL[0], RAIL[RAIL.length-1]]) {
            const x = u*dir, y = slope*x + dir*(edge(x)+3);
            if (textured) {
                g.drawImage(img, (x < 0 ? 0 : .85)*w, (dir < 0 ? .105 : .61)*h,
                    .15*w, .28*h, x-13, y-18, 26, 32);
            } else {
                g.fillStyle = '#b88c66';
                g.fillRect(x-9, y-11, 18, 19);
                g.fillStyle = '#ffedc4';
                g.fillRect(x-10, y-14, 20, 11);
            }
        }
    }
}

function woodDeck(g: Pen) {
    const length = 80;
    g.save();
    const outline = (dy: number) => {
        g.beginPath();
        for (const dir of [-1,1])
            for (const u of [-length, -54, -16, 16, 54, length])
                g.lineTo(u * dir, dir * edge(u) + dy);
        g.closePath();
    };
    // 木桥下沿和接地阴影。出入口保持平坦，不加横栏。
    for (const dy of [14, 10, 6]) {
        outline(dy);
        g.fillStyle = dy === 6 ? '#693b22' : '#2934153d';
        g.fill();
    }
    outline(0);
    g.fillStyle = '#8d4826';
    g.fill();
    g.clip();
    for (let x = -length; x < length; x += 16) {
        g.fillStyle = x % 32 ? '#dc9c57' : '#e9ad63';
        g.fillRect(x, -84, 15.2, 168);
        g.fillStyle = '#fff3c783';
        g.fillRect(x + 1, -84, 1.6, 168);
        g.fillStyle = '#8a481b55';
        g.fillRect(x + 12, -62, 1.5, 107);
        g.fillRect(x + 5, -40 + (x % 3) * 16, 1.6, 37);
        for (const side of [-1, 1]) {
            g.fillStyle = '#8d572f';
            g.fillRect(x + 6, side * (edge(x+8) - 9), 2, 2);
        }
    }
    g.restore();
    for (const dir of [-1, 1]) {
        for (const x of [-54, -16, 16]) {
            const end = x === 16 ? 54 : x === -54 ? -16 : 16;
            g.save();
            g.translate(x, dir * edge(x));
            if (g.transform) g.transform(1, dir * (edge(end)-edge(x))/(end-x), 0, 1, 0, 0);
            g.fillStyle = '#6d3724';
            g.fillRect(0, -3, end-x+1, 10);
            g.fillStyle = '#e4a252';
            g.fillRect(0, -5, end-x+1, 7);
            g.fillStyle = '#ffdf94';
            g.fillRect(0, -5, end-x+1, 2);
            g.restore();
        }
        for (const x of [-54, 0, 54]) {
            const y = dir * (edge(x) + 4);
            g.fillStyle = '#894826';
            g.fillRect(x-5, y-10, 10, 14);
            g.fillStyle = '#ffe1a4';
            g.beginPath();
            g.ellipse(x, y-10, 6, 4, 0, 0, Math.PI*2);
            g.fill();
        }
    }
}

export function drawBridges(g: Pen, img: HTMLImageElement, seed: number, p: Position, half: number) {
    const i = riverIndex(p.x);
    if (Math.abs(p.x - riverBase(i)) > 410) return;
    const band = bridgeBand(i, p.y);
    const count = Math.ceil((half + 160) / BRIDGE_STEP);
    for (let k = band - count; k <= band + count; k++) {
        const y = bridgeY(i,k);
        if (Math.abs(p.y-y) > half + 154) continue;
        const x = riverX(seed,i,y), slope = bridgeSlope(i,k);
        if (Math.abs(x - p.x) > 335) continue;
        g.save();
        g.translate(x, y);
        if (i === 0 && k === 0) stoneDeck(g, img, slope);
        else {
            if (g.transform) g.transform(1, slope, 0, 1, 0, 0);
            else g.rotate(Math.atan(slope));
            woodDeck(g);
        }
        g.restore();
    }
}
