import { pill } from './hud.ts';

// 地域图鉴使用战场同一张七行图，详情页给试炼按钮留出底边。
const sky = ['#1a7655', '#554481', '#356998', '#803733', '#9a6336', '#352860'];
const ground = ['#c1e974', '#cbaff5', '#b6eeff', '#ffac58', '#f7da91', '#ac77ff'];

export function regionPortrait(
    g: CanvasRenderingContext2D,
    images: Record<string, HTMLImageElement>,
    row: number,
    x: number,
    y: number,
    w: number,
    h: number,
    detail = false,
) {
    const a = images.region_forms;
    if (!a?.width || a.width * 7 !== a.height * 4) return false;
    const size = a.width / 4;
    g.save();
    pill(g, x, y, w, h, 17, sky[row]);
    g.clip();
    const gradient = g.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, sky[row]);
    gradient.addColorStop(0.85, ground[row]);
    gradient.addColorStop(1, sky[row]);
    g.fillStyle = gradient;
    g.fillRect(x, y, w, h);
    const land = images.biomes;
    if (land?.width) {
        const u = land.width / 6,
            v = land.height / 4;
        g.globalAlpha = 0.66;
        g.drawImage(land, u * row, 0, u, v, x - 0.19 * w, y - 0.1 * h, 0.7 * w, 0.74 * h);
        g.drawImage(land, u * row, v, u, v, x + 0.53 * w, y, 0.65 * w, 0.68 * h);
        g.globalAlpha = 1;
    }
    const draw = (id: number, center: number, length: number, base: number) => {
        const cx = x + center * w,
            cy = y + base * h;
        g.fillStyle = '#23172d55';
        g.beginPath();
        g.ellipse(cx, cy, 0.34 * length, 0.075 * length, 0, 0, Math.PI * 2);
        g.fill();
        g.drawImage(
            a,
            id === 0 || id === 4 ? size : 0,
            id * size,
            size,
            size,
            cx - length / 2,
            cy - length * 0.89,
            length,
            length,
        );
    };
    if (row === 5 && detail) {
        draw(5, 0.259, w * 0.49, 0.65);
        draw(6, 0.738, w * 0.525, 0.65);
    } else {
        draw(row, 0.5, detail ? h * 0.78 : h * 0.94, detail ? 0.704 : 0.908);
    }
    g.restore();
    return true;
}
