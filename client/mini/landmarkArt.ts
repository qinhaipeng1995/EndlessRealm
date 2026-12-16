import type { Battle } from '../../shared/battle.ts';
import {
    LANDMARK_RULES,
    landmarkAt,
    type Landmark,
} from '../../shared/landmarks.ts';
import { regionAt, type Position } from '../../shared/world.ts';
import { LOST } from '../../configs/lost.ts';
import { drawWaymark } from '../waymarks.ts';
import { label, pill } from './hud.ts';

type Pen = CanvasRenderingContext2D;
type Atlas = Record<string, HTMLImageElement>;
type Kind = Landmark['kind'] | 'lost';
const COLORS = { chest: '#fff1a6', spring: '#a6fff4', lost: '#edd6ff' };
const TAU = Math.PI * 2;

function sparkle(g: Pen, x: number, y: number, size: number) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 ? size * 0.3 : size;
        g.lineTo(
            x + Math.cos((i * TAU) / 8) * r,
            y + Math.sin((i * TAU) / 8) * r * 1.32,
        );
    }
    g.closePath();
    g.fill();
}

function marker(
    g: Pen,
    b: Battle,
    images: Atlas,
    p: Position,
    kind: Kind,
    title: string,
    quiet: boolean,
) {
    const dx = p.x - b.player.x,
        dy = p.y - b.player.y;
    if (Math.abs(dx) > 270 || Math.abs(dy) > 550) return;
    const spring = kind === 'spring',
        lost = kind === 'lost';
    const distance = Math.hypot(dx, dy);
    const biome = lost ? 0 : regionAt(b.world, p).index;
    const color = COLORS[kind];
    const t = b.timer / 1000;
    g.save();
    g.translate(p.x, p.y);
    if (quiet) g.globalAlpha *= 0.7;
    // 省略远端标签与花火，保留实体。触发半径使用共享判定，地图导航仍指向脚底。
    const range = lost ? LOST.recoverRadius : LANDMARK_RULES.radius;
    const close = distance <= range;
    const radius = spring ? 39 : 32;
    g.save();
    g.translate(-5, 2);
    g.scale(radius * 1.1, radius * 0.43);
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, 'rgba(30,54,30,.63)');
    shade.addColorStop(0.66, 'rgba(43,62,24,.34)');
    shade.addColorStop(1, 'rgba(43,62,24,0)');
    g.fillStyle = shade;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    if (!quiet && distance < 170 && !close) {
        g.strokeStyle = color;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(0, 0, range, 0, TAU);
        g.stroke();
    }
    if (biome) {
        g.save();
        g.translate(0, spring ? -22 : -17);
        drawWaymark(
            g,
            biome,
            spring ? 1 : 0,
            spring ? 72 : 61,
            images.waymarks,
        );
        g.restore();
    } else if (spring) g.drawImage(images.spring, -42, -53, 84, 84);
    else
        g.drawImage(
            images.chests,
            lost ? 256 : 0,
            0,
            256,
            256,
            -33,
            -45,
            66,
            66,
        );
    if (!quiet && !close) {
        g.fillStyle = color;
        for (let i = 0; i < 3; i++) {
            const u = (t * 0.62 + i / 3) % 1;
            sparkle(
                g,
                (i % 2 ? 1 : -1) * (22 + 5 * Math.sin(i + t * 2)),
                -9 - 40 * u,
                3.6 * Math.sin(u * Math.PI),
            );
        }
    }
    if (!quiet && Math.abs(dx) < 148 && dy > -193 && dy < 205) {
        if (spring && close && b.hp >= b.maxHealth)
            title = '生命已满 · 泉水保留';
        if (lost && close && b.hp > 0) title = '遗失宝箱 · 腾出背包';
        const y =
            Math.abs(dx) < 79 && dy >= -30 && dy < 99
                ? Math.max(35, 64 - dy)
                : spring
                  ? -68
                  : -57;
        const width = title.length * 12 + 16;
        const x = Math.max(
            -182 + width / 2 - dx,
            Math.min(182 - width / 2 - dx, 0),
        );
        g.textBaseline = 'middle';
        g.textAlign = 'center';
        pill(g, x - width / 2, y - 10, width, 20, 10, 'rgba(18,49,60,.83)');
        label(g, title, x, y, 12, color, width - 7);
    }
    g.restore();
}

export function drawLandmarks(
    g: Pen,
    b: Battle,
    images: Atlas,
    quiet: boolean,
) {
    if (!b.started) return;
    const { cx, cy } = regionAt(b.world, b.player);
    for (let i = cx - 1; i <= cx + 1; i++)
        for (let j = cy - 2; j <= cy + 2; j++) {
            const item = landmarkAt(b.world, i, j);
            if (item) marker(g, b, images, item, item.kind, item.label, quiet);
        }
    for (const chest of b.lost.chests)
        marker(g, b, images, chest, 'lost', '遗失宝箱', quiet);
}
