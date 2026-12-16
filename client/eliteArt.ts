import type { Affix } from '../configs/elites.ts';
import type { Enemy } from '../shared/waves.ts';

const CRESTS = {
    quake: {
        rim: '#ffbd59',
        shade: '#96351e',
        // 落锤与两侧裂开的地面。
        glyph: 'M-2-6H2V-2H5L0 3L-5-2H-2Z M-7 1L-3 2L-1 6L-4 4L-7 4Z M7 1L3 2L1 6L4 4L7 4Z',
    },
    twin: {
        rim: '#dfabff',
        shade: '#552991',
        glyph: 'M-2-7Q-1-2 3-1Q-1 0-2 5Q-3 0-7-1Q-3-2-2-7Z M4-1L5 2L7 3L5 4L4 7L3 4L1 3L3 2Z',
    },
    rush: {
        rim: '#6cf6fe',
        shade: '#07577d',
        glyph: 'M-7-5H-3L1 0L-3 5H-7L-3 0Z M0-5H4L8 0L4 5H0L4 0Z',
    },
};

// 每种词缀仅生成一次高分辨率图标，不随怪物数量创建渐变或路径。
const icons = new Map<Affix, HTMLCanvasElement>();
function icon(key: Affix) {
    const cached = icons.get(key);
    if (cached) return cached;
    const style = CRESTS[key];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    const g = canvas.getContext('2d')!;
    g.scale(2, 2);
    g.translate(12, 12);
    const enamel = g.createLinearGradient(0, -10, 0, 10);
    enamel.addColorStop(0, style.rim);
    enamel.addColorStop(0.44, style.shade);
    enamel.addColorStop(1, '#222340');
    g.beginPath();
    g.arc(0, 0, 9.5, 0, Math.PI * 2);
    g.fillStyle = enamel;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#302641';
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = style.rim;
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 9.5, 3.63, 4.86);
    g.strokeStyle = '#fffde5';
    g.stroke();
    g.fillStyle = '#fffdf0';
    g.fill(new Path2D(style.glyph));
    icons.set(key, canvas);
    return canvas;
}

export function drawEliteBadge(
    g: CanvasRenderingContext2D,
    e: Enemy,
    quiet: boolean,
): void {
    const key = e.affix;
    if (!key || !e.elite || e.boss || !Object.hasOwn(CRESTS, key)) return;
    g.save();
    g.translate(e.x, e.y);
    // 仅在脚边留两片短弧，避免与敌方攻击范围混淆。
    if (!quiet && !e.warning) {
        g.beginPath();
        g.ellipse(0, 16, 32, 11, 0, 0.22, 0.98);
        g.moveTo(-32 * Math.cos(0.98), 16 + 11 * Math.sin(0.98));
        g.ellipse(0, 16, 32, 11, 0, Math.PI - 0.98, Math.PI - 0.22);
        g.lineCap = 'round';
        g.strokeStyle = CRESTS[key].shade;
        g.lineWidth = 3.5;
        g.stroke();
        g.strokeStyle = CRESTS[key].rim;
        g.lineWidth = 2;
        g.stroke();
    }
    g.drawImage(icon(key), -41, -31, 24, 24);
    g.restore();
}
