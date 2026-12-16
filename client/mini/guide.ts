import type { Battle } from '../../shared/battle.ts';
import { CAMPS } from '../../configs/camps.ts';
import { RUINS } from '../../configs/ruins.ts';
import {
    campAt,
    campVisible,
    patrolInfo,
    type Camp,
} from '../../shared/camps.ts';
import { ruinAt, ruinStage, type Ruin } from '../../shared/ruins.ts';
import { regionAt, type Position } from '../../shared/world.ts';
import { navigator } from '../../shared/route.ts';
import { label, pill } from './hud.ts';
import { landmarkAt } from '../../shared/landmarks.ts';

type Pen = CanvasRenderingContext2D;
const INK = 'rgba(14,54,74,.84)';
const GOLD = '#fff2a3';
const dist = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);
const cache = new WeakMap<Battle, Guide>();

class Guide {
    seed = -1;
    cx = NaN;
    cy = NaN;
    front = '';
    banner = '';
    until = 0;
    camps: (Camp & { shift: number })[] = [];
    ruins: Ruin[] = [];
    route = navigator();
    next?: Position;
    target?: Position;
    sampled = -Infinity;
    point = { x: 0, y: 0 };
    // 只缓存附近区块的静态位置。领取、解谜和战斗进度始终取当前帧。
    refresh(b: Battle) {
        const w = b.world,
            area = regionAt(w, b.player);
        if (
            this.seed === w.seed &&
            this.cx === area.cx &&
            this.cy === area.cy &&
            this.front === b.front
        )
            return;
        if (this.seed === w.seed && this.front && this.front !== b.front) {
            this.banner =
                b.waves.pressure && b.wave === 1
                    ? '外圈 · 危险 ' + area.danger + ' · 提防精英'
                    : area.name +
                      ' · 危险 ' +
                      area.danger +
                      ' · 第 ' +
                      b.wave +
                      ' 波';
            this.until = b.timer + 2600;
        }
        this.seed = w.seed;
        this.front = b.front;
        this.cx = area.cx;
        this.cy = area.cy;
        this.camps.length = 0;
        this.ruins.length = 0;
        for (let i = this.cx - 1; i <= this.cx + 1; i++)
            for (let j = this.cy - 2; j <= this.cy + 2; j++) {
                const c = campAt(w, i, j);
                if (c) {
                    // 只按初始地标布局让位，领奖后营地不会跳回原处。
                    const site = landmarkAt(
                        { seed: w.seed, explored: {} },
                        i,
                        j,
                    );
                    let shift = 0;
                    if (
                        site &&
                        Math.abs(site.x - c.x) < 96 &&
                        site.y - c.y < 78 &&
                        site.y - c.y > -102
                    ) {
                        shift = site.x < c.x ? 45 : -45;
                    }
                    this.camps.push({ ...c, shift });
                }
                const r = ruinAt(w, i, j);
                if (r && !this.ruins.includes(r)) this.ruins.push(r);
            }
    }
}
function guide(b: Battle) {
    let v = cache.get(b);
    if (!v) {
        v = new Guide();
        cache.set(b, v);
    }
    v.refresh(b);
    return v;
}
function circle(g: Pen, p: Position, r: number, fill: string, stroke: string) {
    g.beginPath();
    g.arc(p.x, p.y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = stroke;
    g.lineWidth = 2;
    g.stroke();
}
function badge(g: Pen, title: string, x: number, y: number) {
    const width = Math.max(48, title.length * 13 + 18);
    pill(g, x - width / 2, y - 11, width, 22, 11, INK);
    label(g, title, x, y, 12, GOLD, width - 8);
}
function tile(
    g: Pen,
    img: HTMLImageElement,
    cols: number,
    index: number,
    x: number,
    y: number,
    size: number,
) {
    const side = img.width / cols;
    g.drawImage(
        img,
        (index % cols) * side,
        Math.floor(index / cols) * side,
        side,
        side,
        x - size / 2,
        y - size * 0.89,
        size,
        size,
    );
}
function star(g: Pen, p: Position, lit: boolean, bob: number) {
    circle(
        g,
        p,
        RUINS.radius,
        lit ? 'rgba(255,185,20,.51)' : 'rgba(37,79,156,.48)',
        lit ? GOLD : '#cdffff',
    );
    g.save();
    g.translate(p.x, p.y + bob);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 6 : 18;
        g.lineTo(
            Math.cos((i * Math.PI) / 4) * r,
            Math.sin((i * Math.PI) / 4) * r,
        );
    }
    g.closePath();
    g.fillStyle = lit ? GOLD : '#70e7ff';
    g.fill();
    g.strokeStyle = '#fff';
    g.stroke();
    g.restore();
}

