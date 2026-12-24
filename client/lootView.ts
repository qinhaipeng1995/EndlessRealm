import { gearIcon } from './gearPanel.ts';
import type { Battle } from '../shared/battle.ts';
import { nearbyDrops, dropTime, type Drop } from '../shared/drops.ts';
import { timeBadge } from './dropTime.ts';
import { comparePiece, pieceName, jobName } from '../shared/equipment.ts';
import { GEAR } from '../configs/equipment.ts';

import { LIGHT, TINT, HEIGHT, groundGlow, lootDanger } from './dropGlow.ts';
const TAU = Math.PI * 2;
const icons: Record<string, HTMLImageElement> = {};
const beams: HTMLCanvasElement[] = [];
const badges: HTMLCanvasElement[] = [];
let crystal: HTMLCanvasElement | undefined;
const motion =
    typeof matchMedia === 'function'
        ? matchMedia('(prefers-reduced-motion: reduce)')
        : undefined;
function image(slot: string) {
    if (!icons[slot]) {
        const art = new Image(96, 96);
        art.src = 'client/assets/icons/' + slot + '.svg';
        icons[slot] = art;
    }
    return icons[slot];
}

function surface(w: number, h: number) {
    const c = document.createElement('canvas');
    c.width = w * 2;
    c.height = h * 2;
    const ctx = c.getContext('2d')!;
    ctx.scale(2, 2);
    return ctx;
}

function orb() {
    if (crystal) return crystal;
    const ctx = surface(32, 32);
    const grad = ctx.createRadialGradient(14, 13.5, 0.5, 16, 16, 15.5);
    for (const [n, color] of [
        [0, 'white'],
        [0.19, '#dfffff'],
        [0.26, '#1ff1ff'],
        [0.36, '#1283e0'],
        [0.4, '#fff'],
        [0.46, '#08cbffb3'],
        [1, '#5aedff00'],
    ] as const)
        grad.addColorStop(n, color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    return (crystal = ctx.canvas);
}

// 只在首次出现某品质时绘制双倍分辨率贴图。外层光束上宽下窄，中心保留白色光芯。
function beam(q: number) {
    if (beams[q]) return beams[q];
    const h = HEIGHT[q],
        c = surface(80, h + 14);
    c.translate(40, h);
    const halo = c.createRadialGradient(0, 0, 1, 0, 0, 39);
    halo.addColorStop(0, '#ffffff');
    halo.addColorStop(0.32, LIGHT[q] + 'ee');
    halo.addColorStop(0.57, TINT[q] + 'a8');
    halo.addColorStop(1, TINT[q] + '00');
    c.save();
    c.scale(1, 0.34);
    c.fillStyle = halo;
    c.fillRect(-40, -40, 80, 80);
    c.restore();
    const r = 13 + q * 1.8;
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.3, 0, 0, TAU);
    c.strokeStyle = '#ffffffee';
    c.lineWidth = 1.4;
    c.stroke();
    if (q >= 3) {
        c.beginPath();
        c.ellipse(0, 0, r + 5, r * 0.3 + 2, 0, 0.25, 2.35);
        c.strokeStyle = LIGHT[q];
        c.stroke();
        c.beginPath();
        c.ellipse(0, 0, r + 5, r * 0.3 + 2, 0, Math.PI + 0.25, Math.PI + 2.35);
        c.strokeStyle = LIGHT[q];
        c.stroke();
    }
    const shaft = (
        top: number,
        foot: number,
        color: string,
        opacity: number,
    ) => {
        const fill = c.createLinearGradient(0, 0, 0, -h);
        fill.addColorStop(0, '#ffffff');
        fill.addColorStop(0.22, color);
        fill.addColorStop(1, color + '00');
        c.globalAlpha = opacity;
        c.fillStyle = fill;
        c.beginPath();
        c.moveTo(-foot, 0);
        c.lineTo(-top, -h);
        c.lineTo(top, -h);
        c.lineTo(foot, 0);
        c.fill();
    };
    shaft(r * 1.5, r * 0.72, TINT[q], 0.46);
    shaft(r * 0.88, 7, TINT[q], 0.94);
    shaft(r * 0.55, 5, LIGHT[q], 0.95);
    shaft(2, 1, '#ffffff', 0.94);
    // 传说双翼、史诗三层冠尖，静止时也能从轮廓辨认品质。
    if (q >= 4) {
        c.globalAlpha = 1;
        const edge = c.createLinearGradient(0, -18, 0, -h);
        edge.addColorStop(0, '#fffbe9');
        edge.addColorStop(0.55, LIGHT[q]);
        edge.addColorStop(1, TINT[q] + '00');
        c.fillStyle = edge;
        for (let side = -1; side <= 1; side += 2) {
            c.beginPath();
            c.moveTo(5 * side, -15);
            c.lineTo(26 * side, -h * 0.8);
            c.lineTo(17 * side, -h * 0.63);
            c.lineTo(14 * side, -h * 0.9);
            c.closePath();
            c.fill();
        }
        if (q === 5) {
            glint(c, 0, -h * 0.68, 9, '#ffaf16');
            glint(c, -13, -h * 0.61, 3.6, '#ffba26');
            glint(c, 13, -h * 0.61, 3.6, '#ffba26');
        }
    }
    return (beams[q] = c.canvas);
}

