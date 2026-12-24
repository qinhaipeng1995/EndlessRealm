import type { Effect } from '../../shared/battle.ts';
import { heavyHit } from './combatPulse.ts';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const LIFE_MS = 480;

// 四角星的小弧面与果冻、星灵保持一致。路径直接使用局部坐标。
function glint(g: Pen, x: number, y: number, size: number) {
    const w = size * 0.72;
    g.beginPath();
    g.moveTo(x, y - size);
    g.quadraticCurveTo(x, y, x + w, y);
    g.quadraticCurveTo(x, y, x, y + size);
    g.quadraticCurveTo(x, y, x - w, y);
    g.quadraticCurveTo(x, y, x, y - size);
    g.fill();
}

function spark(g: Pen, f: Effect, elemental: boolean, quiet: boolean) {
    const t = f.time / (quiet ? 100 : 165);
    if (t >= 1) return;
    const size = (quiet ? 11 : 16) * (1 - t * t);
    g.save();
    // 近身命中在来袭侧亮起，避开果冻的眼睛与嘴。只移动火花，不移动数值。
    if (!elemental) {
        g.rotate(f.angle);
        g.translate(-14, 0);
    }
    g.globalAlpha = 1 - t * t;
    if (!quiet && typeof g.createRadialGradient === 'function') {
        const r = 1.65 * size;
        const flash = g.createRadialGradient(0, 0, 0, 0, 0, r);
        flash.addColorStop(0, '#fffffa');
        flash.addColorStop(0.35, elemental ? '#a3efff' : '#affff3');
        flash.addColorStop(1, 'rgba(67,255,249,0)');
        g.globalAlpha = (1 - t) * 0.72;
        g.fillStyle = flash;
        g.fillRect(-r, -r, 2 * r, 2 * r);
        g.globalAlpha = 1 - t * t;
    }
    g.fillStyle = elemental ? '#70ecff' : '#ffc657';
    if (elemental) {
        glint(g, 0, 0, size);
        if (!quiet) {
            const d = 8 + t * 12;
            glint(g, -d, -d * 0.42, size * 0.42);
            glint(g, d, d * 0.42, size * 0.42);
        }
    } else {
        // 向接触面两侧迸开的碎光，末端收尖。
        const x = 3 + 12 * t;
        g.beginPath();
        for (let i = -1; i <= 1; i += 2) {
            g.moveTo(1, i * x);
            g.lineTo(size * 0.65, i * (x + size * 0.84));
            g.lineTo(-1, i * (x + size * 0.34));
            g.closePath();
            if (!quiet) {
                g.moveTo(-x, i * 2);
                g.lineTo(-x - size, i * size * 0.84);
                g.lineTo(-x, i * (2 + size * 0.32));
                g.closePath();
            }
        }
        g.fill();
    }
    g.fillStyle = '#fffef4';
    glint(g, 0, 0, size * (quiet ? 0.65 : 0.94));
    g.restore();
}

function burst(g: Pen, f: Effect, quiet: boolean, t: number) {
    const boss = f.amount >= 3;
    const scale = boss ? 1.65 : f.amount > 1 ? 1.3 : 1;
    const count = quiet ? 0 : boss ? 14 : 8;
    const spread = Math.sqrt(t);
    const radius = (4 + spread * 32) * scale;
    const gravity = 64 * t * t - 46 * t;
    const size = (quiet ? 3 : 4) * (1 - t * 0.72) * scale;
    const tint = f.channel === 'elemental' ? '#6bedff' : '#ffb532';
    g.globalAlpha = Math.min(1, (1 - t) * 2.2);
    if(boss&&!quiet&&f.time<120){
        g.strokeStyle='#fff5a4';g.lineWidth=7*(1-f.time/120);g.beginPath();
        g.arc(0,0,44+f.time*.42,0,TAU);g.stroke();
    }
    if (!quiet && t < 0.42) {
        g.lineWidth = 3 * (1 - t / 0.42);
        g.strokeStyle = '#fff8c7';
        g.beginPath();
        g.arc(0, 0, radius, 0, TAU);
        g.stroke();
    }
    for (let i = 0; i < count; i++) {
        const a = f.angle + (TAU * i) / count + (i % 2 ? t : -t) * 0.42;
        const d = radius * (0.68 + 0.18 * (i % 3));
        const x = d * Math.cos(a) + 14 * spread * Math.cos(f.angle);
        const y = d * Math.sin(a) * 0.78 + gravity;
        if (i % 2) {
            g.fillStyle = '#fffde1';
            glint(g, x, y, size * 1.55);
        } else {
            g.fillStyle = tint;
            g.beginPath();
            if (!quiet && typeof g.ellipse === 'function')
                g.ellipse(x, y, size * (1.7 - t * 0.7), size, a, 0, TAU);
            else g.arc(x, y, size, 0, TAU);
            g.fill();
            if (!quiet) {
                g.fillStyle = '#fffceb';
                g.beginPath();
                g.arc(x - size * 0.3, y - size * 0.35, size * 0.36, 0, TAU);
                g.fill();
            }
        }
    }
}

