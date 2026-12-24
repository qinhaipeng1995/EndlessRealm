import type { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';

type Pen = CanvasRenderingContext2D;
type Sheet = HTMLImageElement;
const tau = 2 * Math.PI;
const { cos, sin, min, max } = Math;
const clamp = (t: number) => min(1, max(0, t));

// All samples are derived from battle time, including rejoin and slowed practice.
// The only mutable state here belongs to the caller's canvas.
export function openingArray(b: Battle) {
    return b.job === '御剑使' && b.awakened > RULES.rageTime - (1040 + 7 * 32);
}

function glow(g: Pen, sheet: Sheet, index: number, x: number, y: number, size: number) {
    g.drawImage(sheet, 186 + index * 65, 176, 64, 64, x - size / 2, y - size / 2, size, size);
}

function glint(g: Pen, x: number, y: number, d: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y - d);
    const a = 0.12 * d,
        w = 0.77 * d;
    g.quadraticCurveTo(x + a, y - a, x + w, y);
    g.quadraticCurveTo(x + a, y + a, x, y + d);
    g.quadraticCurveTo(x - a, y + a, x - w, y);
    g.quadraticCurveTo(x - a, y - a, x, y - d);
    g.fill();
}

function embers(g: Pen, sheet: Sheet, ms: number, front: boolean) {
    for (let i = 0; i < 18; i++) {
        const u = (ms - 160 - (i % 3) * 47) / 870;
        if (u <= 0 || u >= 1) continue;
        const a = (tau * i) / 18 + u * 0.38;
        if (cos(a) > 0.5 !== front) continue;
        const r = 32 + 103 * u,
            height = (48 + (i % 4) * 11) * 3.2;
        const x = r * sin(a),
            y = 26.7 + r * cos(a) * 0.6 - height * u * (1 - u);
        const v = max(0, u - 0.155),
            q = 32 + 103 * v,
            prev = (tau * i) / 18 + v * 0.38;
        const d = 6.3 * (1 - u);
        g.beginPath();
        g.moveTo(q * sin(prev), 26.7 + q * cos(prev) * 0.6 - height * v * (1 - v));
        g.lineTo(x, y);
        g.lineWidth = d * 1.45;
        g.strokeStyle = i % 2 ? '#ff5229ae' : '#ffad19b8';
        g.stroke();
        g.lineWidth = d * 0.43;
        g.strokeStyle = '#fff0a9';
        g.stroke();
        glow(g, sheet, 0, x, y, 8 * d);
        g.drawImage(sheet, 374, 0, 136, 146, x - 1.75 * d, y - 3.5 * d, 3.5 * d, 4.9 * d);
        glint(g, x, y, 1.4 * d, '#fffbd7');
    }
}

function blades(g: Pen, sheet: Sheet, ms: number, front: boolean) {
    for (let i = 0; i < 8; i++) {
        const u = (ms - i * 32) / 1040;
        if (u <= 0 || u >= 1) continue;
        const f = clamp((u - 0.58) / 0.42) ** 2;
        const a = (i * tau) / 8 + 1.3 * min(1, u * 1.8),
            r = 72 + 135 * f;
        const x = r * sin(a),
            y = 26.7 + 0.6 * r * cos(a) - 0.8 * (14 + 60 * sin(Math.PI * u));
        // Far blades lift behind the ponytail. A blade is drawn on exactly one pass.
        if (y >= -42 !== front) continue;
        const h = 50 * min(1, u * 6, (1 - u) * 5);
        g.save();
        g.translate(x, y);
        g.rotate(Math.atan2(sin(a), -0.6 * cos(a)) * (0.28 + f * 0.85));
        glow(g, sheet, 1, 0, 1, 1.36 * h);
        g.fillStyle = '#e2fffa90';
        g.beginPath();
        g.moveTo(-h * 0.08, 5);
        g.lineTo(0, 23 + 39 * f);
        g.lineTo(h * 0.08, 5);
        g.fill();
        g.drawImage(sheet, 0, 160, 36, 96, -0.21 * h, -h / 2, 0.42 * h, h);
        glint(g, 0, -0.44 * h, 0.105 * h, '#f7fff1');
        g.restore();
    }
}