function badge(q: number) {
    if (badges[q]) return badges[q];
    const c = surface(44, 44);
    c.translate(22, 22);
    const rim = c.createLinearGradient(0, -19, 0, 19);
    rim.addColorStop(0, 'white');
    rim.addColorStop(0.28, LIGHT[q]);
    rim.addColorStop(0.72, TINT[q]);
    rim.addColorStop(1, LIGHT[q]);
    c.beginPath();
    c.arc(0, 0, 18, 0, TAU);
    c.fillStyle = rim;
    c.fill();
    c.strokeStyle = '#194459a8';
    c.lineWidth = 1.3;
    c.stroke();
    const glass = c.createLinearGradient(0, -15, 0, 15);
    glass.addColorStop(0, '#194162');
    glass.addColorStop(0.56, '#28607a');
    glass.addColorStop(1, TINT[q]);
    c.beginPath();
    c.arc(0, 0, 15.5, 0, TAU);
    c.fillStyle = glass;
    c.fill();
    c.strokeStyle = '#ffffffae';
    c.lineWidth = 0.9;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 13.5, 3.68, 4.75);
    c.strokeStyle = '#ffffff80';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.stroke();
    return (badges[q] = c.canvas);
}

function glint(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string,
) {
    g.beginPath();
    g.moveTo(x, y - r * 1.32);
    g.quadraticCurveTo(x + r * 0.13, y - r * 0.13, x + r, y);
    g.quadraticCurveTo(x + r * 0.13, y + r * 0.13, x, y + r * 1.32);
    g.quadraticCurveTo(x - r * 0.13, y + r * 0.13, x - r, y);
    g.quadraticCurveTo(x - r * 0.13, y - r * 0.13, x, y - r * 1.32);
    g.fillStyle = 'white';
    g.strokeStyle = color;
    g.lineWidth = 1.1;
    g.stroke();
    g.fill();
}

// 联机快照替换掉落对象，但当前 Battle 和该世界的掉落序号保持稳定。
const arrivals = new WeakMap<Battle, Map<number, number>>();
function age(game: Battle, id: number) {
    let seen = arrivals.get(game);
    if (!seen) arrivals.set(game, (seen = new Map()));
    const start = seen.get(id);
    if (start !== undefined) return Math.max(0, game.timer - start);
    if (seen.size >= 256) seen.delete(seen.keys().next().value!);
    seen.set(id, game.timer);
    return 0;
}

