import type { Battle, Point } from '../../shared/battle.ts';
import { nearbyDrops, dropTime, type Drop } from '../../shared/drops.ts';
import { timeBadge } from '../dropTime.ts';
import {
    comparePiece,
    jobIcon,
    jobName,
    pieceName,
} from '../../shared/equipment.ts';
import { GEAR } from '../../configs/equipment.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import { icon } from './icon.ts';
import { pill, label } from './hud.ts';

type Pen = CanvasRenderingContext2D;
import { LIGHT, TINT, HEIGHT, groundGlow, lootDanger } from '../dropGlow.ts';
const PREFIX = ['', 'star_', 'jade_'];
const TAU = Math.PI * 2;
const dist = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

// 渐变在局部坐标下使用。仅保留每个主画布的六个样式。
const gradients = new WeakMap<Pen, CanvasGradient[]>();
function beam(g: Pen, q: number) {
    let colors = gradients.get(g);
    if (!colors) gradients.set(g, (colors = []));
    if (!colors[q]) {
        const c = g.createLinearGradient(0, -HEIGHT[q], 0, 0);
        c.addColorStop(0, 'rgba(255,255,255,0)');
        c.addColorStop(0.62, TINT[q]);
        c.addColorStop(1, LIGHT[q]);
        colors[q] = c;
    }
    return colors[q];
}
function dot(g: Pen, x: number, y: number, r: number, color: string) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fillStyle = color;
    g.fill();
}
function star(g: Pen, x: number, y: number, r: number, color: string) {
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r * 0.78, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r * 0.78, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.fillStyle = color;
    g.fill();
}
// 金冠只表示首领来源，颜色由底托和装备品质决定。侧置冠表示同堆另一件。
function crown(g: Pen, q: number, t: number, side: boolean, shine: boolean) {
    g.save();
    g.translate(side ? -18 : 0, side ? -14 : -18);
    if (side) g.scale(0.84, 0.84);
    if (shine) {
        g.globalAlpha = 0.34;
        dot(g, 0, 0, 15 + 1.6 * Math.sin(t), LIGHT[q]);
        g.globalAlpha = 1;
        star(g, 14, -4, 4.2 + 1.3 * Math.sin(t), '#fffbea');
    }
    dot(g, 0, 0, 11, '#17364b');
    dot(g, 0, 0, 9.5, TINT[q]);
    g.beginPath();
    g.moveTo(-6, 4);
    g.lineTo(-8, -4);
    g.lineTo(-3, -1);
    g.lineTo(0, -7);
    g.lineTo(3, -1);
    g.lineTo(8, -4);
    g.lineTo(6, 4);
    g.quadraticCurveTo(0, 6, -6, 4);
    g.lineJoin = 'round';
    g.lineWidth = 2;
    g.strokeStyle = '#903e12';
    g.stroke();
    g.fillStyle = '#ffdc55';
    g.fill();
    g.fillStyle = '#fff8bb';
    g.fillRect(-5, 2, 10, 1.5);
    dot(g, 0, -0.5, 1.9, '#ec4756');
    g.restore();
}
function badge(
    g: Pen,
    b: Battle,
    atlas: HTMLImageElement,
    d: Drop,
    full: boolean,
    danger: boolean,
    reduced: boolean,
    companion?: Drop,
) {
    const p = d.piece!,
        q = p.quality,
        h = HEIGHT[q];
    const t = reduced ? d.id : b.timer / 215 + d.id;
    const float = danger || reduced || q === 0 ? 0 : 2.4 * Math.sin(t);
    g.save();
    g.translate(d.x, d.y);
    if (full && !danger) groundGlow(g, q, 0, 0, b.timer, d.id, reduced);
    if (full && !danger && q >= 2) {
        g.save();
        g.globalAlpha = 0.57;
        g.fillStyle = beam(g, q);
        g.beginPath();
        g.moveTo(-18, -h);
        g.lineTo(18, -h);
        g.lineTo(8, 0);
        g.lineTo(-8, 0);
        g.fill();
        g.fillRect(-6, -h, 12, h);
        g.restore();
        if (!reduced) {
            g.save();
            g.scale(1, 0.26);
            dot(g, 0, 0, 23, TINT[q]);
            g.strokeStyle = LIGHT[q];
            g.lineWidth = 3;
            g.stroke();
            g.restore();
            if (q >= 3)
                for (let i = 0; i < q - 1; i++) {
                    const phase = (t / 5 + i / (q - 1)) % 1;
                    star(
                        g,
                        Math.sin(4 * i + t * 0.5) * 16,
                        -19 - phase * (h - 20),
                        4 * Math.sin(phase * Math.PI),
                        LIGHT[q],
                    );
                }
            if (q === 5) {
                star(g, 0, -h + 14, 10 + Math.sin(t), TINT[q]);
                star(g, 0, -h + 14, 7 + Math.sin(t), '#ffffec');
            }
        }
    }
    g.globalAlpha = danger ? 0.6 : 1;
    g.translate(0, -11 + float);
    if (q >= 4 && full && !danger) {
        for (const face of [-1, 1]) {
            g.save();
            g.scale(face, 1);
            g.beginPath();
            g.moveTo(10, -5);
            g.quadraticCurveTo(19, -6, 25, -14);
            g.quadraticCurveTo(24, -3, 19, -2);
            g.lineTo(23, -3);
            g.quadraticCurveTo(20, 6, 10, 6);
            g.fillStyle = LIGHT[q];
            g.fill();
            g.strokeStyle = TINT[q];
            g.lineWidth = 1.5;
            g.stroke();
            g.restore();
        }
    }
    dot(g, 0, 0, 14, '#274257');
    dot(g, 0, 0, 13, TINT[q]);
    dot(g, 0, 0, 11.5, LIGHT[q]);
    icon(g, atlas, PREFIX[p.set] + jobIcon(p.slot, b.job), 0, 0, 21);
    if (q >= 2 && full && !danger)
        star(g, 9, -9, 4 + 1.8 * Math.cos(t), '#fff');
    if (!danger && (d.boss || companion))
        crown(g, companion?.piece?.quality ?? q, t, !!companion, full);
    g.restore();
}

