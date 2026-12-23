import { requestWaymarks, drawWaymark } from './waymarks.ts';
import { paintBiomeSprite, type Scenery } from './biomeArt.ts';
import { groundDetails } from './biomeGround.ts';
import {
    CHUNK_SIZE as S,
    centerOf,
    regionAt,
    terrainHash,
    type Position,
    type WorldState,
} from '../shared/world.ts';

import {
    GRID,
    CHANNEL,
    RIVER_STEP,
    BRIDGE_HALF,
    BRIDGE_STEP,
    bridgeSlope,
    bridgeY,
    riverIndex,
    riverX,
    bridgeBand,
    pathY,
    isMeadow,
    propAt,
} from '../shared/navigation.ts';
type Pen = CanvasRenderingContext2D;
type Surface = HTMLCanvasElement;
const meadow = new Image();
const flora = new Image();
const biomeArt = new Image();
let requested = false;
biomeArt.onload = invalidate;
const bridge = new Image(),
    brook = new Image(),
    turf = new Image();
let stream: Surface | undefined;
const FLOW_FILTERS = [
    'none',
    'hue-rotate(12deg) saturate(.89)',
    'hue-rotate(74deg) saturate(.5)',
    'hue-rotate(45deg) saturate(.48) brightness(1.16)',
    'grayscale(.55) sepia(.78) saturate(1.6) brightness(.74)',
    'hue-rotate(-18deg) saturate(.67)',
    'hue-rotate(116deg) saturate(1.15) brightness(.86)',
];
const flows: Surface[] = [];
function flow(world: WorldState, i: number, cy: number) {
    // 按整段河道选择冷暖色，避免弯道穿过区块边界时来回闪色。
    // 河心跨两列，选偶数列作为稳定样本，避开按种子浮动的奇数过渡圈。
    const cx = 3 * i + Math.abs(i % 2);
    const biome = regionAt(world, centerOf(cx, cy)).index;
    if (!flows[biome]) {
        const tile = surface(128, 144);
        const pen = tile.getContext('2d')!;
        pen.filter = FLOW_FILTERS[biome];
        pen.drawImage(stream!, 0, 0);
        flows[biome] = tile;
    }
    return flows[biome];
}
let grass: Surface | undefined;
const tiles = new Map<string, Surface>();
export let terrainRevision = 0;
function invalidate() {
    terrainRevision++;
    tiles.clear();
}
let clearing: Surface | undefined;
const colors = [
    [194, 219, 99],
    [87, 160, 110],
    [143, 147, 173],
    [185, 224, 239],
    [182, 113, 86],
    [218, 178, 118],
    [113, 92, 154],
];

// 图集每个物件的可见边界，防止误画相邻格的发光边缘。
const crops = [
    [50, 77, 330, 295],
    [460, 76, 330, 301],
    [870, 123, 331, 239],
    [49, 438, 330, 347],
    [450, 493, 354, 285],
    [875, 446, 325, 332],
    [69, 852, 304, 328],
    [447, 854, 367, 329],
    [880, 842, 305, 340],
];

