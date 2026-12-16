import type { Enemy } from '../shared/waves.ts';

// 颜色之外用独立几何徽记区分区域，抗性切换时亮蓝菱形代替紫色尖盾。
const marks = [
    ['', ''],
    ['#13db88', 'M-3 4Q-6-4 5-5Q5 4-3 4M-4 5L3-3'],
    ['#b799ff', 'M0-5L4-2V3L0 5L-4 3V-2ZM-2-6H2M0-1V2'],
    ['#51daff', 'M-5 0H5M-3-5L3 5M3-5L-3 5M-2-4L0-3L2-4M-2 4L0 3L2 4'],
    ['#ff9042', 'M0 5Q-6 4-4-3L-2-1L1-6Q8 4 0 5ZM0 4V2'],
    ['#ffe18a', 'M-5-4L-1 0L-5 4M0-4L4 0L0 4'],
    ['#ce81ff', 'M-5-4L0-2L5-4V0L0 5L-5 0Z'],
    ['#62e8ff', 'M-5 0L0-5L5 0L0 5ZM-1 0H1'],
] as const;
const badges = new Map<number, Path2D>();
export function drawVariant(
    g: CanvasRenderingContext2D,
    e: Enemy,
    time: number,
    index: number,
    quiet: boolean,
) {
    const [color, path] = marks[index];
    let badge = badges.get(index);
    if (!badge) {
        badge = new Path2D(path);
        badges.set(index, badge);
    }
    const size = e.elite ? 35 : e.kind === 'sprinter' ? 20 : 26;
    const t = quiet ? 0 : time * 0.002 + e.id;
    g.save();
    g.translate(e.x, e.y);
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineWidth = 2;
    if (!quiet || index >= 6)
        for (let i = 0; i < 2; i++) {
            const a = t + i * Math.PI;
            g.beginPath();
            g.ellipse(0, 0.47 * size, size, 0.39 * size, 0, a, a + 2.1);
            g.stroke();
            g.fillStyle = '#ffffe5';
            g.beginPath();
            g.arc(
                Math.cos(a) * size,
                (0.47 + 0.39 * Math.sin(a)) * size,
                2,
                0,
                Math.PI * 2,
            );
            g.fill();
        }
    g.translate(size * 0.77, -size * 0.65 + 1.2 * Math.sin(t * 1.5));
    g.beginPath();
    g.arc(0, 0, 8, 0, Math.PI * 2);
    g.fillStyle = '#182c43';
    g.fill();
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = 'white';
    if (index === 2 && e.restored) {
        g.beginPath();
        g.moveTo(-3, 0);
        g.lineTo(3, 0);
        g.stroke();
    } else g.stroke(badge);
    g.restore();
}
