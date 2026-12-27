import type { Battle } from '../shared/battle.ts';
import { createScene } from './scene.ts';
import { awakeLight, bladeLight } from './careerAwake.ts';
import { drawChainArt } from './mini/chainArt.ts';
import { drawElementRing } from './mini/elementRings.ts';
import { EffectBudget } from './feedback.ts';
import { drawBossWarning } from './boss.ts';

const STILL = { x: 0, y: 0 };
const budget = new EffectBudget();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stages = new Map<boolean, ReturnType<typeof stage>>();

function stage(mage: boolean) {
    const canvas = document.createElement('canvas');
    const render = createScene(canvas, mage, true);
    if (!render) return null;
    const context = canvas.getContext('webgl2')!;
    return { canvas, render, context };
}

// 只在独立试炼中使用。两个模型各持有一个上下文，来回切换不重新建模。
export function drawStage(
    g: CanvasRenderingContext2D,
    b: Battle,
    meadow: HTMLImageElement,
    input = STILL,
) {
    const key = b.isMage;
    if (!stages.get(key)) stages.set(key, stage(key));
    const view = stages.get(key);
    if (!view || view.context.isContextLost()) return false;
    const offset = view.render(b, input, b.timer);
    const p = b.player;
    g.save();
    g.translate(195 - p.x, 345 - p.y);
    g.drawImage(meadow, -17 + p.x - 195, -19 + p.y - 345, 424, 730);
    const quiet =
        reduced.matches ||
        b.enemies.length > 24 ||
        b.enemies.some((e) => !!e.warning);
    awakeLight(g, b, quiet);
    for (const e of b.enemies) if (e.warning) drawBossWarning(g, e);
    for (const f of b.effects) {
        const k = f.kind;
        if (k === 'hit' || k === 'burst') continue;
        if (
            quiet &&
            (k === 'ring' ||
                k === 'ice' ||
                k === 'moon' ||
                k === 'bolt' ||
                k === 'pet')
        )
            continue;
        g.save();
        g.translate(f.x, f.y);
        const u = Math.min(1, f.time / 480);
        g.globalAlpha = 1 - u;
        if (k === 'arc' && !quiet) bladeLight(g, f);
        if (k === 'ice' || k === 'ring') drawElementRing(g, b, f, true);
        if (k === 'bolt' || k === 'moon') drawChainArt(g, b, f, true);
        const end = f.path?.[0];
        if ((k === 'star' || k === 'pet') && end && f.time < 220) {
            const a = f.time / 220;
            const ox = k === 'star' ? (offset?.x ?? 0) : 0;
            const oy = k === 'star' ? (offset?.y ?? 0) : 0;
            const dx = end.x - f.x - ox,
                dy = end.y - f.y - oy;
            const t = Math.min(1, a * 1.8);
            const tint = k === 'pet' ? '#ffcf69' : '#84f3ff';
            g.globalAlpha = 1 - a * a;
            g.lineCap = 'round';
            g.strokeStyle = tint;
            g.lineWidth = 3;
            g.beginPath();
            const behind =
                k === 'star' && (end.x - f.x) * (f.castFacing ?? b.facing) < 0;
            const bend = behind ? 89 : 13;
            const height = (v: number) => oy + dy * v - 4 * bend * v * (1 - v);
            g.moveTo(ox + dx * a, height(a));
            g.quadraticCurveTo(
                ox + (dx * (a + t)) / 2,
                height(a) + ((t - a) * (dy - 4 * bend * (1 - 2 * a))) / 2,
                ox + dx * t,
                height(t),
            );
            g.stroke();
            g.fillStyle = '#ffffee';
            g.shadowBlur = 10;
            g.shadowColor = tint;
            g.beginPath();
            g.arc(ox + dx * t, height(t), 5 * (1 - a), 0, Math.PI * 2);
            g.fill();
        }
        g.restore();
    }
    g.drawImage(view.canvas, p.x - 195, p.y - 345, 390, 693);
    budget.begin(quiet);
    let labels = quiet ? 1 : 2;
    for (let i = b.effects.length - 1; i >= 0; i--) {
        const f = b.effects[i];
        if (f.kind !== 'hit' || f.time > 365 || !budget.allow(f)) continue;
        g.save();
        g.translate(f.x, f.y);
        if (!quiet && f.time < 130) {
            g.save();
            const k = 1 - f.time / 130;
            g.rotate(f.angle);
            g.translate(-18, 0);
            g.fillStyle = '#fffff3';
            g.shadowColor = f.channel === 'elemental' ? '#8ddfff' : '#7affde';
            g.shadowBlur = 12;
            g.beginPath();
            for (let j = 0; j < 12; j++) {
                const a = (j * Math.PI) / 6;
                const r = (j % 2 ? 4 : j % 4 ? 10 : 15) * Math.sqrt(k);
                g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            g.fill();
            g.restore();
        }
        g.globalAlpha = Math.min(1, (365 - f.time) / 120);
        g.font = 'bold 16px sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 2.4;
        g.strokeStyle = 'rgba(54,72,42,0.48)';
        g.fillStyle = '#fffef7';
        const y = -28 - f.time * 0.05;
        g.strokeText(String(f.amount), 0, y);
        g.fillText(String(f.amount), 0, y);
        g.restore();
        if (--labels === 0) break;
    }
    for (const e of b.enemies) {
        const w = e.warning;
        if (!w) continue;
        g.beginPath();
        g.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        g.lineWidth = 3.5;
        g.strokeStyle = '#b13a24';
        g.stroke();
        g.lineWidth = 2;
        g.strokeStyle = '#fff6af';
        g.beginPath();
        g.arc(
            w.x,
            w.y,
            w.radius,
            -Math.PI / 2,
            Math.PI * 2 * (1 - w.left / w.total) - Math.PI / 2,
        );
        g.stroke();
    }
    g.restore();
    return true;
}
