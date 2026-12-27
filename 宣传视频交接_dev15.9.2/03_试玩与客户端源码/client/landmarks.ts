import { drawWaymark } from './waymarks.ts';
import { landmarkAt, type Landmark } from '../shared/landmarks.ts';
import { regionAt, type Position, type WorldState } from '../shared/world.ts';

type Pen = CanvasRenderingContext2D;

function swatch(g: Pen, top: string, bottom: string, y: number, h: number) {
    const fill = g.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    return fill;
}
function chest(g: Pen) {
    const box = (
        x: number,
        y: number,
        w: number,
        h: number,
        r: number | number[],
        color: string | CanvasGradient,
        outline = '#a4501e',
    ) => {
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(x, y, w, h, r);
        g.fill();
        g.strokeStyle = outline;
        g.lineWidth = 1.6;
        g.stroke();
    };
    const gold = swatch(g, '#fff5b1', '#f99b1a', -17, 28);
    box(-20, -16, 40, 31, 6, swatch(g, '#e27b34', '#7e331f', -4, 20));
    box(
        -21,
        -17,
        42,
        16,
        [7, 7, 3, 3],
        swatch(g, '#ffcd69', '#ed6d21', -17, 16),
    );
    for (const x of [-16, 10]) box(x, -17, 6, 32, 2, gold);
    box(-21, -4, 42, 6, 2, gold);
    box(-6, -7, 12, 13, 3, gold);
    box(-2, -4, 4, 7, 2, '#874124');
    g.fillStyle = '#fff9bb';
    g.fillRect(-15, -14, 29, 2);
}
function spring(g: Pen) {
    const ellipse = (
        y: number,
        w: number,
        h: number,
        color: string | CanvasGradient,
    ) => {
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(0, y, w, h, 0, 0, Math.PI * 2);
        g.fill();
    };
    ellipse(10, 22, 9, '#457b88');
    ellipse(7, 22, 9, swatch(g, '#fffadc', '#84baba', -1, 18));
    ellipse(6, 17, 6, swatch(g, '#148499', '#76fffb', 0, 12));
    ellipse(3, 9, 4, '#edfffa');
    g.fillStyle = swatch(g, '#fbffff', '#00dbab', -23, 27);
    g.beginPath();
    g.moveTo(0, -24);
    g.bezierCurveTo(-27, 8, 27, 8, 0, -24);
    g.fill();
    g.strokeStyle = '#157b90';
    g.lineWidth = 1.3;
    g.stroke();
    g.fillStyle = '#087f81';
    g.fillRect(-2, -15, 4, 11);
    g.fillRect(-5.5, -11.5, 11, 4);
}

export function drawMarker(
    g: Pen,
    kind: Landmark['kind'],
    x: number,
    y: number,
    scale: number,
    biome = 0,
) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.beginPath();
    g.ellipse(0, 16, 25, 7, 0, 0, Math.PI * 2);
    g.fillStyle = '#183d4144';
    g.fill();
    if (
        !drawWaymark(
            g,
            biome,
            kind === 'chest' ? 0 : 1,
            kind === 'chest' ? 48 : 53,
        )
    ) {
        if (kind === 'chest') chest(g);
        else spring(g);
    }
    g.restore();
}
export function drawLandmarks(g: Pen, world: WorldState, player: Position) {
    const { cx, cy } = regionAt(world, player);
    const time = performance.now() / 500;
    for (let x = cx - 1; x <= cx + 1; x++)
        for (let y = cy - 1; y <= cy + 1; y++) {
            const item = landmarkAt(world, x, y);
            if (
                !item ||
                Math.abs(item.x - player.x) > 230 ||
                Math.abs(item.y - player.y) > 395
            )
                continue;
            const gold = item.kind === 'chest';
            const { x: u, y: v } = item;
            const halo = g.createRadialGradient(u, v, 8, u, v, 43);
            halo.addColorStop(0, gold ? '#fff8a3' : '#affffa');
            halo.addColorStop(1, '#ffffff00');
            g.save();
            g.fillStyle = halo;
            g.fillRect(u - 43, v - 43, 86, 86);
            drawMarker(g, item.kind, u, v, 1, regionAt(world, item).index);
            g.font = 'bold 12px system-ui';
            g.textAlign = 'center';
            g.fillStyle = gold ? '#754810db' : '#08545eda';
            const nearHero =
                Math.abs(u - player.x) < 75 && Math.abs(v - player.y - 39) < 54;
            const z = (nearHero ? v + 28 : v - 52) + Math.sin(time) * 2;
            if (
                z < player.y - 273 ||
                z > player.y + 297 ||
                Math.abs(u - player.x) > 161
            ) {
                g.restore();
                continue;
            }
            g.beginPath();
            g.roundRect(u - 33, z, 66, 18, 9);
            g.fill();
            g.fillStyle = '#fff';
            g.fillText(item.label, u, z + 13);
            g.restore();
        }
}
