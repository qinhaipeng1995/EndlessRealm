import type { Battle, Point } from '../shared/battle.ts';

type Pen = CanvasRenderingContext2D;
type Teammate = { player: Point };
const ENDING_MS = 2000;
const MINT = '#92fff4';
const GOLD = '#ffdf89';
const TOP = -117;
const HIGH = -165;
const paints = new WeakMap<Pen, ReturnType<typeof palette>>();

function palette(g: Pen) {
    const glass = g.createLinearGradient(-56, 0, -19, 0);
    glass.addColorStop(0, 'rgba(2,133,184,.85)');
    glass.addColorStop(0.17, 'rgba(35,217,239,.75)');
    glass.addColorStop(0.5, 'rgba(103,255,250,.32)');
    glass.addColorStop(1, 'rgba(191,251,255,0)');
    const rim = g.createLinearGradient(0, -67, 0, 27);
    rim.addColorStop(0, 'rgba(239,255,255,.15)');
    rim.addColorStop(0.23, '#d8ffff');
    rim.addColorStop(0.55, '#57fcff');
    rim.addColorStop(0.83, '#eaffff');
    rim.addColorStop(1, 'rgba(140,247,255,.02)');
    const bar = g.createLinearGradient(0, 0, 0, 33);
    bar.addColorStop(0, '#164c5b');
    bar.addColorStop(1, '#102d41');
    return { glass, rim, bar };
}

function star(g: Pen, x: number, y: number, s: number) {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(x, y - 7 * s);
    g.quadraticCurveTo(x + s, y - s, x + 5 * s, y);
    g.quadraticCurveTo(x + s, y + s, x, y + 7 * s);
    g.quadraticCurveTo(x - s, y + s, x - 5 * s, y);
    g.quadraticCurveTo(x - s, y - s, x, y - 7 * s);
    g.fill();
}

function edge(g: Pen, paint: ReturnType<typeof palette>) {
    g.fillStyle = paint.glass;
    g.beginPath();
    g.moveTo(-20, -67);
    g.quadraticCurveTo(-36, -54, -51, -55);
    g.quadraticCurveTo(-58, -52, -55, -26);
    g.quadraticCurveTo(-51, 10, -21, 26);
    g.quadraticCurveTo(-40, 3, -37, -45);
    g.fill();
    g.strokeStyle = paint.rim;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-19, -67);
    g.quadraticCurveTo(-35, -55, -50, -56);
    g.quadraticCurveTo(-57, -56, -56, -42);
    g.quadraticCurveTo(-56, 6, -22, 27);
    g.stroke();
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(-25, -58);
    g.quadraticCurveTo(-36, -50, -48, -50);
    g.quadraticCurveTo(-54, -24, -39, -3);
    g.stroke();
    g.fillStyle = 'rgba(201,255,255,.52)';
    g.beginPath();
    g.moveTo(-50, -47);
    g.lineTo(-42, -36);
    g.lineTo(-49, -18);
    g.lineTo(-54, -31);
    g.fill();
    star(g, -55, -29, 1);
    star(g, -41, -60, 0.53);
}

function icon(g: Pen, tint: string) {
    g.save();
    g.translate(19, 16);
    g.beginPath();
    g.moveTo(0, -10);
    g.quadraticCurveTo(5, -7, 9, -7);
    g.quadraticCurveTo(10, 6, 0, 11);
    g.quadraticCurveTo(-10, 6, -9, -7);
    g.quadraticCurveTo(-5, -7, 0, -10);
    g.fillStyle = tint;
    g.fill();
    g.lineWidth = 1.3;
    g.strokeStyle = '#f1ffff';
    g.stroke();
    for (let sign = -1; sign <= 1; sign += 2) {
        g.fillStyle = sign < 0 ? '#117c91' : '#1faab5';
        g.beginPath();
        g.moveTo(0, -7);
        g.lineTo(sign * 6, -5);
        g.quadraticCurveTo(sign * 6, 4, 0, 8);
        g.fill();
    }
    star(g, 0, 0, 0.65);
    g.restore();
}

