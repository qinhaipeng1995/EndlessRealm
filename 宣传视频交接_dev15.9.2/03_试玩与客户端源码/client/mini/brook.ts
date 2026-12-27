import type { Battle } from '../../shared/battle.ts';
import {
    bridgeBand,
    bridgeSlope,
    bridgeY,
    riverBase,
    riverIndex,
    riverX,
} from '../../shared/navigation.ts';

type Pen = CanvasRenderingContext2D;
const PERIOD = 144;
const HALF_VIEW = 580;
// 与 riverX 的干地、折点对齐。避免斜切后的纹理从源头跨过干地。
const NORTH = -290;
const SOUTH = -47;
const ENDS = [NORTH, SOUTH];
const BENDS = [NORTH, SOUTH, 150, 200, 710, 820];

function pool(
    g: Pen,
    image: HTMLImageElement,
    x: number,
    y: number,
    side: number,
) {
    g.save();
    g.translate(x, y);
    g.scale(1, side);
    g.drawImage(image, 0, side > 0 ? 0 : 128, 256, 128, -64, -0.5, 128, 64);
    g.restore();
}

export function drawBrook(
    g: Pen,
    b: Battle,
    images: Record<string, HTMLImageElement>,
) {
    const {
        player: p,
        world: { seed },
    } = b;
    const i = riverIndex(p.x);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (Math.abs(p.x - riverBase(i)) > (i === 0 ? 575 : 420)) return;
    if (i === 0) {
        for (const y of ENDS) {
            const x = riverX(seed, i, y);
            if (Math.abs(x - p.x) < 345 && Math.abs(y - p.y) < HALF_VIEW + 60)
                pool(g, images.headwater, x, y, y === SOUTH ? -1 : 1);
        }
    }
    const shear = typeof g.transform === 'function';
    const step = shear ? 24 : 4;
    const start = Math.floor((p.y - HALF_VIEW) / step) * step;
    for (let y = start, next: number; y < p.y + HALF_VIEW; y = next) {
        // 固定世界分片，镜头移动时不改变采样点。折点两侧分别拟合。
        next = (Math.floor(y / step) + 1) * step;
        if (i === 0) {
            if (y >= NORTH && y < SOUTH) {
                next = SOUTH;
                continue;
            }
            for (const bend of BENDS) if (bend > y && bend < next) next = bend;
        }
        const x = riverX(seed, i, y);
        if (Math.abs(x - p.x) > 365) continue;
        const h = next - y;
        const slope = (riverX(seed, i, next) - x) / h;
        const tile = Math.floor(y / PERIOD);
        const offset = y - tile * PERIOD;
        const flip = tile % 2 !== 0;
        const sy = flip ? PERIOD - offset - h : offset;
        g.save();
        if (shear) g.transform(1, 0, slope, 1, x, y);
        else g.translate(x + slope * h * 0.5, y);
        if (flip) {
            g.translate(0, h + 0.5);
            g.scale(1, -1);
        }
        g.drawImage(images.brook, 0, 2 * sy, 256, 2 * h, -64, 0, 128, h + 0.5);
        g.restore();
    }
    const k = bridgeBand(i, p.y);
    for (let j = k - 1; j <= k + 1; j++) {
        const y = bridgeY(i, j);
        if (Math.abs(p.y - y) > HALF_VIEW + 110) continue;
        const x = riverX(seed, i, y);
        if (Math.abs(x - p.x) > 405) continue;
        g.save();
        g.translate(x, y);
        g.rotate(Math.atan(bridgeSlope(i, j)));
        g.drawImage(images.bridge, -77, -77, 154, 154);
        g.restore();
    }
}
