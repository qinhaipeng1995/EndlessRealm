import { SKILLS } from '../configs/skills.ts';
import type { Battle } from '../shared/battle.ts';
import * as paint from './skillGrowth.ts';
import { style } from './skillQuality.ts';
type Pen = CanvasRenderingContext2D;
type Stamp = (key: string, size: number) => void;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const keys = ['fire', 'bolt', '', 'moon', '', '', '', '', 'frost'];
function rounded(
    g: Pen,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
) {
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
}

// 只由本次学习成功启动。危险一出现即退回原来的静态提示。
let started = -1,
    active = -1,
    chime = 0;
export function beginShow(b: Battle, message = '') {
    active = SKILLS.fusion.recipes.findIndex((r) =>
        message.startsWith(r.name + ' · 一阶'),
    );
    started = b.timer;
    chime = 0;
}
export function showing(b: Battle, off: boolean) {
    if (active < 0) return false;
    if (
        off ||
        style.lite ||
        b.hp <= 0 ||
        b.shield > 0 ||
        b.warning ||
        b.points ||
        b.timer < started ||
        b.timer - started >= 2200 ||
        b.waves.shots?.length ||
        b.enemies.some((e) => e.warning || e.strike || e.cast)
    )
        active = -1;
    return active >= 0;
}
export function show(
    g: Pen,
    b: Battle,
    stamp: Stamp,
    sound: (key: string) => void,
) {
    if (active < 0) return;
    const {
        name,
        source,
        carrier,
        icon: result,
    } = SKILLS.fusion.recipes[active];
    const parts =
        active === 1 || active === 5
            ? [keys[carrier], keys[source]]
            : [keys[source], keys[carrier]];
    const ms = b.timer - started;
    if (ms >= 220 && chime === 0) {
        sound('accept');
        chime++;
    } else if (ms >= 310 && chime === 1) {
        sound('equip');
        chime++;
    }
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    function tile(key: string, x: number, y: number, size: number, rot = 0) {
        if (size < 1) return;
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        g.beginPath();
        rounded(g, -size / 2, -size / 2, size, size, size * 0.24);
        g.fillStyle = '#092e40';
        g.shadowBlur = 14;
        g.shadowColor = '#f7a31a';
        g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = '#ffdd85';
        g.lineWidth = 4;
        g.stroke();
        g.clip();
        stamp(key, size);
        g.restore();
    }
    const join = ease(clamp(ms / 220)),
        burst = clamp((ms - 180) / 340),
        arrive = ease(clamp((ms - 600) / 200));
    const y = 185;
    if (ms < 235) {
        for (const side of [-1, 1]) {
            const x = 195 + side * 112 * (1 - join);
            const z = y + 65 * (1 - join) - 32 * Math.sin(Math.PI * join);
            g.save();
            g.globalAlpha = clamp((235 - ms) / 40);
            paint.light(g, x, z, 66, '#ffbe45ad');
            for (let j = 1; j <= 4; j++)
                paint.spark(
                    g,
                    x + side * j * 13 * join,
                    z + j * 4,
                    8 - j,
                    '#fff6a3',
                );
            tile(
                parts[side < 0 ? 0 : 1],
                x,
                z,
                59 - join * 18,
                side * (1 - join) * 0.2,
            );
            g.restore();
        }
    }
    if (ms >= 180 && ms < 580) {
        g.save();
        g.globalAlpha = Math.sin(Math.PI * Math.sqrt(burst));
        paint.light(g, 195, y, 134, '#ffc113fd');
        paint.light(g, 195, y, 85, '#fffce4fe');
        for (let j = 0; j < 24; j++) {
            const angle = (j * Math.PI) / 12;
            const r = (60 + ((j * 37) % 73)) * Math.sqrt(burst);
            const x = 195 + Math.cos(angle) * r * 1.23,
                z = y + Math.sin(angle) * r * 0.72;
            paint.spark(
                g,
                x,
                z,
                ((j % 3) + 1) * 4,
                j % 2 ? '#fffacc' : '#ffd11a',
            );
        }
        g.strokeStyle = '#fff1a9';
        g.lineWidth = 2.2;
        g.beginPath();
        g.save();
        g.translate(195, y);
        g.scale(1, 88 / 143);
        g.arc(0, 0, Math.sqrt(burst) * 143, 0, Math.PI * 2);
        g.restore();
        g.stroke();
        g.restore();
    }
    if (ms >= 220) {
        const p = clamp((ms - 220) / 135),
            scale = 1 - Math.pow(1 - p, 3) * Math.cos(p * 6.28);
        const fade = 1 - ease(clamp((ms - 568) / 90));
        g.save();
        g.globalAlpha = clamp((ms - 260) / 70) * fade;
        const fill = gradText(g);
        paint.text(g, 195, 265 + 8 * (1 - p), name, 34, fill, '#653312');
        paint.text(g, 195, 295, '合并成功  ·  一阶', 16, '#fff9d7', '#21403b');
        for (let i = 0; i < 5; i++) {
            const t = ms / 480 + i * 2.4;
            paint.spark(g, 195 + Math.cos(t) * 83, y + Math.sin(t) * 49, 6 + i);
        }
        g.restore();
        if (arrive > 0.56) {
            g.save();
            g.globalAlpha = (arrive - 0.56) / 0.44;
            g.fillStyle = '#0b3a41ed';
            g.beginPath();
            rounded(g, 134, 574, 229, 69, 20);
            g.fill();
            paint.text(g, 220, 600, name + ' · 一阶', 16, '#ffeb99', '#0d3b44');
            paint.text(g, 220, 624, '已合并', 13, '#ffffff', '#0d3b44');
            g.restore();
        }
        const px = 195 + 131 * arrive + 51 * Math.sin(arrive * Math.PI);
        const py = y + 423 * arrive;
        paint.light(g, px, py, 77 - 33 * arrive, '#ffd76ab5');
        tile(result, px, py, (84 - 38 * arrive) * scale);
    }
    g.restore();
}
function gradText(g: Pen) {
    const c = g.createLinearGradient(0, 247, 0, 283);
    c.addColorStop(0, '#fffde0');
    c.addColorStop(0.45, '#fff59d');
    c.addColorStop(1, '#ffac19');
    return c;
}
