import { CONTACT } from '../configs/contact.ts';
import { body } from '../shared/contact.ts';
import type { Battle } from '../shared/battle.ts';
import type { Enemy } from '../shared/waves.ts';
type Pen = CanvasRenderingContext2D;
const TAU = 2 * Math.PI;
function line(g: Pen, color: string, width: number) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
}
function fill(g: Pen, color: string) {
    g.fillStyle = color;
    g.fill();
}
function disk(g: Pen, x: number, y: number, r: number) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
}
function spark(g: Pen, x: number, y: number, r: number) {
    g.beginPath();
    for (let j = 0; j < 8; j++) {
        const d = j % 2 ? r * 0.36 : r;
        g.lineTo(
            x + Math.cos((j * Math.PI) / 4) * d,
            y + Math.sin((j * Math.PI) / 4) * d,
        );
    }
    g.closePath();
    line(g, '#b55b12', 2);
    fill(g, '#fff8a1');
}
// 只在地面层绘制，半径和扇角直接复用结算值。
export function contactGround(g: Pen, b: Battle) {
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    for (const e of b.enemies) {
        if (!e.swing || e.hp <= 0) continue;
        const s = e.swing,
            a = s.angle,
            r = body(e) + CONTACT.hero + CONTACT.reach;
        const start = a - CONTACT.halfArc,
            end = a + CONTACT.halfArc;
        g.beginPath();
        g.moveTo(e.x, e.y);
        g.arc(e.x, e.y, r, start, end);
        g.closePath();
        fill(g, 'rgba(255,179,25,0.43)');
        line(g, '#b86119', 2.5);
        line(g, '#ffec81', 1.4);
        g.beginPath();
        g.arc(e.x, e.y, r, start, end);
        line(g, '#ffbf27', 4);
        line(g, s.left <= 100 ? '#fff' : '#fff393', 2);
    }
    g.restore();
}
// 普通震地与冲锋；首领和词缀仍用专属图形。
export function danger(g: Pen, e: Enemy) {
    const w = e.warning;
    if (
        !w ||
        e.boss ||
        e.affix ||
        w.extras ||
        (w.type !== 'dash' && w.type !== 'slam')
    )
        return false;
    const r = w.radius,
        t = Math.min(1, 1 - w.left / w.total);
    g.save();
    g.translate(w.x, w.y);
    g.lineJoin = 'round';
    if (w.type === 'dash') {
        const d = Math.hypot(e.y - w.y, e.x - w.x);
        g.save();
        g.rotate(Math.atan2(w.y - e.y, w.x - e.x));
        g.beginPath();
        for (let x = -d + 14; x < -r - 2; x += 10) {
            g.moveTo(x, 0);
            g.lineTo(Math.min(-r, x + 5), 0);
        }
        line(g, '#c63121', 2.5);
        for (let x = -r - 8; x > -d + 12; x -= 30) {
            g.beginPath();
            g.moveTo(x - 5, -4);
            g.lineTo(x, 0);
            g.lineTo(x - 5, 4);
            line(g, '#fff1af', 5);
            line(g, '#de331f', 2.6);
        }
        g.restore();
    }
    disk(g, 0, 0, r);
    fill(g, '#ff4a3044');
    line(g, '#b82320', 3);
    line(g, '#ff8b60', 1);
    disk(g, 0, 0, r * t);
    fill(g, '#fa271e40');
    g.beginPath();
    g.arc(0, 0, r - 2, -Math.PI / 2, -Math.PI / 2 + t * TAU);
    line(g, w.left < 200 ? '#ffffff' : '#ffe6af', 2);
    for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.moveTo(-5, r);
        g.lineTo(0, r - 7);
        g.lineTo(5, r);
        g.closePath();
        fill(g, '#ffeed4');
        line(g, '#d73126', 1.7);
    }
    g.restore();
    return true;
}
export function compression(e: Enemy) {
    return e.stun
        ? 0.17
        : e.swing
          ? 0.1
          : e.warning && !e.boss && (e.kind === 'shell' || e.kind === 'ram')
            ? 0.09
            : 0;
}
// 图集局部坐标，甲缝只落在背甲上，避免覆盖蓝色面部。
export function gild(g: Pen, e: Enemy, w: number, lite: boolean) {
    if (!e.warning || e.variant || e.boss) return;
    g.save();
    g.scale(w / 57, w / 57);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (e.kind === 'shell') {
        g.beginPath();
        g.moveTo(-4, -7);
        g.lineTo(1, -14);
        g.lineTo(10, -13);
        g.lineTo(13, -6);
        g.lineTo(8, 0);
        g.lineTo(0, -1);
        g.lineTo(-4, -7);
        g.moveTo(1, -14);
        g.lineTo(-2, -20);
        g.moveTo(10, -13);
        g.lineTo(15, -17);
        g.moveTo(13, -6);
        g.lineTo(20, -5);
        g.moveTo(8, 0);
        g.lineTo(9, 6);
        g.moveTo(-4, -7);
        g.lineTo(-10, -9);
        g.moveTo(-13, -13);
        g.quadraticCurveTo(-4, -26, 11, -20);
        g.quadraticCurveTo(20, -16, 21, -6);
    } else if (e.kind === 'ram') {
        g.beginPath();
        for (const x of [-13, 12]) {
            g.moveTo(x - 7, -11);
            g.quadraticCurveTo(x - 6, -23, x + 3, -18);
            g.quadraticCurveTo(x + 10, -14, x + 5, -8);
        }
    } else {
        g.beginPath();
        g.moveTo(-15, -13);
        g.lineTo(-10, -18);
        g.moveTo(10, -18);
        g.lineTo(15, -13);
    }
    if (!lite) line(g, '#f78017a0', 4);
    line(g, '#ffb526', 2.3);
    line(g, '#fff4ac', 1.05);
    if (!lite) {
        const t = ((e.warning.total - e.warning.left) % 300) / 300;
        for (let i = -1; i <= 1; i += 2) {
            g.beginPath();
            g.moveTo(i * 21, -10);
            g.lineTo(i * (24 + t * 4), -14 - 6 * t);
            line(g, '#ffb127', 3);
            line(g, '#fff7be', 1.4);
        }
        if (e.flash) spark(g, -16, -12, 5);
    }
    g.restore();
}
function wound(g: Pen, e: Enemy, x: number, y: number, full: boolean) {
    const ws = e.wounds!;
    const time = full
        ? Math.min(...ws.map((w) => w.left + (w.ticks - 1) * CONTACT.period))
        : 0;
    const s = full
        ? '×' + ws.length + ' ' + (time / 1000).toFixed(1) + '秒'
        : String(ws.length);
    const w = g.measureText(s).width + 16;
    x -= w / 2;
    g.beginPath();
    g.arc(x, y, 8, Math.PI / 2, Math.PI * 1.5);
    g.arc(x + w, y, 8, -Math.PI / 2, Math.PI / 2);
    g.closePath();
    line(g, '#fff1d7', 2);
    fill(g, '#801c2a');
    g.beginPath();
    g.moveTo(x + 3, y - 6);
    g.lineTo(x + 7, y);
    g.arc(x + 3, y, 4, 0, Math.PI);
    g.closePath();
    fill(g, '#ff5153');
    line(g, '#ffe7d3', 1);
    g.fillStyle = '#fff';
    g.fillText(s, x + 11, y + 4);
}
export function contactCues(g: Pen, b: Battle) {
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.textAlign = 'left';
    g.font = 'bold 11px sans-serif';
    const p = b.player;
    let nearest = Infinity,
        focus: Enemy | undefined;
    for (const e of b.enemies) {
        if (e.hp <= 0 || Math.abs(e.x - p.x) > 420 || Math.abs(e.y - p.y) > 580)
            continue;
        const h = e.boss ? 73 : e.elite ? 55 : e.kind === 'sprinter' ? 39 : 46;
        const y = e.y - h;
        if (e.warning || e.boss) {
            g.beginPath();
            g.moveTo(e.x - 8, y - 3);
            g.lineTo(e.x, y + 1);
            g.lineTo(e.x + 8, y - 3);
            g.lineTo(e.x, y + 6);
            g.closePath();
            line(g, '#98450c', 2);
            fill(g, '#ffc432');
            g.beginPath();
            g.moveTo(e.x - 6, y - 2);
            g.lineTo(e.x, y + 2);
            g.lineTo(e.x + 6, y - 2);
            line(g, '#fff5a1', 1.5);
        }
        if (e.swing) {
            // 起手提示落在怪物背向攻击的一侧，贴身时不被玩家模型遮掉。
            const side = Math.cos(e.swing.angle) > 0 ? -1 : 1;
            const x = e.x + side * (body(e) + 9);
            g.beginPath();
            for (let i = 0; i < 3; i++) {
                const yy = e.y - 13 - 5 * i;
                g.moveTo(x + side * (3 - i * 2), yy);
                g.lineTo(x + side * (10 - i * 4), yy - i * 3);
            }
            line(g, '#b05b16', 4);
            line(g, e.swing.left < 100 ? '#fff' : '#ffea72', 2.4);
        }
        if (e.stun) {
            spark(g, e.x + 19, y + 17, 6);
            if (b.enemies.length <= 24) spark(g, e.x + 26, y + 24, 3);
        }
        if (e.wounds?.length) {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d < nearest) {
                nearest = d;
                focus = e;
            }
        }
    }
    for (const e of b.enemies)
        if (
            e.hp > 0 &&
            e.wounds?.length &&
            Math.abs(e.x - p.x) < 420 &&
            Math.abs(e.y - p.y) < 580
        ) {
            const full = e === focus && b.enemies.length <= 24;
            const x = full
                ? Math.max(p.x - 150, Math.min(p.x + 150, e.x))
                : e.x + 21;
            let y =
                e.y -
                (e.boss ? 96 : e.elite ? 76 : 48) -
                (full && (e.warning || e.boss) ? 16 : 0);
            if (Math.abs(x - p.x) < 55 && Math.abs(y - p.y) < 39) y = p.y - 50;
            wound(g, e, x, y, full);
        }
    if (b.staggerMs) {
        spark(g, p.x + 21, p.y - 40, 7);
        spark(g, p.x + 29, p.y - 33, 4);
    }
    g.restore();
}