// 复用每帧临时列表，合并只发生在绘制层。掉落编号和吸附路径保持不变。
const grid = new Map<number, Drop>();
const bosses = new Map<number, Drop>();
const companions: (Drop | undefined)[] = [];
const cell = (d: Point, p: Point) =>
    Math.floor((d.x - p.x) / 28) + 32 * Math.floor((d.y - p.y) / 28);
const sorted: Drop[] = [],
    shown: Drop[] = [],
    orbs: Drop[] = [];
const boxes = Array.from({ length: 3 }, () => ({ x: 0, y: 0, w: 0, h: 0 }));
const preferred = new WeakMap<
    Battle,
    { id: number; revision: number; text: string }
>();
function comparison(b: Battle, d: Drop) {
    const p = d.piece!;
    let prior = preferred.get(b);
    if (
        !prior ||
        prior.id !== p.id ||
        prior.revision !== b.inventory.revision
    ) {
        prior = {
            id: p.id,
            revision: b.inventory.revision,
            text: comparePiece(b.inventory, p, b.job),
        };
        preferred.set(b, prior);
    }
    return prior.text;
}
function drawTitles(g: Pen, b: Battle, limit: number, online: boolean) {
    const player = b.player;
    let focus: Drop | undefined,
        nearest = 145 ** 2;
    for (const d of shown) {
        const r = dist(d, player);
        if (
            r <= 145 ** 2 &&
            (!focus ||
                (d.boss && !focus.boss) ||
                (!!d.boss === !!focus.boss && r < nearest))
        ) {
            nearest = r;
            focus = d;
        }
    }
    let count = 0;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = -1; i < shown.length && count < limit; i++) {
        const d = i < 0 ? focus : shown[i];
        if (!d || (i >= 0 && d === focus)) continue;
        const p = d.piece!,
            q = p.quality;
        if (i >= 0 && q < 2) break;
        const text =
            (d.boss ? '首领 · ' : '') +
            GEAR.qualities[q] +
            ' · ' +
            jobName(pieceName(p), b.job);
        const ms = i < 0 ? dropTime(b.drops, d) : Infinity;
        const warn = ms <= GEAR.ground.warningMs;
        const diff = i < 0 ? comparison(b, d) : '';
        if (warn) {
            // 优先贴近掉落的金冠上沿，避让玩家、受击保护和右上角操作区。
            const x = Math.max(player.x - 149, Math.min(player.x + 149, d.x));
            const y = d.y - (d.boss ? 58 : 45);
            const dx = x - player.x, dy = y - player.y;
            if (dy > -215 && dy < 103 && !(dx > 65 && dy < -72) &&
                !(online && dx < -58 && dy < -102) &&
                (Math.abs(dx) > 105 || dy < -125 || dy > 69)) {
                timeBadge(g, ms, x, y);
            } else {
                timeBadge(g, ms, player.x + (dx < 0 ? -124 : 124), player.y + 54);
            }
        }
        for (let side = 0; side < (q >= 3 || d.boss ? 6 : 2); side++) {
            const details = side < 4 ? diff : '';
            const w = details ? (warn || d.boss ? 144 : 164) : d.boss ? 146 : 116,
                h = details ? 38 : 22;
            const x = Math.max(
                player.x - 187 + w / 2,
                Math.min(
                    player.x + 187 - w / 2,
                    side >= 2 ? d.x + (d.x > player.x ? 1 : -1) * 37 : d.x,
                ),
            );
            const y =
                (warn || (d.boss && d.y >= player.y) ? side === 1 : side === 0)
                    ? d.y - Math.max(d.boss ? 49 : 35, HEIGHT[q] + 3) - h / 2 - (warn ? 26 : 0)
                    : (warn || (d.boss && d.y >= player.y) ? side === 0 : side === 1)
                      ? d.y + 13 + h / 2
                      : side % 2 === 0
                        ? d.y - (d.boss ? 49 : 33) - h / 2
                        : d.y + 8 + h / 2;
            if (
                y - h / 2 < player.y - 225 ||
                y + h / 2 > player.y + 115 ||
                (Math.abs(x - player.x) < w / 2 + (warn || d.boss ? 40 : 50) &&
                    Math.abs(y - player.y) < h / 2 + 58) ||
                (x + w / 2 > player.x + 94 && y - h / 2 < player.y - 77) ||
                (x - w / 2 < player.x - 62 &&
                    y - h / 2 < player.y - 91 &&
                    online)
            )
                continue;
            let clash = false;
            for (const other of shown)
                if (
                    Math.abs(other.x - x) < w / 2 + 17 &&
                    Math.abs(other.y - 11 - y) < h / 2 + 18
                ) {
                    clash = true;
                    break;
                }
            for (let j = 0; j < count; j++) {
                const a = boxes[j];
                if (
                    Math.abs(a.x - x) < (a.w + w) / 2 + 4 &&
                    Math.abs(a.y - y) < (a.h + h) / 2 + 4
                )
                    clash = true;
            }
            if (clash) continue;
            const box = boxes[count++];
            box.x = x;
            box.y = y;
            box.w = w;
            box.h = h;
            pill(g, x - w / 2, y - h / 2, w, h, 10, 'rgba(18,52,72,.91)');
            label(g, text, x, details ? y - 8 : y, 12, LIGHT[q], w - 8);
            if (details) label(g, details, x, y + 8, 12, '#fff', w - 8);
            break;
        }
    }
}

