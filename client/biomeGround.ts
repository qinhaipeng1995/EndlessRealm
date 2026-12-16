import { BRIDGE_STEP, pathY } from '../shared/navigation.ts';
import {
    centerOf,
    CHUNK_SIZE,
    regionAt,
    terrainHash,
    type WorldState,
} from '../shared/world.ts';

type Pen = CanvasRenderingContext2D;
const STEP = 51;
const PAD = 26;

function dot(g: Pen, x: number, y: number, radius: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
}

export function detail(g: Pen, biome: number, hash: number) {
    const turn = ((hash >>> 20) / 4096 - 0.5) * 2;
    switch (biome) {
        case 1:
            g.rotate(turn * 2.5);
            for (let i = 0; i < 2; i++) {
                g.fillStyle = i ? '#cfee774f' : '#194f464d';
                g.beginPath();
                g.moveTo(-6, 0);
                g.quadraticCurveTo(0, -6, 6, 0);
                g.quadraticCurveTo(0, 6, -6, 0);
                g.fill();
                g.strokeStyle = '#e4fb984f';
                g.beginPath();
                g.moveTo(-6, 0);
                g.lineTo(3, 0);
                g.stroke();
                g.translate(6, -6);
                g.rotate(1.1);
                g.scale(0.68, 0.68);
            }
            break;
        case 2:
            g.rotate(turn * 0.22);
            for (let i = 0; i < (hash & 1 ? 2 : 1); i++) {
                g.fillStyle = '#52496127';
                g.beginPath();
                g.roundRect(-14, -4, 16, 8, 2);
                g.fill();
                g.fillStyle = '#ebe6ff30';
                g.beginPath();
                g.roundRect(-14, -5.5, 16, 7, 2);
                g.fill();
                g.translate(10, 9);
            }
            break;
        case 3:
            g.rotate(turn);
            for (let i = 0; i < 3; i++) {
                const x = i * 8 - 8;
                const y = i === 1 ? -4 : 0;
                const r = 2.4 - i * 0.65;
                dot(g, x, y + 1, r, '#5895b93f');
                dot(g, x, y, r, '#ffffffb0');
            }
            break;
        case 4:
            g.rotate(turn * 2);
            g.beginPath();
            g.moveTo(-15, 4);
            g.lineTo(-5, 0);
            g.lineTo(-1, 2);
            g.lineTo(4, -3);
            g.lineTo(13, -4);
            g.moveTo(-5, 0);
            g.lineTo(-8, -7);
            g.strokeStyle = '#622f324d';
            g.lineWidth = 3;
            g.stroke();
            g.strokeStyle = hash & 1 ? '#ffb744ab' : '#ff754875';
            g.lineWidth = 1.3;
            g.stroke();
            dot(g, 14, -5, 1.2, '#ffe07bb0');
            break;
        case 5:
            g.rotate(-0.28 + turn * 0.15);
            for (let i = 0; i < 2; i++) {
                g.beginPath();
                g.moveTo(-17, 2);
                g.bezierCurveTo(-3, -6, 8, 3, 17, -3);
                g.quadraticCurveTo(9, 2, -1, 0);
                g.fillStyle = '#9e622e40';
                g.fill();
                g.strokeStyle = '#fff1bf5e';
                g.stroke();
                g.translate(3, 6);
                g.scale(0.68, 0.8);
            }
            break;
        case 6:
            g.rotate(turn);
            dot(g, -9, 3, 1.15, '#83ecff94');
            dot(g, 8, -5, 0.95, '#f5d9ffb0');
            dot(g, 0, 0, 4, '#b19bf430');
            g.fillStyle = '#e5ccffaf';
            g.beginPath();
            g.moveTo(0, -4);
            g.quadraticCurveTo(0, 0, 3, 0);
            g.quadraticCurveTo(0, 0, 0, 4);
            g.quadraticCurveTo(0, 0, -3, 0);
            g.quadraticCurveTo(0, 0, 0, -4);
            g.fill();
            break;
    }
}

// 以世界坐标决定图案和方向。相邻地块各自重绘越界部分，避免接缝。
export function groundDetails(
    g: Pen,
    world: WorldState,
    cx: number,
    cy: number,
): void {
    const center = centerOf(cx, cy);
    const left = center.x - CHUNK_SIZE / 2;
    const top = center.y - CHUNK_SIZE / 2;
    for (
        let i = Math.floor((left - PAD) / STEP);
        i * STEP < left + CHUNK_SIZE + PAD;
        i++
    ) {
        for (
            let j = Math.floor((top - PAD) / STEP);
            j * STEP < top + CHUNK_SIZE + PAD;
            j++
        ) {
            const hash = terrainHash(world.seed ^ 0x37019, i, j);
            if ((hash & 7) < 2) continue;
            const x = i * STEP + 7 + ((hash >>> 4) % 37);
            const y = j * STEP + 7 + ((hash >>> 12) % 37);
            const biome = regionAt(world, { x, y }).index;
            if (!biome) continue;
            const band = Math.round((y + x - 460) / BRIDGE_STEP);
            if (Math.abs(y - pathY(x, band, world.seed)) < 70) continue;
            g.save();
            g.translate(x - left, y - top);
            const scale = 0.66 + ((hash >>> 3) & 15) * 0.025;
            g.scale(scale, scale);
            g.lineCap = 'round';
            g.lineJoin = 'round';
            detail(g, biome, hash);
            g.restore();
        }
    }
}