function meteors(g: Pen, sheet: Sheet, ms: number) {
    for (let i = 0; i < 6; i++) {
        const u = (ms - i * 126) / 730;
        if (u <= 0 || u >= 1) continue;
        const a = i * 2.4,
            height = 216 * (1 - u * u);
        const x = cos(a) * 103 + height * 0.32,
            y = 26.7 + sin(a) * 72 - height * 0.8;
        const scale = Math.sqrt(min(1, u * 6, (1 - u) * 9));
        // Leave the backpack clear without moving the head or changing its arrival.
        const len = x > 110 ? min(103 * scale, max(20, (y + 207) * 1.15)) : 103 * scale;
        g.save();
        g.translate(x, y);
        g.rotate(0.38);
        glow(g, sheet, 0, 0, 0, 53 * scale);
        g.drawImage(sheet, 40, 160, 41, 96, -15 * scale, 16 * scale - len, 30 * scale, len);
        glint(g, -4 * scale, -3 * scale, 8 * scale, '#fffde6');
        g.restore();
    }
}

export function castLayer(g: Pen, b: Battle, sheet: Sheet, front: boolean) {
    const ms = RULES.rageTime - b.awakened;
    if (!b.hp || ms < 0 || ms >= 1450) return;
    const job = b.job;
    g.save();
    g.translate(b.player.x, b.player.y);
    if (!front && ms < 1250) {
        const t = ms / 1250,
            r = 32 + 113 * (1 - (1 - t) ** 3);
        const color =
            job === '血怒战士'
                ? '#ff8236'
                : job === '御剑使'
                  ? '#4effe2'
                  : job === '元素术士'
                    ? '#5fbfff'
                    : '#d594ff';
        const light = g.createRadialGradient(0, 0, 0, 0, 0, r);
        light.addColorStop(0, '#fffce5b4');
        light.addColorStop(0.71, color + '58');
        light.addColorStop(0.9, color + 'd6');
        light.addColorStop(1, color + '00');
        g.save();
        g.globalAlpha *= min(1, t * 7) * (1 - t);
        g.translate(0, 15);
        g.scale(1, 0.65);
        g.fillStyle = light;
        g.fillRect(-r, -r, 2 * r, 2 * r);
        g.beginPath();
        g.arc(0, 0, r * 0.89, 0, tau);
        g.strokeStyle = '#fffde8b8';
        g.lineWidth = 1.75;
        g.stroke();
        g.restore();
    }
    if (job === '血怒战士') embers(g, sheet, ms, front);
    else if (job === '御剑使') blades(g, sheet, ms, front);
    else if (front && job === '元素术士') meteors(g, sheet, ms);
    g.restore();
}

export function starBeasts(g: Pen, b: Battle, sheet: Sheet, quiet: boolean) {
    if (!b.hp) return;
    const wing = b.ranks[2] >= RULES.evolution;
    const active = b.awakened > 0 && !quiet;
    for (let i = 0; i < b.pets; i++) {
        const p = b.petAt(i);
        const depth = sin(b.timer / 520 + (i * tau) / b.pets);
        // Taper the far side of the orbit, leaving the projectile origin at petAt.
        const far = clamp((-depth - 0.6) * 2.5);
        const w = (wing ? 46 : 31) * (quiet ? 0.72 : 1 + 0.045 * depth - 0.2 * far);
        const h = (w * 154) / (wing ? 214 : 152);
        g.save();
        g.translate(p.x, p.y);
        if (active) {
            glow(g, sheet, 4, 0, 0, 56);
            const u = (RULES.rageTime - b.awakened - i * 110) / 1050;
            if (u > 0 && u < 1) {
                const r = 18 + 26 * u,
                    d = sin(Math.PI * u) * 5,
                    alpha = g.globalAlpha;
                for (let k = 0; k < 8; k++) {
                    const a = (k * tau) / 8 + 1.4 * u,
                        x = r * cos(a),
                        y = 0.8 * r * sin(a);
                    // Only fade the gleam passing over the face, never the beast itself.
                    const dx = x + p.x - b.player.x,
                        dy = y + p.y - b.player.y + 21;
                    g.globalAlpha = alpha * clamp((dx * dx + dy * dy - 400) / 730);
                    glow(g, sheet, k % 2 ? 4 : 3, x, y, 3.2 * d);
                    glint(g, x, y, d, k % 2 ? '#ffea63' : '#b675ff');
                    glint(g, x, y, 0.4 * d, '#fffede');
                    g.globalAlpha = alpha;
                }
            }
        }
        if (!quiet) g.rotate(sin(b.timer / 230 + i * 2) * 0.13);
        g.drawImage(sheet, wing ? 156 : 0, 0, wing ? 214 : 152, 154, -w / 2, -h / 2, w, h);
        g.restore();
    }
}