export function drawGroundLoot(
    g: Pen,
    b: Battle,
    atlas: HTMLImageElement,
    online = false,
    reduced = false,
): void {
    const p = b.player,
        drops = nearbyDrops(b.drops, p, 610);
    if (!drops.length) return;
    const dense = reduced || drops.length > 50 || b.enemies.length > FEEDBACK.crowd;
    const danger = lootDanger(b);
    const cap = danger ? 8 : dense ? 12 : 18;
    g.save();
    for (const d of drops) {
        if (Math.abs(d.x - p.x) > 260 || Math.abs(d.y - p.y) > 580) continue;
        if (!d.piece) {
            orbs.push(d);
            continue;
        }
        const key = cell(d, p);
        const old = grid.get(key);
        if (d.boss && !danger) {
            const leader = bosses.get(key);
            if (!leader || leader.piece!.quality < d.piece.quality)
                bosses.set(key, d);
        }
        if (
            !old ||
            old.piece!.quality < d.piece.quality ||
            (old.piece!.quality === d.piece.quality &&
                (!!old.boss !== !!d.boss ? d.boss : dist(old, p) > dist(d, p)))
        )
            grid.set(key, d);
    }
    if (orbs.length > 75) orbs.sort((a, c) => dist(a, p) - dist(c, p));
    for (let i = 0; i < Math.min(75, orbs.length); i++) {
        const d = orbs[i],
            x = d.x,
            y = d.y + (danger ? 0 : Math.sin(b.timer / 210 + d.id) * 1.8);
        if (!danger && !dense) {
            dot(g, x, y, 9, 'rgba(38,171,255,.35)');
            const dx = x - p.x, dy = d.y - p.y;
            const r2 = dx * dx + dy * dy;
            if (r2 <= GEAR.ground.orbRadius ** 2 && r2 > GEAR.ground.pickup ** 2) {
                dot(g, x + dx * 0.24, y + dy * 0.24, 2, '#88faff99');
                dot(g, x + dx * 0.13, y + dy * 0.13, 3, '#c1ffffce');
            }
        }
        dot(g, x, y, 5.8, '#196da9');
        dot(g, x, y, 4.6, '#44dfff');
        dot(g, x - 1, y - 1, 2.8, '#f7ffff');
    }
    for (const d of grid.values()) sorted.push(d);
    sorted.sort(
        (a, c) =>
            c.piece!.quality - a.piece!.quality ||
            Number(!!c.boss) - Number(!!a.boss) ||
            dist(a, p) - dist(c, p),
    );
    for (const d of sorted) {
        if (shown.some((other) => dist(d, other) < 28 ** 2)) continue;
        shown.push(d);
        if (shown.length === cap) break;
    }
    // 合并时不把普通来源的高品质装备标成首领奖励。
    for (const [key, d] of bosses) {
        const main = grid.get(key)!;
        if (main.boss && shown.includes(main)) continue;
        for (let i = 0; i < shown.length; i++) {
            const item = shown[i];
            if (item !== main && dist(item, main) >= 28 ** 2) continue;
            if (
                !item.boss &&
                (!companions[i] ||
                    companions[i]!.piece!.quality < d.piece!.quality)
            )
                companions[i] = d;
            break;
        }
    }
    for (let i = shown.length - 1; i >= 0; i--)
        badge(
            g,
            b,
            atlas,
            shown[i],
            i < (dense ? 3 : 5),
            danger,
            reduced,
            companions[i],
        );
    if (!danger && shown.length&&!b.effects?.some(f=>f.kind==='bounty'&&f.time<600)) drawTitles(g, b, dense ? 2 : 3, online);
    g.restore();
    grid.clear();
    bosses.clear();
    companions.length = 0;
    sorted.length = shown.length = orbs.length = 0;
}