export function drawSites(
    g: Pen,
    b: Battle,
    images: Record<string, HTMLImageElement>,
) {
    if (!b.started || (!campVisible(b) && b.level < RUINS.unlock)) return;
    const v = guide(b),
        p = b.player,
        w = b.world,
        quiet = b.enemies.some((e) => e.warning);
    const bob = quiet ? 0 : Math.sin(b.timer / 310) * 2;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (quiet) g.globalAlpha = 0.66;
    if (campVisible(b))
        for (const c of v.camps) {
            if (Math.abs(c.x - p.x) > 295 || Math.abs(c.y - p.y) > 630)
                continue;
            const close = dist(c, p) <= CAMPS.radius;
            circle(
                g,
                c,
                CAMPS.radius,
                'rgba(53,214,171,.11)',
                close ? '#94fff0' : 'rgba(227,255,224,.65)',
            );
            const x = c.x + c.shift;
            tile(g, images.camp, 2, 0, x, c.y, c.shift ? 76 : 95);
            if (c.shift) {
                tile(g, images.camp, 2, 1, x, c.y + 28, 39);
            } else {
                tile(g, images.camp, 2, 1, c.x + 58, c.y + 8, 48);
                if (!w.completed?.[c.key])
                    tile(g, images.camp, 2, 2, c.x - 42, c.y + 8, 36);
                tile(g, images.camp, 2, 3, c.x - 18, c.y + 14, 39);
            }
            if (!quiet && !close && Math.abs(x - p.x) < 149)
                badge(g, c.name, x, c.y - 93);
        }
    const q = patrolInfo(w);
    if (q && !q.done && dist(q.target, p) < 775) {
        const t = q.target,
            defend = q.stage === 2;
        circle(
            g,
            t,
            defend ? 185 : CAMPS.signalRadius,
            'rgba(255,210,19,.16)',
            GOLD,
        );
        const glow = g.createLinearGradient(0, t.y - 95, 0, t.y);
        glow.addColorStop(0, 'rgba(255,252,132,0)');
        glow.addColorStop(1, '#ffef70');
        g.fillStyle = glow;
        g.fillRect(t.x - 12, t.y - 95, 24, 95);
        tile(g, images.camp, 2, 3, t.x, t.y + 12, 55);
        if (!quiet)
            badge(g, defend ? '守住烽火' : '靠近点亮', t.x, t.y - 59 + bob);
    }
    if (b.level >= RUINS.unlock)
        for (const r of v.ruins) {
            const stage = ruinStage(w, r),
                t = stage ? r.gate : r.clue;
            if (Math.abs(t.x - p.x) > 310 || Math.abs(t.y - p.y) > 660)
                continue;
            if (!stage) {
                circle(g, t, RUINS.radius, 'rgba(83,142,226,.23)', '#dcffff');
                tile(g, images.ruin, 4, 0, t.x, t.y + 7, 66);
                if (!quiet) badge(g, '星纹石碑', t.x, t.y - 68 + bob);
                continue;
            }
            const open = stage >= 7;
            tile(
                g,
                images.ruin,
                4,
                open ? 2 : 1,
                t.x,
                t.y - (open ? 24 : 4),
                98,
            );
            if (stage === 8) continue;
            star(g, r.west, !!(stage & 2), bob);
            star(g, r.east, !!(stage & 4), bob);
            if (open) {
                circle(g, t, RUINS.radius, 'rgba(255,227,58,.35)', GOLD);
                tile(g, images.ruin, 4, 3, t.x, t.y + 15 + bob, 56);
            }
            if (!quiet)
                badge(
                    g,
                    open
                        ? '靠近秘匣'
                        : stage === 1
                          ? '踩亮星印 0/2'
                          : '踩亮星印 1/2',
                    t.x,
                    t.y - (open ? 122 : 106),
                );
        }
    g.restore();
}

export function drawGuide(g: Pen, b: Battle) {
    if (!b.started || !b.hp) return;
    const v = guide(b),
        p = b.player,
        w = b.world,
        target = w.waypoint;
    const q = patrolInfo(w);
    const title =
        b.timer < v.until
            ? v.banner
            : q
              ? q.done
                  ? '返回' + q.camp.name + '领取奖励'
                  : q.stage < 2
                    ? '点亮烽火  ' + q.stage + ' / 2'
                    : (dist(p, q.target) > 185 ? '回到金圈内' : '守住烽火') +
                      '  ' +
                      q.kills +
                      ' / ' +
                      q.goal
              : '';
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (title && !b.warning) badge(g, title, 121, 98);
    // 在星印附近保留交互标记，避免导航箭头盖住星印。
    const atRuin =
        target &&
        dist(p, target) < 170 &&
        v.ruins.some((r) =>
            [r.clue, r.gate, r.west, r.east].some((pt) => dist(pt, target) < 2),
        );
    if (target && dist(p, target) >= 25 && !atRuin) {
        // 在短时移动内复用路径，方向始终由当前坐标计算。
        if (
            !v.next ||
            target !== v.target ||
            b.timer - v.sampled >= 120 ||
            dist(v.point, p) > 32 ||
            dist(p, v.next) < 10
        ) {
            v.next = v.route(w, p, target);
            v.target = target;
            v.sampled = b.timer;
            v.point.x = p.x;
            v.point.y = p.y;
        }
        const a = Math.atan2(v.next.y - p.y, v.next.x - p.x),
            d = dist(p, target);
        const r = Math.max(80, Math.min(d, 126));
        g.translate(195 + Math.cos(a) * r, 345 + Math.sin(a) * r);
        g.beginPath();
        g.arc(0, 0, 15, 0, 7);
        g.fillStyle = INK;
        g.fill();
        g.strokeStyle = '#aafff5';
        g.lineWidth = 1.5;
        g.stroke();
        badge(g, Math.round(d / 10) + ' 米', 0, Math.sin(a) > 0 ? 30 : -30);
        g.rotate(a);
        g.fillStyle = GOLD;
        g.beginPath();
        g.moveTo(10, 0);
        g.lineTo(-7, -8);
        g.lineTo(-4, 0);
        g.lineTo(-7, 8);
        g.closePath();
        g.fill();
    }
    g.restore();
}
