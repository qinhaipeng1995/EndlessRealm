import type { Enemy } from '../shared/waves.ts';
import { WAVES } from '../configs/waves.ts';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const themes = {
    king: {
        glow: '#ffb13b',
        gem: '#ff4f4a',
        shape: 5,
        title: '震地',
        hint: '跑出大圈',
    },
    elder: {
        glow: '#67ecff',
        gem: '#237efc',
        shape: 6,
        title: '落石',
        hint: '横穿石阵',
    },
    queen: {
        glow: '#ffacff',
        gem: '#b545fc',
        shape: 4,
        title: '星阵',
        hint: '走出星圈',
    },
};
const style = (e: Enemy) =>
    e.kind === 'elder'
        ? themes.elder
        : e.kind === 'queen'
          ? themes.queen
          : themes.king;

function star(g: Pen, x: number, y: number, r: number, n: number) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
        const angle = (i * Math.PI) / n - Math.PI / 2;
        const d = i % 2 ? r * 0.41 : r;
        g.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d);
    }
    g.closePath();
    g.fill();
}
export function drawBossAura(g: Pen, e: Enemy, time: number, lift = 0) {
    const theme = style(e);
    const t = time * 0.001;
    g.save();
    g.translate(e.x, e.y - lift);
    const count = e.enraged ? 8 : 4;
    g.shadowColor = theme.glow;
    g.shadowBlur = 6;
    for (let i = 0; i < count; i++) {
        const a = (TAU * i) / count + t * (e.enraged ? 1.8 : 0.8);
        const x = 52 * Math.cos(a),
            y = 42 * Math.sin(a) - 10;
        const r = 4.8 + Math.cos(t * 4 + i);
        g.fillStyle = theme.gem;
        star(g, x, y, r + 2, theme.shape);
        g.fillStyle = '#fff8d5';
        star(g, x, y, r, theme.shape);
    }
    g.restore();
}

// 轮廓始终标记最终判定半径，内环显示蓄力进度。不可通过色差才能分辨。
export function drawBossWarning(g: Pen, e: Enemy) {
    const mark = e.warning;
    if (!mark) return;
    const progress = 1 - mark.left / mark.total,
        r = mark.radius;
    const disk = (x: number, y: number) => {
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fillStyle = '#ff41283e';
        g.fill();
        g.strokeStyle = '#a41614';
        g.lineWidth = 3;
        g.stroke();
        g.strokeStyle = '#ffe699';
        g.lineWidth = 1;
        g.stroke();
        g.beginPath();
        g.arc(x, y, r * progress, 0, TAU);
        g.fillStyle = '#f8281455';
        g.fill();
        g.strokeStyle = '#fff3d9';
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = '#fff1a0';
        star(g, x, y, 9, style(e).shape);
    };
    g.save();
    disk(mark.x, mark.y);
    for (const p of mark.extras ?? []) disk(p.x, p.y);
    g.restore();
}
export function drawBossHud(g: Pen, enemies: readonly Enemy[]) {
    const e = enemies.find((e) => e.boss && e.hp > 0);
    if (!e) return;
    const theme = style(e),
        spec = WAVES.monsters[e.kind];
    const pct = Math.max(0, Math.min(1, e.hp / e.max));
    const hint = e.warning
        ? theme.title +
          ' · ' +
          theme.hint +
          ' ' +
          (e.warning.left / 1000).toFixed(1) +
          's'
        : '物防 ' + spec.physical + '   元素防 ' + spec.elemental;
    g.save();
    g.translate(195, 117);
    g.fillStyle = '#132e42dd';
    g.strokeStyle = theme.glow;
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(-133, -18, 266, 36, 12);
    g.fill();
    g.stroke();
    g.textAlign = 'left';
    g.font = 'bold 12px system-ui';
    g.fillStyle = theme.glow;
    g.fillText(spec.name + (e.enraged ? ' · 二阶' : ' · 一阶'), -122, -2);
    g.font = 'bold 11px system-ui';
    g.textAlign = 'right';
    g.fillStyle = e.warning ? '#ffdd87' : 'white';
    g.fillText(hint, 122, -2);
    g.fillStyle = '#112131';
    g.beginPath();
    g.roundRect(-122, 4, 205, 7, 4);
    g.fill();
    const fill = g.createLinearGradient(-122, 0, 83, 0);
    fill.addColorStop(0, theme.gem);
    fill.addColorStop(1, theme.glow);
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(-122, 4, 205 * pct, 7, 4);
    g.fill();
    g.fillStyle = 'white';
    g.fillRect(-20, 3, 1.5, 9);
    g.fillText(Math.ceil(pct * 100) + '%', 122, 12);
    g.restore();
}