function flare(g: CanvasRenderingContext2D, d: Drop, q: number, ms: number) {
    const t = ms / 600;
    const strength = (1 - t) ** 2;
    const r = 18 + q * 7 * (1 - strength);
    g.save();
    g.translate(d.x, d.y);
    g.globalAlpha = 0.85 * strength;
    g.beginPath();
    g.ellipse(0, 0, r, r * 0.32, 0, 0, TAU);
    g.lineWidth = 4 - 3 * t;
    g.strokeStyle = LIGHT[q];
    g.stroke();
    g.fillStyle = '#fffbe977';
    g.fill();
    // 抛物线初速度由物品序号固定，捕获新快照时不会重新抽取。
    const count = (q - 1) * 3;
    for (let i = 0; i < count; i++) {
        const k = (i * 0.618 + d.id * 0.17) % 1;
        const x = (i % 2 ? -1 : 1) * (10 + t * (12 + 43 * k));
        const y = -9 - t * (100 + q * 30 - k * 105) + t * t * 154;
        g.globalAlpha = Math.min(1, 2 * (1 - t));
        glint(g, x, y, (2.5 + 3 * k) * (1 - t), TINT[q]);
    }
    g.restore();
}

function treasure(
    g: CanvasRenderingContext2D,
    d: Drop,
    time: number,
    job: string,
    accent: boolean,
    warning: boolean,
    elapsed: number,
) {
    const p = d.piece!,
        q = p.quality;
    const phase = time * 0.003 + d.id;
    const r = warning ? 13 : 13 + q;
    const height = warning ? 24 : accent ? HEIGHT[q] : Math.min(HEIGHT[q], 47);
    const y = d.y - r - 6 + (q && !warning ? Math.sin(phase) * 1.6 : 0);
    if (elapsed < 600) flare(g, d, q, elapsed);
    g.globalAlpha = warning
        ? 0.4
        : accent
          ? 0.94 + 0.06 * Math.sin(phase)
          : 0.72;
    if (!warning) {
        if (accent) groundGlow(g, q, d.x, d.y, time, d.id, !!motion?.matches);
        if (q >= 2) g.drawImage(beam(q), d.x - 40, d.y - height, 80, height + 14);
    }
    g.globalAlpha = warning ? 0.75 : 1;
    const half = (r * 44) / 36;
    g.drawImage(badge(q), d.x - half, y - half, 2 * half, 2 * half);
    const img = image(gearIcon(p, job));
    if (img.complete && img.naturalWidth) {
        const a = r * 0.76;
        g.drawImage(img, d.x - a, y - a, 2 * a, 2 * a);
    } else {
        g.fillStyle = 'white';
        g.fillText(GEAR.slots[p.slot], d.x, y);
    }
    if (warning || q < 2) return;
    // 图标上的星芒固定跟随，外侧星屑沿光柱上浮，和拾取位移共用一个坐标。
    glint(g, d.x + r * 0.72, y - r * 0.7, 3.2 + Math.sin(phase) * 0.8, TINT[q]);
    if (!accent || q < 3) return;
    const count = q - 1;
    for (let i = 0; i < count; i++) {
        const t = (time / 1900 + d.id * 0.137 + i / count) % 1;
        const size = Math.sin(t * Math.PI) * (i === 0 ? 6 : 4);
        if (size < 1) continue;
        const x = d.x + (i % 2 ? 1 : -1) * (r + 3 + Math.sin(t * TAU) * 4);
        glint(g, x, d.y - 6 - t * (height - 12), size, TINT[q]);
    }
}

type Rect = { x: number; y: number; w: number; h: number };
const overlap = (a: Rect, b: Rect) =>
    Math.abs(a.x - b.x) * 2 < a.w + b.w + 6 &&
    Math.abs(a.y - b.y) * 2 < a.h + b.h + 6;
const items = new Map<number, Drop>();
const orbs = new Set<number>();
const ranked: Drop[] = [];
const visible: Drop[] = [];
const avoid: Rect[] = [];
const distance = (d: Drop, p: Battle['player']) =>
    (d.x - p.x) ** 2 + (d.y - p.y) ** 2;

