import type { Enemy } from '../../shared/waves.ts';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

// 接触时只显示迎敌方向。无敌、格挡及多人取最大伤害均由真实受伤事件反馈。
function touch(g: Pen, angle: number, t: number, quiet: boolean) {
    g.rotate(angle);
    const r = 17 + 21 * t;
    g.beginPath();
    g.arc(0, 0, r, -0.91 + t * 0.3, 0.91 - t * 0.3);
    g.lineWidth = quiet ? 3 : 6;
    g.strokeStyle = '#e4603f';
    g.stroke();
    if (quiet) return;
    g.lineWidth = 2.5;
    g.strokeStyle = '#fff1b6';
    g.stroke();
    g.fillStyle = '#fff9e2';
    for (let i = -1; i <= 1; i++) {
        const a = i * 0.55;
        const d = r + (i ? 7 : 12) * (0.5 + t);
        g.beginPath();
        g.arc(d * Math.cos(a), d * Math.sin(a), 3 - t * 2, 0, TAU);
        g.fill();
    }
}

// 分段冲击波与持续预警的完整圆圈区分。半径仅控制碎光扩散，不能用来提示判定范围。
function impact(
    g: Pen,
    kind: NonNullable<Enemy['strike']>['type'],
    t: number,
    quiet: boolean,
) {
    const star = kind === 'star';
    const heavy = kind === 'slam' || kind === 'fault';
    const dash = kind === 'dash';
    const n = star ? 5 : heavy ? 6 : dash ? 2 : 4;
    const tint = star
        ? '#aa62db'
        : heavy
          ? '#c47834'
          : dash
            ? '#ef6249'
            : '#ed638b';
    const radius = 10 + (heavy ? 37 : 27) * t;
    g.save();
    g.scale(1, heavy || dash ? 0.58 : 0.8);
    g.beginPath();
    for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n - (star ? Math.PI / 2 : 0);
        const start = a - 2 / n;
        g.moveTo(radius * Math.cos(start), radius * Math.sin(start));
        g.arc(0, 0, radius, start, a + 2 / n);
    }
    g.lineWidth = quiet ? 3 : 6;
    g.strokeStyle = tint;
    g.stroke();
    if (!quiet) {
        g.lineWidth = 2;
        g.strokeStyle = '#fff5ce';
        g.stroke();
    }
    g.restore();
    if (quiet) return;
    for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n - (star ? Math.PI / 2 : 0);
        const x = radius * Math.cos(a);
        const y = radius * Math.sin(a) * 0.58 - 17 * t * (1 - t);
        const r = (heavy ? 6 : 4) * (1 - 0.52 * t);
        g.beginPath();
        g.moveTo(x, y - 1.6 * r);
        g.lineTo(x + r, y);
        g.lineTo(x, y + r);
        g.lineTo(x - r, y);
        g.closePath();
        g.fillStyle = '#fff5ce';
        g.fill();
        g.strokeStyle = tint;
        g.lineWidth = 1.5;
        g.stroke();
    }
}

export function drawEnemyStrike(g: Pen, e: Enemy, quiet: boolean): void {
    const event = e.strike;
    if (!event || !(event.left > 0 && event.left <= 240) || e.warning) return;
    const u = 1 - event.left / 240;
    const t = 1 - (1 - u) * (1 - u);
    for (let i = -1; i < (event.extras?.length ?? 0); i++) {
        const target = i < 0 ? event : event.extras![i];
        if (!Number.isFinite(target.x) || !Number.isFinite(target.y)) continue;
        g.save();
        g.translate(target.x, target.y);
        g.globalAlpha *= (quiet ? 0.72 : 1) * Math.min(1, (1 - u) * 1.6);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        if (event.type === 'touch')
            touch(g, Math.atan2(e.y - target.y, e.x - target.x), t, quiet);
        else impact(g, event.type, t, quiet);
        g.restore();
    }
}