function surface(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}
function fadeEdge(g: Pen, x: number, y: number) {
    const alpha = g.createLinearGradient(0, 0, x, y);
    alpha.addColorStop(0, 'transparent');
    alpha.addColorStop(0.079, 'black');
    alpha.addColorStop(0.921, 'black');
    alpha.addColorStop(1, 'transparent');
    g.fillStyle = alpha;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
}
meadow.onload = () => {
    clearing = surface(850, 1460);
    const g = clearing.getContext('2d')!;
    g.drawImage(meadow, 0, 0, 850, 1460);
    g.globalCompositeOperation = 'destination-in';
    fadeEdge(g, 850, 0);
    fadeEdge(g, 0, 1460);
    terrainRevision++;
};
flora.onload = invalidate;
bridge.onload = invalidate;
bridge.src = 'client/assets/bridge.webp';
brook.onload = () => {
    // 使用一个完整水面周期，沿河床逐行取样。边缘逐渐融入当地地貌。
    stream = surface(128, 144);
    const ctx = stream.getContext('2d')!;
    ctx.drawImage(brook, 0, 0, 724, 726, 0, 0, 128, 144);
    ctx.globalCompositeOperation = 'destination-in';
    const edge = ctx.createLinearGradient(0, 0, 128, 0);
    for (const [at, color] of [
        [0, 'transparent'],
        [0.14, 'black'],
        [0.86, 'black'],
        [1, 'transparent'],
    ] as const)
        edge.addColorStop(at, color);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, 128, 144);
    invalidate();
};
brook.src = 'client/assets/brook.webp';
turf.onload = () => {
    grass = surface(S, S);
    const ctx = grass.getContext('2d')!;
    ctx.filter = 'grayscale(1) brightness(.69) contrast(1.8)';
    ctx.drawImage(turf, 0, 0, S, S);
    invalidate();
};
turf.src = 'client/assets/turf.webp';
meadow.src = 'client/assets/meadow.webp';
flora.src = 'client/assets/flora.webp';
function mix(a: number, b: number, k: number) {
    return a + (b - a) * k;
}
function blend(t: number) {
    const q = Math.max(0, Math.min(1, (t - 0.32) / 0.36));
    return q * q * (3 - 2 * q);
}
// 按世界坐标插值相邻地貌，缓存只保存可重新生成的画面，不写入存档。
function ground(g: Pen, world: WorldState, cx: number, cy: number) {
    const shades: number[][] = [];
    for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++)
            shades.push(
                colors[regionAt(world, centerOf(cx + i, cy + j)).index],
            );
    const raster = g.createImageData(S, S);
    const origin = centerOf(cx, cy);
    const curves = new Float32Array(S);
    const wave = new Float32Array(S);
    for (let i = 0; i < S; i++) {
        curves[i] = blend((i / S + 0.5) % 1);
        wave[i] =
            Math.sin((origin.x + i) * 0.023) * 5 +
            Math.sin((origin.x + i) * 0.073) * 1.5;
    }
    for (let y = 0; y < S; y++) {
        const yBase = y < S / 2 ? 0 : 3;
        const b = curves[y];
        const wy = origin.y + y;
        const light = Math.sin(wy * 0.037) * 3;
        const sway = 12 * Math.sin(wy * 0.063);
        for (let x = 0; x < S; x++) {
            const wx = origin.x + x;
            const sample = Math.max(0, Math.min(S - 1, Math.round(x + sway)));
            const n = yBase + (sample < S / 2 ? 0 : 1);
            const a = curves[sample];
            const t = (y * S + x) * 4;
            const grain = (terrainHash(world.seed, wx, wy) & 7) - 3;
            const tone =
                light +
                wave[x] +
                6 * Math.sin(wx * 0.012 + wy * 0.019) +
                4 * Math.cos(wx * 0.032 - wy * 0.011) +
                grain +
                ((terrainHash(world.seed, wx >> 2, wy >> 2) & 7) - 3);
            for (let ch = 0; ch < 3; ch++) {
                raster.data[t + ch] =
                    tone +
                    mix(
                        mix(shades[n][ch], shades[n + 1][ch], a),
                        mix(shades[n + 3][ch], shades[n + 4][ch], a),
                        b,
                    );
            }
            raster.data[t + 3] = 255;
        }
    }
    g.putImageData(raster, 0, 0);
    if (grass) {
        g.save();
        g.globalCompositeOperation = 'overlay';
        g.globalAlpha = 0.86;
        g.drawImage(grass, 0, 0);
        g.restore();
    }
}
function prop(
    g: Pen,
    id: number,
    x: number,
    y: number,
    size: number,
    flip: boolean,
) {
    const [sx, sy, w, h] = crops[id];
    const height = (size * h) / w;
    g.save();
    g.translate(x, y + ([3, 4, 6, 7].includes(id) ? height * 0.12 : 0));
    if (flip) g.scale(-1, 1);
    g.fillStyle = '#203c3530';
    g.beginPath();
    g.ellipse(-size * 0.06, -height * 0.12, size * 0.43, size * 0.118, 0, 0, 7);
    g.fill();
    g.drawImage(flora, sx, sy, w, h, -size / 2, -height, size, height);
    g.restore();
}
function place(g: Pen, world: WorldState, cx: number, cy: number) {
    const center = centerOf(cx, cy);
    const left = center.x - S / 2,
        top = center.y - S / 2;
    const band = Math.round((center.y + center.x - 460) / BRIDGE_STEP);
    // 路线跨区块连续。相邻区块重画越界的路石和树冠，避免在边界截断。
    const objects: Scenery[] = [];
    for (let b = band - 1; b <= band + 1; b++) {
        for (
            let k = Math.floor((left - 40) / 32);
            k <= (left + S + 40) / 32;
            k++
        ) {
            const hash = terrainHash(world.seed, k, b);
            const x = k * 32 + (hash % 9),
                y = pathY(x, b, world.seed) + ((hash >> 9) & 15);
            if (y < top - 10 || y > top + S + 40 || isMeadow(x, y, 12))
                continue;
            const biome = regionAt(world, { x, y }).index;
            const width = 25 + (hash % 13);
            g.save();
            g.translate(x - left, y - top);
            if (hash & 1) g.scale(-1, 1);
            const drawn = drawWaymark(g, biome, 2, width);
            g.restore();
            if (!drawn) prop(g, 2, x - left, y - top, width, !!(hash & 1));
        }
    }
    for (
        let i = Math.floor((left - 120) / GRID);
        i <= (left + S + 120) / GRID;
        i++
    ) {
        for (
            let j = Math.floor((top - 60) / GRID);
            j <= (top + S + 150) / GRID;
            j++
        ) {
            const piece = propAt(world, i, j);
            if (!piece) continue;
            const { x, y, size, id } = piece;
            objects.push(piece);
            if (id === 3 || id === 7)
                objects.push({
                    x: x + size * 0.29,
                    y: y + 5,
                    size: 36,
                    radius: 0,
                    id: 0,
                    flip: false,
                });
        }
    }
    objects.sort((a, b) => a.y - b.y);
    for (const o of objects) {
        if (
            biomeArt.naturalWidth &&
            paintBiomeSprite(g, biomeArt, world, o, left, top)
        )
            continue;
        prop(g, o.id, o.x - left, o.y - top, o.size, o.flip);
    }
}
function paintWater(g: Pen, world: WorldState, cx: number, cy: number) {
    const { x, y } = centerOf(cx, cy);
    const top = y - S / 2,
        left = x - S / 2;
    const i = riverIndex(x);
    if (Math.abs(x - (S + i * RIVER_STEP)) > S + 64) return;
    g.save();
    g.translate(-left, -top);
    const water = g.createLinearGradient(left, top, left, top + S);
    water.addColorStop(0, '#4dcfe0');
    water.addColorStop(0.5, '#24b3d4');
    water.addColorStop(1, '#4dcfe0');
    // 每隔四个世界单位采样河岸，越界绘制保证跨地块的路径相同。
    const first = Math.floor((top - 64) / 4) * 4;
    const strips: Position[][] = [];
    let strip: Position[] = [];
    for (let sample = first; sample <= top + S + 64; sample += 4) {
        const u = riverX(world.seed, i, sample);
        if (!Number.isFinite(u)) {
            strip = [];
            continue;
        }
        if (!strip.length) strips.push(strip);
        strip.push({ x: u, y: sample });
    }
    // 使用水平宽度，避免急弯处的画面宽度和通行判定不符。
    for (const [r, color] of [
        [CHANNEL + 11, '#99b767'],
        [CHANNEL + 7, '#d2c191'],
        [CHANNEL + 3, '#9deddf'],
        [CHANNEL, water],
    ] as const) {
        g.fillStyle = color;
        for (const points of strips) {
            const firstPoint = points[0],
                lastPoint = points[points.length - 1];
            g.beginPath();
            g.arc(firstPoint.x, firstPoint.y, r, Math.PI, Math.PI * 2);
            for (const p of points) g.lineTo(p.x + r, p.y);
            g.arc(lastPoint.x, lastPoint.y, r, 0, Math.PI);
            for (let n = points.length - 1; n >= 0; n--)
                g.lineTo(points[n].x - r, points[n].y);
            g.closePath();
            g.fill();
        }
    }
    if (stream) {
        const current = flow(world, i, cy),
            before = flow(world, i, cy - 1),
            after = flow(world, i, cy + 1);
        for (let v = top; v < top + S; v++) {
            const u = riverX(world.seed, i, v);
            if (!Number.isFinite(u)) continue;
            const sy = ((v % 144) + 144) % 144,
                dx = Math.round(u) - 64;
            const row = v - top;
            const a = row < S / 2 ? before : current,
                b = row < S / 2 ? current : after;
            const weight = blend((row / S + 0.5) % 1);
            if (weight < 1 && a !== b)
                g.drawImage(a, 0, sy, 128, 1, dx, v, 128, 1);
            if (weight > 0 || a === b) {
                g.globalAlpha = a === b ? 1 : weight;
                g.drawImage(b, 0, sy, 128, 1, dx, v, 128, 1);
                g.globalAlpha = 1;
            }
        }
    } else
        for (
            let row = Math.floor((top - 18) / 12);
            row <= (top + S + 18) / 12;
            row++
        ) {
            const hash = terrainHash(world.seed, i, row),
                v = row * 12;
            const u = riverX(world.seed, i, v);
            if (!Number.isFinite(u)) continue;
            g.strokeStyle = '#d8ffffa0';
            g.lineWidth = 1.5;
            g.beginPath();
            g.ellipse(u + (hash % 40) - 20, v, 4 + (hash % 9), 1.8, 0, 0, 3);
            g.stroke();
            if (hash % 4 === 0) {
                const bank = u + (hash & 16 ? 1 : -1) * (CHANNEL + 6);
                g.fillStyle = '#829a82';
                g.beginPath();
                g.ellipse(bank, v, 7, 5, 0, 0, 7);
                g.fill();
                g.fillStyle = '#e6e2ca';
                g.beginPath();
                g.ellipse(bank, v - 2, 6, 4, 0, 0, 7);
                g.fill();
            }
        }
    const k = bridgeBand(i, y);
    for (let b = k - 1; b <= k + 1; b++) {
        const by = bridgeY(i, b);
        if (by < top - 148 || by > top + S + 148) continue;
        const bx = riverX(world.seed, i, by);
        g.save();
        g.translate(bx, by);
        g.transform(1, bridgeSlope(i, b), 0, 1, 0, 0);
        if (bridge.naturalWidth) {
            const area = regionAt(world, { x: bx, y: by }).index;
            if (area >= 2)
                g.filter = [
                    'none',
                    'none',
                    'saturate(.5)',
                    'saturate(.33) brightness(1.18)',
                    'saturate(.58) brightness(.71)',
                    'sepia(.4)',
                    'hue-rotate(236deg) saturate(.65)',
                ][area];
            g.shadowColor = '#16383f77';
            g.shadowBlur = 5;
            g.shadowOffsetY = 6;
            g.drawImage(bridge, -77, -91, 154, 182);
            g.restore();
            continue;
        }
        const dy = BRIDGE_HALF;
        g.fillStyle = '#4d472b55';
        g.fillRect(-64, -dy, 128, dy * 2 + 9);
        for (let p = -64; p < 64; p += 16) {
            g.fillStyle = p % 32 === 0 ? '#f4ca7d' : '#e9af6b';
            g.beginPath();
            g.roundRect(p, -dy, 15.5, dy * 2, 2);
            g.fill();
            g.fillStyle = '#ffe6b2';
            g.fillRect(p + 1, -dy, 2, dy * 2);
            g.fillStyle = '#b67843';
            g.fillRect(p + 8, dy - 10, 2, 2);
            g.fillRect(p + 8, -dy + 8, 2, 2);
        }
        for (const side of [-dy, dy]) {
            g.fillStyle = '#885d3a';
            g.fillRect(-64, side - 4, 128, 7);
            g.fillStyle = '#ffe0a7';
            g.fillRect(-64, side - 4, 128, 3);
            for (const p of [-62, 0, 62]) {
                g.fillStyle = '#915425';
                g.fillRect(p - 5, side - 10, 10, 13);
                g.fillStyle = '#ffe6ae';
                g.beginPath();
                g.ellipse(p, side - 10, 6, 5, 0, 0, 7);
                g.fill();
            }
        }
        g.restore();
    }
    g.restore();
}
// 河面的动光单独画，避免每帧重建静态地块。
export function glints(g: Pen, world: WorldState, p: Position, time: number) {
    const i = riverIndex(p.x);
    if (Math.abs(p.x - S - i * RIVER_STEP) > 335) return;
    g.save();
    for (
        let row = Math.floor((p.y - 350) / 23);
        row <= (p.y + 350) / 23;
        row++
    ) {
        const hash = terrainHash(world.seed, i, row);
        const y = row * 23 + (hash % 11);
        const x = riverX(world.seed, i, y) + (hash % 47) - 23;
        if (
            !Number.isFinite(x) ||
            Math.abs(x - p.x) > 201 ||
            Math.abs(y - bridgeY(i, bridgeBand(i, y))) < 64
        )
            continue;
        const pulse = Math.sin(time * 0.0035 + row * 45);
        if (pulse < 0.3) continue;
        g.globalAlpha = (pulse - 0.3) * 0.94;
        g.fillStyle = '#f5ffff';
        g.beginPath();
        g.ellipse(x, y, 4 * pulse, 1, 0, 0, 7);
        g.fill();
        if (hash % 3 === 0) g.fillRect(x - 0.6, y - 3, 1.2, 6);
    }
    g.restore();
}
function tile(world: WorldState, cx: number, cy: number) {
    const key = world.seed + ':' + cx + ',' + cy;
    let canvas = tiles.get(key);
    if (canvas) tiles.delete(key);
    else {
        canvas = surface(S, S);
        const g = canvas.getContext('2d')!;
        ground(g, world, cx, cy);
        groundDetails(g, world, cx, cy);
        if (flora.naturalWidth) place(g, world, cx, cy);
        paintWater(g, world, cx, cy);
        // 最多约 7 MiB RGBA 地块。移动后按最近访问顺序淘汰。
        if (tiles.size >= 12) tiles.delete(tiles.keys().next().value!);
    }
    tiles.set(key, canvas);
    return canvas;
}
export function drawTerrain(g: Pen, world: WorldState, player: Position): void {
    const low = regionAt(world, { x: player.x - 252, y: player.y - 410 });
    const high = regionAt(world, { x: player.x + 252, y: player.y + 410 });
    if (!requested && !isMeadow(player.x, player.y, -190)) {
        requested = true;
        requestWaymarks(invalidate);
        biomeArt.src = 'client/assets/biomes.webp';
    }
    for (let y = low.cy; y <= high.cy; y++)
        for (let x = low.cx; x <= high.cx; x++) {
            const c = centerOf(x, y);
            g.drawImage(
                tile(world, x, y),
                c.x - S / 2 - 0.35,
                c.y - S / 2 - 0.35,
                S + 0.7,
                S + 0.7,
            );
        }
    if (
        clearing &&
        Math.abs(player.x - 195) < 410 &&
        Math.abs(player.y - 345) < 715
    )
        g.drawImage(clearing, -17, -19, 424, 730);
}