// 末段与短保护精确到十分之一秒。仅从本人的战斗快照取值，不另起计时器。
export function protectionTime(ms: number) {
    if (!(ms > 0 && Number.isFinite(ms))) return '';
    const tenths = Math.max(1, Math.ceil((ms - 1e-7) / 100));
    return String(tenths > 30 ? Math.ceil(tenths / 10) : tenths / 10);
}

function overlaps(p: Point, at: Point, radius: number, top: number) {
    const dx = Math.max(0, Math.abs(at.x - p.x) - 71);
    const dy = Math.max(0, Math.abs(at.y - p.y - top - 16) - 19);
    return dx * dx + dy * dy <= radius * radius;
}

// 优先让出脚下预警和头顶的副落点。多个落点同时覆盖时将时间移至上方空档。
function freeAbove(b: Battle, top: number, peers?: readonly Teammate[]) {
    const p = b.player;
    for (const e of b.enemies) {
        if (e.hp <= 0) continue;
        const w = e.warning;
        if (w) {
            if (overlaps(p, w, w.radius + 4, top)) return false;
            if (w.extras)
                for (const q of w.extras) if (overlaps(p, q, w.radius + 4, top)) return false;
        }
        if (e.swing && overlaps(p, e, 44, top)) return false;
        if (e.wounds?.length && Math.abs(e.x - p.x) < 115 && Math.abs(e.y - p.y - top - 90) < 30)
            return false;
    }
    if (peers)
        for (const peer of peers)
            if (Math.abs(peer.player.x - p.x) < 95 && Math.abs(peer.player.y - p.y - top - 72) < 38)
                return false;
    return true;
}

function colors(g: Pen) {
    let paint = paints.get(g);
    if (!paint) {
        paint = palette(g);
        paints.set(g, paint);
    }
    return paint;
}

// 盾边在朝向、角色和武器下方。伤害预警、简化画面和贴身队友只显示计时。
export function drawProtectionEdges(
    g: Pen,
    b: Battle,
    quiet: boolean,
    peers?: readonly Teammate[],
) {
    if (quiet || b.hp <= 0 || !(b.shield > 0) || !Number.isFinite(b.shield)) return;
    const p = b.player;
    for (const e of b.enemies) {
        if (e.hp > 0 && (e.warning || (e.swing && Math.hypot(e.x - p.x, e.y - p.y) < 125))) return;
    }
    if (peers)
        for (const peer of peers)
            if (Math.hypot(peer.player.x - p.x, peer.player.y - p.y) < 96) return;
    const paint = colors(g);
    g.save();
    g.translate(p.x, p.y);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    edge(g, paint);
    g.scale(-1, 1);
    edge(g, paint);
    g.restore();
}

export function drawProtection(g: Pen, b: Battle, peers?: readonly Teammate[]) {
    if (b.hp <= 0) return;
    const time = protectionTime(b.shield);
    if (!time) return;
    const ending = b.shield <= ENDING_MS + 1e-7;
    const tint = ending ? GOLD : MINT;
    const top = freeAbove(b, TOP, peers) ? TOP : freeAbove(b, HIGH, peers) ? HIGH : -210;
    g.save();
    g.translate(b.player.x, b.player.y);
    g.translate(-69, top);
    g.beginPath();
    g.arc(16.5, 16.5, 16.5, Math.PI / 2, Math.PI * 1.5);
    g.arc(121.5, 16.5, 16.5, -Math.PI / 2, Math.PI / 2);
    g.closePath();
    g.fillStyle = colors(g).bar;
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = tint;
    g.stroke();
    icon(g, tint);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.font = 'bold 14px sans-serif';
    g.fillText(ending ? '将结束' : '保护中', 57, 16.5);
    g.fillStyle = tint;
    g.textAlign = 'right';
    g.font = 'bold 19px sans-serif';
    g.fillText(time, 112, 17, 31);
    g.textAlign = 'left';
    g.font = 'bold 13px sans-serif';
    g.fillText('秒', 115, 16.5);
    g.restore();
}
