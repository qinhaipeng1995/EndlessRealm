import type { Battle, Point } from '../shared/battle.ts';

type Pen = CanvasRenderingContext2D;
type Teammate = { player: Point };
const ENDING_MS = 2000;
const MINT = '#92fff4';
const GOLD = '#ffdf89';
const TOP = -117;
const HIGH = -165;
const paints = new WeakMap<Pen, ReturnType<typeof palette>>();

const FADE_MS = 450;
const PERIOD_MS = 1600;

function rim(g: Pen, ending: boolean) {
    const glass = g.createLinearGradient(-62, 0, -30, 0);
    glass.addColorStop(0, ending ? '#f9b834d9' : '#13d8ccc9');
    glass.addColorStop(.45, ending ? '#ffdf7852' : '#59fff64d');
    glass.addColorStop(1, 'rgba(255,255,255,0)');
    const line = g.createLinearGradient(0, -74, 0, 28);
    line.addColorStop(0, '#fffffe');
    line.addColorStop(.23, ending ? '#fff2b9' : '#affff7');
    line.addColorStop(.51, ending ? '#ffd573' : '#16ebdf');
    line.addColorStop(.74, ending ? '#fff5c4' : '#c7ffff');
    line.addColorStop(1, ending ? '#ffe58157' : '#acfff473');
    return { glass, line, glow: ending ? '#ffc443' : '#00e0cf' };
}
function palette(g: Pen) {
    const bar = g.createLinearGradient(0, 0, 0, 33);
    bar.addColorStop(0, '#164c5b');
    bar.addColorStop(1, '#102d41');
    return { mint: rim(g, false), gold: rim(g, true), bar };
}

function star(g: Pen, x: number, y: number, s: number, color = '#fff') {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y - 7 * s);
    g.quadraticCurveTo(x + s, y - s, x + 5 * s, y);
    g.quadraticCurveTo(x + s, y + s, x, y + 7 * s);
    g.quadraticCurveTo(x - s, y + s, x - 5 * s, y);
    g.quadraticCurveTo(x - s, y - s, x, y - 7 * s);
    g.fill();
}

// 左右边框共用弧线。底部在鞋侧收尖，中间保持通透，给武器和脚底预警留白。
function edge(g: Pen, paint: ReturnType<typeof rim>, pulse: number, fade: number, right: boolean) {
    const alpha = g.globalAlpha;
    const intensity = alpha * (1 - fade) * (.77 + .23 * pulse);
    g.beginPath();
    g.moveTo(0,-75);
    g.quadraticCurveTo(-15,-60,-37,-64);
    g.quadraticCurveTo(-46,-50,-60,-52);
    g.bezierCurveTo(-63,-22,-52,2,-23,27);
    g.strokeStyle = paint.glow;
    g.globalAlpha = intensity * .27;
    g.lineWidth = 7 + pulse * 2;
    g.stroke();
    g.globalAlpha = intensity;
    g.lineWidth = 3.7;
    g.strokeStyle = paint.line;
    g.stroke();
    g.lineWidth = 1;
    g.strokeStyle = '#f5ffff';
    g.stroke();
    g.bezierCurveTo(-43,2,-52,-17,-52,-45);
    g.quadraticCurveTo(-40,-47,-34,-57);
    g.quadraticCurveTo(-14,-56,0,-69);
    g.fillStyle = paint.glass;
    g.fill();
    g.strokeStyle = paint.line;
    g.lineWidth = 1.1;
    g.stroke();
    const x = right ? -58 : -60, y = right ? -21 : -42;
    star(g,x,y,1.65 + pulse*.5,paint.glow);
    star(g,x,y,.95 + pulse*.35);
    if (fade > 0) {
        // 最后 450 ms 内，碎光沿两翼向外飘散。免疫到期时不残留特效。
        g.globalAlpha = alpha * Math.sin(Math.PI * fade);
        for (let i=0; i<4; ++i) {
            const dx = i===0 ? -32 : i===3 ? -44 : -57;
            const dy = -61 + i*25 + (right ? 4 : 0);
            star(g,dx - fade*(7 + 3*i),dy - fade*(14 + 3*i),.42 + (i%2)*.17,'#fff5bf');
        }
    }
    g.globalAlpha = alpha;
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
    star(g, 0, 0, 0.65, tint === GOLD ? GOLD : '#fff');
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
    if (quiet || b.shieldCamp || b.hp <= 0 || !(b.shield > 0) || !Number.isFinite(b.shield)) return;
    const p = b.player;
    // 出营瞬间首批可能都在屏外，仅按贴身拥挤程度让位。
    if (b.effects.length > 36 || b.waves.ground?.some(t => (t.phase === 'warn' || t.phase === 'active') &&
        Math.hypot(t.x-p.x,t.y-p.y-28) < 150)) return;
    let close = 0;
    for (const e of b.enemies) {
        if (e.hp <= 0) continue;
        if (e.warning || e.strike) return;
        if ((e.x-p.x)**2 + (e.y-p.y)**2 < 125**2 && (e.swing || ++close >= 6)) return;
    }
    if (peers)
        for (const peer of peers)
            if (Math.hypot(peer.player.x - p.x, peer.player.y - p.y) < 96) return;
    // 复用战斗时钟，暂停、读档和切换倍速不会重播进场效果。
    const pulse = .5 + .5 * Math.cos(b.shield * (Math.PI * 2 / PERIOD_MS));
    const fade = Math.max(0, 1 - b.shield / FADE_MS);
    const paint = b.shield <= ENDING_MS + 1e-7 ? colors(g).gold : colors(g).mint;
    g.save();
    g.translate(p.x, p.y);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    edge(g,paint,pulse,fade,false);
    g.scale(-1,1);
    edge(g,paint,pulse,fade,true);
    g.globalAlpha *= (1-fade)*(.87 + pulse*.13);
    star(g,0,-74,1.14,'#fff6c8');
    star(g,0,-74,.91,'#ffbf36');
    star(g,0,-74,.49,'#fffbe6');
    g.restore();
}

export function drawProtection(g: Pen, b: Battle, peers?: readonly Teammate[]) {
    if (b.hp <= 0 || b.shieldCamp) return;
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