export function drawLoot(g: CanvasRenderingContext2D, game: Battle) {
    const player = game.player;
    const list = nearbyDrops(game.drops, player, 490);
    if (!list.length) return;
    const m = g.getTransform();
    const left = -m.e / m.a,
        top = -m.f / m.d,
        right = left + g.canvas.width / m.a,
        bottom = top + g.canvas.height / m.d;
    const dense = list.length > 50;
    const warning = lootDanger(game);
    const time = motion?.matches ? 0 : game.timer;
    items.clear();
    orbs.clear();
    ranked.length = visible.length = avoid.length = 0;
    let nearest: Drop | undefined,
        nearDist = 145 ** 2;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 11px system-ui';
    for (const d of list) {
        if (
            d.x < left - 15 ||
            d.x > right + 15 ||
            d.y < top - 14 ||
            d.y > bottom + 25
        )
            continue;
        // 网格锚定在地面，镜头跟随时不反复切换堆叠显示的物件。
        const cell = Math.floor(d.x / 28) + Math.floor(d.y / 28) * 100;
        if (d.piece) {
            const dist = distance(d, player);
            if (dist < 145 ** 2 && (!nearest || (d.boss && !nearest.boss) ||
                (!!d.boss === !!nearest.boss && dist < nearDist))) {
                nearest = d;
                nearDist = dist;
            }
            const current = items.get(cell);
            if (
                !current ||
                d.piece.quality > current.piece!.quality ||
                (d.piece.quality === current.piece!.quality &&
                    dist < distance(current, player))
            )
                items.set(cell, d);
        } else {
            if (dense && (orbs.has(cell) || orbs.size >= 75)) continue;
            orbs.add(cell);
            const size = d.xp > 1 ? 38 : 26;
            if (!dense && !warning && !motion?.matches && game.enemies.length <= 24) {
                const dx = d.x - player.x, dy = d.y - player.y;
                const r2 = dx * dx + dy * dy;
                if (r2 <= GEAR.ground.orbRadius ** 2 && r2 > GEAR.ground.pickup ** 2) {
                    g.drawImage(orb(), d.x + dx * 0.24 - 5, d.y + dy * 0.24 - 9, 10, 10);
                    g.drawImage(orb(), d.x + dx * 0.13 - 7, d.y + dy * 0.13 - 11, 14, 14);
                }
            }
            const float = dense ? 0 : Math.sin(time * 0.005 + d.id) * 1.7;
            g.drawImage(
                orb(),
                d.x - size / 2,
                d.y - size / 2 - 4 + float,
                size,
                size,
            );
        }
    }
    for (const item of items.values()) ranked.push(item);
    ranked.sort(
        (a, b) =>
            b.piece!.quality - a.piece!.quality ||
            distance(a, player) - distance(b, player),
    );
    // 先保留高品质，再从相邻格去除过于接近的图标。所有实际掉落实体照常移动。
    const limit = warning ? 8 : dense ? 12 : 18;
    for (const item of ranked) {
        let crowded = false;
        for (const other of visible) {
            if (distance(item, other) < (28 + other.piece!.quality) ** 2) {
                crowded = true;
                break;
            }
        }
        if (!crowded) visible.push(item);
        if (visible.length >= limit) break;
    }
    if (nearest && !visible.includes(nearest)) {
        // 同一堆只比较实际显示的代表，避免史诗图标配上普通装备的属性。
        nearest =
            visible.find((d) => distance(d, nearest!) < 34 ** 2) ?? nearest;
        if (!visible.includes(nearest)) {
            if (visible.length >= limit) visible.pop();
            visible.push(nearest);
        }
    }
    for (let i = visible.length - 1; i >= 0; i--) {
        const item = visible[i];
        const q = item.piece!.quality;
        const dx = Math.abs(item.x - player.x);
        const dy = item.y - player.y;
        const nearHero = dx < 78 && dy > -60 && dy < HEIGHT[q] + 36;
        const dim =
            warning ||
            nearHero ||
            game.enemies.some((enemy) => {
                const m = enemy.warning;
                return (
                    m &&
                    Math.abs(m.x - item.x) < m.radius + 52 &&
                    item.y > m.y - m.radius - 18 &&
                    item.y < m.y + m.radius + HEIGHT[q]
                );
            });
        const since = q >= 3 ? age(game, item.id) : Infinity;
        const burst = !dim && !motion?.matches && i < (dense ? 1 : 3);
        treasure(
            g,
            item,
            time,
            game.job,
            i < (dense ? 3 : 5),
            dim,
            burst ? since : Infinity,
        );
    }
    if (!warning) {
        avoid.push({ x: player.x, y: player.y - 10, w: 84, h: 106 });
        avoid.push({ x: right - 36, y: top + 135, w: 72, h: 44 });
        for (const enemy of game.enemies) {
            const span = enemy.boss ? 105 : enemy.elite ? 70 : 45;
            avoid.push({ x: enemy.x, y: enemy.y - 9, w: span, h: span + 8 });
            const m = enemy.warning;
            if (m)
                avoid.push({
                    x: m.x,
                    y: m.y,
                    w: 2 * m.radius,
                    h: 2 * m.radius,
                });
        }
        avoid.push({ x: player.x - 126, y: player.y + 200, w: 98, h: 106 });
        if (game.level >= 30)
            avoid.push({ x: player.x + 132, y: player.y + 202, w: 90, h: 102 });
        for (const item of visible)
            avoid.push({ x: item.x, y: item.y - 19, w: 38, h: 46 });
        if (nearest) {
            const ms = dropTime(game.drops, nearest);
            if (ms <= GEAR.ground.warningMs) {
                const x = Math.max(left + 40, Math.min(right - 40, nearest.x));
                const y = nearest.y - 68;
                const badge = { x, y, w: 70, h: 24 };
                if (avoid.some(a => overlap(a, badge))) {
                    badge.x = player.x + (x < player.x ? -118 : 118);
                    badge.y = player.y + 58;
                }
                avoid.push(badge);
                timeBadge(g, ms, badge.x, badge.y);
            }
            const i = visible.indexOf(nearest);
            if (i > 0) {
                visible.splice(i, 1);
                visible.unshift(nearest);
            }
        }
        let remaining = dense ? 2 : 3;
        for (const item of visible) {
            const p = item.piece!,
                focus = item === nearest;
            if (!remaining || (!focus && p.quality < 2)) break;
            const title =
                GEAR.qualities[p.quality] +
                ' · ' +
                jobName(pieceName(p), game.job);
            const stats = focus ? comparePiece(game.inventory, p, game.job) : '';
            const w =
                    Math.max(
                        g.measureText(title).width,
                        g.measureText(stats).width,
                    ) + 22,
                h = focus ? 36 : 21;
            const x = Math.max(
                left + w / 2 + 4,
                Math.min(right - w / 2 - 4, item.x),
            );
            const high =
                item.y - Math.max(50, HEIGHT[p.quality] * 0.77) - h / 2;
            const positions = [high, item.y + 11 + h / 2];
            if (focus) positions.push(player.y - 87, player.y + 76);
            for (const y of positions) {
                const box = { x, y, w, h };
                if (
                    y - h / 2 <
                        top + (game.waves.phase === 'boss' ? 142 : 109) ||
                    y + h / 2 > bottom - 84 ||
                    avoid.some((a) => overlap(a, box))
                )
                    continue;
                avoid.push(box);
                remaining--;
                g.fillStyle = '#133a51ed';
                g.strokeStyle = LIGHT[p.quality];
                g.lineWidth = 1.2;
                g.beginPath();
                g.roundRect(x - w / 2, y - h / 2, w, h, 10);
                g.fill();
                g.stroke();
                g.fillStyle = LIGHT[p.quality];
                g.fillText(title, x, focus ? y - 7 : y);
                if (stats) {
                    g.fillStyle = '#ffffff';
                    g.fillText(stats, x, y + 7);
                }
                break;
            }
        }
    }
    g.restore();
}

export function pickupHint(game: Battle): string {
    if (
        !game.started ||
        game.level !== 1 ||
        game.hp <= 0 ||
        game.warning ||
        game.shield > 0
    )
        return '';
    for (const item of nearbyDrops(game.drops, game.player, 330)) {
        if (
            item.xp &&
            Math.hypot(item.x - game.player.x, item.y - game.player.y) >
                GEAR.ground.orbRadius
        )
            return '靠近蓝色光球，收集经验';
    }
    return '';
}
