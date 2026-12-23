import type { Battle } from '../shared/battle.ts';

const DURATION = 150;
const SIDE_WIDTH = 0.12;
const SIDE_RADIUS_Y = 0.18;

// 本人扣血才有 hurt，命中敌人的 hit 和队友动作不参与。
export function hurtAge(b: Battle) {
    for (let i = b.effects.length - 1; i >= 0; i--) {
        const f = b.effects[i];
        if (f.kind === 'hurt' && f.amount > 0 && f.time >= 0 && f.time < DURATION)
            return f.time;
    }
    return Infinity;
}

export function flashStrength(ms: number) {
    if (!(ms > 0 && ms < DURATION)) return 0;
    if (ms < 30) return ms / 30;
    if (ms < 110) return 1 - ((ms - 30) * 0.75) / 80;
    return (DURATION - ms) / 160;
}

type Pen = CanvasRenderingContext2D;

// 只在首次受击和视口变化时创建渐变。四角仅填小片，避免整屏半透明覆盖。
function brushes(g: Pen, w: number, h: number) {
    const width = Math.min(w, h);
    const edge = width * 0.02;
    const radius = width * 0.095;
    const bands = [];
    for (const x of [0, w]) {
        for (const y of [0, h]) {
            const dx = x ? -1 : 1;
            const dy = y ? -1 : 1;
            const glow = typeof g.createRadialGradient === 'function'
                ? g.createRadialGradient(x, y, 0, x, y, radius)
                : g.createLinearGradient(x, y, x + dx * radius / 2, y + dy * radius / 2);
            glow.addColorStop(0, 'rgba(255,85,80,0.44)');
            glow.addColorStop(0.55, 'rgba(255,85,80,0.19)');
            glow.addColorStop(1, 'rgba(255,85,80,0)');
            bands.push({ glow, x: x ? w - radius : 0, y: y ? h - radius : 0, w: radius, h: radius });
        }
    }
    for (const side of [false, true]) {
        const x = side ? w : 0;
        const y = side ? h : 0;
        const d = side ? -edge : edge;
        const vertical = g.createLinearGradient(x, 0, x + d, 0);
        const horizontal = g.createLinearGradient(0, y, 0, y + d);
        for (const glow of [vertical, horizontal]) {
            glow.addColorStop(0, 'rgba(255,72,68,0.09)');
            glow.addColorStop(1, 'rgba(255,72,68,0)');
        }
        bands.push({ glow: vertical, x: side ? w - edge : 0, y: 0, w: edge, h });
        bands.push({ glow: horizontal, x: 0, y: side ? h - edge : 0, w, h: edge });
    }
    // 两侧共享单位渐变，绘制时拉成半个椭圆。色标与 HF01 R3 点播页一致。
    const radial = typeof g.createRadialGradient === 'function';
    const side = radial
        ? g.createRadialGradient(0, 0, 0, 0, 0, 1)
        : g.createLinearGradient(0, 0, 1, 0);
    side.addColorStop(0, 'rgba(255,37,32,0.9294)');
    side.addColorStop(0.24, 'rgba(255,48,43,0.6706)');
    side.addColorStop(0.55, 'rgba(255,55,60,0.3137)');
    side.addColorStop(1, 'rgba(255,65,68,0)');
    return { w, h, bands, side, radial };
}

const cache = new WeakMap<Pen, ReturnType<typeof brushes>>();

export function drawHurtFlash(
    g: Pen, b: Battle, w: number, h: number,
    onlineAge?: number, x = 0, y = 0,
) {
    if (b.hp <= 0 || b.shield > 0 || !(w > 0 && h > 0)) return;
    const strength = flashStrength(onlineAge ?? hurtAge(b));
    if (!strength || typeof g.createLinearGradient !== 'function') return;
    g.save();
    g.translate(x, y);
    let set = cache.get(g);
    if (!set || set.w !== w || set.h !== h) {
        set = brushes(g, w, h);
        cache.set(g, set);
    }
    g.globalAlpha *= strength;
    for (const band of set.bands) {
        g.fillStyle = band.glow;
        g.fillRect(band.x, band.y, band.w, band.h);
    }
    g.translate(0, h / 2);
    g.scale(w * SIDE_WIDTH, h * SIDE_RADIUS_Y);
    g.fillStyle = set.side;
    const alpha = g.globalAlpha;
    for (let i = 0; i < 2; i++) {
        if (i === 1) {
            g.translate(1 / SIDE_WIDTH, 0);
            g.scale(-1, 1);
        }
        if (set.radial) g.fillRect(0, -1, 1, 2);
        else {
            // 缺少径向渐变的宿主以横条近似，越靠上下端越窄、越淡。
            for (let row = -10; row < 10; row++) {
                const t = (row + 0.5) / 10;
                g.globalAlpha = alpha * (1 - Math.abs(t));
                g.fillRect(0, row / 10, Math.sqrt(1 - t * t), 0.1);
            }
        }
    }
    g.restore();
}