// 调用方先用 EffectBudget 去重并将原点平移到命中点，再负责恢复画布状态。
export function drawImpact(g: Pen, f: Effect, quiet: boolean, power = Infinity, label = true, rise = 0, viewer?: { x: number; y: number }): void {
    const t = f.time / LIFE_MS;
    if (t < 0 || t >= 1) return;
    if (f.kind === 'burst') return burst(g, f, quiet, t);
    if (f.kind !== 'hit') return;
    const elemental = f.channel === 'elemental';
    const fusion=(f.sourceSkill??0)>=10;
    const heavy = !f.hits&&(heavyHit(f, power)||f.stage===3||fusion);
    if (heavy && !quiet && f.time < 210 && typeof g.stroke === 'function') {
        const u = f.time / 210;
        g.save();
        g.rotate(f.angle);
        g.globalAlpha = 1 - u;
        g.strokeStyle = elemental ? '#9efaff' : '#ffcc52';
        g.fillStyle = '#fffbd8';
        g.lineWidth = 5 - 4 * u;
        for (let i = 0; i < 3; i++) {
            g.rotate(TAU / 3);
            g.beginPath();
            g.arc(0, 0, 14 + 21 * Math.sqrt(u), 0, 1.28);
            g.stroke();
            glint(g, 18 + 22 * u, 0, 7 * (1 - u));
        }
        g.restore();
    }
    if (!viewer || Math.abs(f.x - viewer.x) >= 35 || f.y < viewer.y - 70 || f.y > viewer.y + 4)
        spark(g, f, elemental, quiet);
    if (!label) return;
    const weak = f.matchup === 'weak';
    const resist = f.matchup === 'resist';
    const text = (fusion?'合招 ':f.stage===3?'终结 ':'')+(weak ? '弱' : resist ? '抗' : '') + f.amount+(f.hits?' ×'+f.hits:'');
    // 基线和去重预算共用 16 毫秒上浮 1 像素的速度，避免字串交叉。
    let y = -45 - f.time / 16 - rise;
    if (viewer && Math.abs(f.x - viewer.x) < (f.hits ? 62 : 46) &&
        f.y + y > viewer.y - 71 && f.y + y < viewer.y + 3) {
        if (quiet && !rise && f.stage !== 3 && (f.sourceSkill ?? 0) < 10) return;
        y = viewer.y - f.y - 78;
    }
    g.globalAlpha = Math.min(1, (1 - t) * 2.8);
    g.lineJoin = 'round';
    g.lineWidth = 3;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = quiet || resist ? 'bold 13px sans-serif' : 'bold 15px sans-serif';
    if (heavy && !quiet) g.font = f.time < 110 ? '900 21px sans-serif' : '900 17px sans-serif';
    g.strokeStyle = elemental ? '#252659' : '#263345';
    g.fillStyle = fusion?'#97f4ff':heavy
        ? '#ffeb78'
        : resist
          ? '#d1def0'
          : elemental
            ? '#9ffaff'
            : '#fff';
    g.strokeText(text, 0, y, f.hits||fusion||f.stage===3?80:40);
    g.fillText(text, 0, y, f.hits||fusion||f.stage===3?80:40);
}
