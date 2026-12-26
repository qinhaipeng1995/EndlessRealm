import {chart} from './adventureMap.ts';
import { foot } from '../../shared/boundaries.ts';
import { CAMPS } from '../../configs/camps.ts';
import type {Peer} from '../partyView.ts';
import { bossDrops, nearbyDrops, dropTime, type Drop } from '../../shared/drops.ts';
import { timeBadge } from '../dropTime.ts';
import { wardrobeCell } from '../wardrobeItems.ts';
import { WAVES } from '../../configs/waves.ts';
import {
    bagSize,
    comparePiece,
    jobName,
    pieceName,
} from '../../shared/equipment.ts';
import { GEAR } from '../../configs/equipment.ts';
import type { Battle } from '../../shared/battle.ts';
import { frontKey, playerFront, reportFronts } from '../../shared/fronts.ts';
import {
    riverIndex,
    riverX,
    CHANNEL,
    safePoint,
} from '../../shared/navigation.ts';
import {
    CHUNK_SIZE as S,
    centerOf,
    regionAt,
    terrainHash,
    type Position,
} from '../../shared/world.ts';
import { mapPins } from '../worldMap.ts';
import {
    MAP_ICON,
    marker,
    scenery,
    sprite,
    riverPaint,
    meadow,
    mapSymbol,
} from '../mapArt.ts';
import { label, pill } from './hud.ts';

export type MapAction = 'close' | 'camp' | 'clear' | { target: Position & { dropId?: number; pieceId?: number } };
type Pin = ReturnType<typeof mapPins>[number];
type Pen = CanvasRenderingContext2D;
const CX = 195,
    CY = 238,
    HALF = 171,
    INK = '#19445d',
    TEAL = '#067c78',
    PAPER = '#fcfff8';
const MARKERS = {
    camp: ['营', '#bc621b'],
    chest: ['宝', '#a16b25'],
    lost: ['失', '#b23961'],
    spring: ['泉', '#1283a8'],
    patrol: ['巡', '#8546bb'],
    ruin: ['星', '#444f9d'],
    origin: ['家', '#097064'],
    bridge: ['桥', '#935436'],
};
const QUICK = ['camp', 'lost', 'patrol', 'ruin'] as const;
const NAMES = ['营地列表', '近营', '遗失箱', '巡查', '遗迹'];
const ZOOM = [50, 76, 112, 165, 245];
const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);
function exploredDrop(b: Battle, d: Drop) {
    const { cx, cy } = regionAt(b.world, d);
    return !!b.world.explored[cx + ',' + cy];
}
const CROWN_OFFSET = 21;
function crown(g: Pen, x: number, y: number) {
    dot(g, x, y, 12, '#fff4b4');
    dot(g, x, y, 10.5, '#753755');
    g.fillStyle = '#ffdb52';
    g.beginPath();
    g.moveTo(x - 5, y + 5);
    g.lineTo(x - 7, y - 4);
    g.lineTo(x - 3, y - 1);
    g.lineTo(x, y - 6);
    g.lineTo(x + 3, y - 1);
    g.lineTo(x + 7, y - 4);
    g.lineTo(x + 5, y + 5);
    g.fill();
    dot(g, x, y + 2, 1.5, '#d34a40');
}
function dot(g: Pen, x: number, y: number, r: number, color: string) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
}
function tile(
    g: Pen,
    b: Battle,
    cx: number,
    cy: number,
    scale: number,
    img?: HTMLImageElement,
    frame?: HTMLImageElement,
) {
    const key = cx + ',' + cy,
        seed = terrainHash(b.world.seed, cx, cy);
    if (!b.world.explored[key]) {
        if (img) return scenery(g, img, -1, '', seed);
        pill(g, 0, 0, 100, 100, 6, '#66939b');
        for (let i = 0; i < 4; i++) {
            const h = terrainHash(seed, i, 0),
                x = 16 + (h % 64),
                y = 16 + ((h >>> 9) % 64);
            dot(g, x, y, 10, 'rgba(203,240,237,.12)');
            dot(g, x + 7, y + 4, 7, 'rgba(222,243,235,.13)');
        }
        return;
    }
    const center = centerOf(cx, cy),
        area = regionAt(b.world, center);
    if (frame && area.index < 2) meadow(g, frame, cx, cy, area.index);
    else if (img) scenery(g, img, area.index, area.color, seed);
    else {
        pill(g, 0, 0, 100, 100, 6, area.color);
        const sun = g.createLinearGradient(0, 0, 75, 100);
        sun.addColorStop(0, 'rgba(255,255,248,.34)');
        sun.addColorStop(1, 'rgba(1,47,65,.14)');
        g.fillStyle = sun;
        g.fill();
        const shadows = [
            '#49a15f',
            '#176b59',
            '#735789',
            '#689dc6',
            '#a2483c',
            '#ad793e',
            '#573882',
        ];
        for (let i = 0; i < (area.index === 1 ? 15 : 7); i++) {
            const n = terrainHash(seed, i, 1),
                x = 10 + (n % 80),
                y = 13 + ((n >>> 10) % 78);
            dot(g, x, y + 3, 5, 'rgba(18,72,71,.17)');
            g.fillStyle = shadows[area.index];
            g.beginPath();
            g.moveTo(x - 6, y + 3);
            g.lineTo(x, y - 8);
            g.lineTo(x + 6, y + 3);
            g.fill();
            if (area.index < 2)
                dot(g, x - 1, y - 4, 4, area.index ? '#61bc7e' : '#b8e877');
            else
                dot(g, x, y - 5, 2.5, area.index === 4 ? '#ffb434' : '#ffface');
        }
    }
    const i = riverIndex(center.x);
    g.save();
    g.beginPath();
    g.rect(0, 0, 100, 100);
    g.clip();
    g.beginPath();
    let started = false;
    for (let k = -4; k <= 104; k += 2) {
        const x =
            50 +
            (100 *
                (riverX(b.world.seed, i, center.y + ((k - 50) * S) / 100) -
                    center.x)) /
                S;
        if (!Number.isFinite(x)) {
            started = false;
            continue;
        }
        if (started) g.lineTo(x, k);
        else g.moveTo(x, k);
        started = true;
    }
    riverPaint(g, (CHANNEL * 100) / S);
    if (img && frame) {
        for (let n = 0; n < 6; n++) {
            const h = terrainHash(seed, n, 4);
            const y = 8 + n * 16 + (h % 6);
            const river = riverX(
                b.world.seed,
                i,
                center.y + ((y - 50) * S) / 100,
            );
            const x =
                50 +
                (100 * (river - center.x + (h % 2 ? 1 : -1) * CHANNEL)) / S;
            if (x > 0 && x < 100)
                sprite(g, img, n % 3 ? 11 : 10, x, y, 8 + (h % 6));
        }
    }
    g.restore();
    const home = frontKey(center);
    g.beginPath();
    for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
    ]) {
        if (frontKey(centerOf(cx + dx, cy + dy)) === home) continue;
        const x = dx === 1 ? 100 : 0,
            y = dy === 1 ? 100 : 0;
        g.moveTo(x, y);
        g.lineTo(x + Math.abs(dy) * 100, y + Math.abs(dx) * 100);
    }
    g.lineWidth = 250 / scale;
    g.strokeStyle = '#ffdb60';
    g.stroke();
}

export class WorldMap {
    private center: Position;
    private selected: Position;
    lostAt(b:Battle){
        return b.lost.chests.find(c=>distance(this.selected,c)<.1);
    }
    private zoom = 3;
    private drag?: { x: number; y: number; base: Position; moved: boolean };
    private pins: Pin[];
    private nearest: (Pin | undefined)[];
    private report: ReturnType<typeof reportFronts>;
    private explored: number;
    private loot: Drop[] = [];
    private trophies: Drop[] = [];
    private visible: Drop[] = [];
    private viewX = NaN;
    private viewY = NaN;
    private viewZoom = -1;
    private visibleTrophies() {
        if (
            this.viewZoom !== this.zoom ||
            this.viewX !== this.center.x ||
            this.viewY !== this.center.y
        ) {
            this.viewZoom = this.zoom;
            this.viewX = this.center.x;
            this.viewY = this.center.y;
            this.visible = this.trophies.filter((item) => {
                const { x, y } = this.project(item);
                return (
                    Math.abs(x - CX) <= CX + 12 &&
                    Math.abs(y - CROWN_OFFSET - CY) <= HALF + 12
                );
            });
        }
        return this.visible;
    }
    private selectedDrop?: Drop;
    private sampled = -Infinity;
    private firstExpiry = Infinity;
    private ended = '';
    private endedUntil = 0;
    private refreshLoot(b: Battle, force = false) {
        if (!force && (b.drops.clockMs ?? 0) < this.firstExpiry &&
            b.timer >= this.sampled && b.timer - this.sampled < 250)
            return;
        this.sampled = b.timer;
        const items = nearbyDrops(
            b.drops,
            b.player,
            GEAR.ground.visibleRadius,
        ).filter((d) => d.piece && !d.boss && exploredDrop(b, d));
        // 只遍历当前世界的首领掉落索引，普通装备仍受战场可见半径限制。
        for (const d of bossDrops(b.drops).values())
            if (d.boss && d.piece && exploredDrop(b, d)) items.push(d);
        this.loot = items.sort(
            (a, c) =>
                c.piece!.quality - a.piece!.quality ||
                Number(!!c.boss) - Number(!!a.boss) ||
                distance(a, b.player) - distance(c, b.player) ||
                a.id - c.id,
        );
        this.firstExpiry = Infinity;
        for (const d of items) this.firstExpiry = Math.min(this.firstExpiry, d.expiresAt ?? Infinity);
        this.trophies = this.loot.filter((d) => d.boss);
        this.viewZoom = -1;
        if (this.selectedDrop) {
            const current = this.selectedDrop;
            const next = this.loot.find(
                (d) => d.id === current.id && d.piece?.id === current.piece?.id,
            );
            if (this.selected === this.selectedDrop) {
                this.selected = next ?? { ...b.player };
                if (!next && !dropTime(b.drops, current)) {
                    this.ended = b.inventory.items.some(p => p.id === current.piece?.id)
                        ? '装备已拾取' : '装备已消失';
                    this.endedUntil = b.timer + 1800;
                    this.center = this.selected;
                }
            }
            this.selectedDrop = next;
        }
    }
    focusBoss(b: Battle, pieceId: number): boolean {
        this.refreshLoot(b, true);
        const drop = this.trophies.find((d) => d.piece?.id === pieceId);
        if (!drop) return false;
        this.drag = undefined;
        this.center = this.selected = this.selectedDrop = drop;
        return true;
    }
    constructor(b: Battle, report?: ReturnType<typeof reportFronts>) {
        this.refreshLoot(b);
        this.center = { ...b.player };
        const goal = b.world.waypoint;
        this.selectedDrop = this.loot.find(d => d.id === goal?.dropId && d.piece?.id === goal.pieceId);
        this.selected = this.selectedDrop ?? goal ?? this.center;
        this.pins = mapPins(b.world, b.lost, b.level);
        this.nearest = QUICK.map((kind) =>
            this.pins.reduce<Pin | undefined>(
                (best, p) =>
                    p.kind === kind &&
                    (!best || distance(b.player, p) < distance(b.player, best))
                        ? p
                        : best,
                undefined,
            ),
        );
        this.report =
            report ??
            reportFronts({
                ...b.resting,
                [b.front || playerFront(b.player)]: b,
            });
        this.explored = Object.keys(b.world.explored).length;
    }
    private project(p: Position) {
        const k = ZOOM[this.zoom] / S;
        return {
            x: CX + (p.x - this.center.x) * k,
            y: CY + (p.y - this.center.y) * k,
        };
    }
    start(x: number, y: number, b: Battle): MapAction | undefined {
        this.drag = undefined;
        if (Math.abs(x - 348) < 24 && Math.abs(y - 34) < 24) return 'close';
        if (Math.abs(y - 640) < 27) {
            if (Math.abs(x - 89) < 74 && b.world.waypoint) return 'clear';
            if (this.selectedDrop && this.selected === this.selectedDrop) {
                this.refreshLoot(b, true);
                if (!this.selectedDrop) return;
            }
            if (Math.abs(x - 272) < 105 && distance(this.selected, b.player) > 1) {
                const d = this.selectedDrop;
                const mark = d && this.selected === d && d.piece?.id !== 1
                    ? { dropId: d.id, pieceId: d.piece?.id } : {};
                return { target: { x: this.selected.x, y: this.selected.y, ...mark } };
            }
        }
        if (Math.abs(y - 434) < 27) {
            const i = Math.round((x - 48) / 75);
            if (i === 0) return 'camp';
            const p = this.nearest[i - 1];
            if (p) this.center = this.selected = p;
            return;
        }
        if (Math.abs(x - CX) > CX || y < 55 || y > 405) return;
        if (Math.abs(y - 375) < 24) {
            if (x >= 9 && x <= 49) {
                this.zoom = Math.max(0, this.zoom - 1);
                return;
            }
            if (x > 49 && x <= 104) {
                this.zoom = Math.min(ZOOM.length - 1, this.zoom + 1);
                return;
            }
            if (Math.abs(x - 182) < 57 && this.loot.length) {
                const current =
                    this.selected === this.selectedDrop
                        ? this.loot.indexOf(this.selectedDrop)
                        : -1;
                this.center =
                    this.selected =
                    this.selectedDrop =
                        this.loot[(current + 1) % this.loot.length];
                return;
            }
            if (Math.abs(x - 350) < 33) {
                this.center = this.selected = { ...b.player };
                return;
            }
            if (b.world.waypoint && Math.abs(x - 278) < 30) {
                this.center = this.selected = b.world.waypoint;
                return;
            }
        }
        this.drag = { x, y, base: this.center, moved: false };
    }
    move(x: number, y: number) {
        const d = this.drag;
        if (!d || (!d.moved && Math.hypot(x - d.x, y - d.y) < 6)) return;
        d.moved = true;
        const k = S / ZOOM[this.zoom];
        this.center = {
            x: d.base.x + (d.x - x) * k,
            y: d.base.y + (d.y - y) * k,
        };
    }
    end(x: number, y: number, b: Battle): MapAction | undefined {
        this.move(x, y);
        const d = this.drag;
        this.drag = undefined;
        if (!d || d.moved || Math.abs(x - CX) > CX || y < 55 || y > 405) return;
        this.refreshLoot(b, true);
        let nearest: Drop | undefined,
            closest = 17;
        for (const item of this.visibleTrophies()) {
            const point = this.project(item);
            const dist = Math.hypot(point.x - x, point.y - CROWN_OFFSET - y);
            if (dist < closest) {
                nearest = item;
                closest = dist;
            }
        }
        if (nearest) {
            this.selected = this.selectedDrop = nearest;
            return;
        }
        const k = S / ZOOM[this.zoom],
            at = {
                x: this.center.x + (x - CX) * k,
                y: this.center.y + (y - CY) * k,
            };
        let best = 19 * k,
            hit: Pin | undefined;
        for (const pin of this.pins) {
            const dist = distance(pin, at);
            if (dist <= best) {
                best = dist;
                hit = pin;
            }
        }
        this.selected = hit ?? safePoint(b.world, at);
    }
    draw(g: Pen, b: Battle, img?: HTMLImageElement, frame?: HTMLImageElement, peers: readonly Peer[] = [], wardrobe?: HTMLImageElement) {
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#ede8d7';
        g.fillRect(-1000, -1000, 2390, 2693);
        const card = (
            x: number,
            y: number,
            w: number,
            h: number,
            fill: string,
        ) => {
            pill(g, x, y + 3, w, h, 15, '#67582f33');
            pill(g, x, y, w, h, 15, '#fffef4');
            const gloss = g.createLinearGradient(x, y, x, y + h);
            gloss.addColorStop(
                0,
                fill === TEAL ? '#0db8aa' : fill === PAPER ? '#ffffff' : fill,
            );
            gloss.addColorStop(1, fill === PAPER ? '#fff5df' : fill);
            pill(g, x + 1, y + 1, w - 2, h - 2, 14, gloss);
        };
        if (!frame) {
            card(7, 7, 376, 52, PAPER);
            if (img) sprite(g, img, 13, 32, 32, 36);
            label(g, '世界地图', 99, 34, 22, INK);
            label(
                g,
                '已探索 ' + this.explored + ' 个区块',
                228,
                36,
                14,
                TEAL,
                151,
            );
        }
        const btn = (
            x: number,
            y: number,
            w: number,
            text: string,
            bg = PAPER,
            fg = INK,
            size = 14,
        ) => {
            card(x - w / 2, y - 20, w, 40, bg);
            label(g, text, x, y, size, fg, w - 5);
        };
        if (!frame) btn(348, 34, 42, '×', PAPER, INK, 24);
        const sc = ZOOM[this.zoom],
            r = Math.ceil(HALF / sc) + 1;
        const { cx, cy } = regionAt(b.world, this.center);
        g.save();
        pill(g, 0, 54, 390, 355, 1, '#d0e3e5');
        g.clip();
        for (let i = cx - r; i <= cx + r; i++)
            for (let j = cy - r; j <= cy + r; j++) {
                const p = this.project(centerOf(i, j));
                if (
                    Math.abs(p.x - CX) > CX + sc / 2 ||
                    Math.abs(p.y - CY) > 185 + sc / 2
                )
                    continue;
                g.save();
                g.translate(p.x - sc / 2, p.y - sc / 2);
                g.scale(sc / 100, sc / 100);
                tile(g, b, i, j, sc, img, frame);
                g.restore();
            }
        this.refreshLoot(b);
        const drop =
            this.selected === this.selectedDrop ? this.selectedDrop : undefined;
        const piece = drop?.piece;
        const target = this.project(this.selected),
            player = this.project(b.player);
        const dist = distance(this.selected, b.player);
        let pinLabel = '',
            detail = 0;
        for (const pin of this.pins) {
            const same = distance(pin, this.selected) < 0.1;
            if (same) {
                pinLabel = pin.label;
                detail = MAP_ICON[pin.kind];
            }
            const { x, y } = this.project(pin);
            if (Math.abs(x - CX) > CX + 25 || Math.abs(y - CY) > HALF + 25)
                continue;
            if (frame) {
                if (same && dist > 1) {
                    g.save();
                    g.translate(x, y + 7);
                    g.scale(1, 0.64);
                    g.beginPath();
                    g.arc(0, 0, 30, 0, Math.PI * 2);
                    g.shadowColor = '#ffcb00';
                    g.shadowBlur = 16;
                    g.lineWidth = 6;
                    g.strokeStyle = '#ffbf00';
                    g.stroke();
                    g.lineWidth = 2;
                    g.strokeStyle = '#ffffdf';
                    g.stroke();
                    g.restore();
                }
                const size =
                    pin.kind === 'chest' || pin.kind === 'lost'
                        ? 38
                        : pin.kind === 'ruin'
                          ? 66
                          : pin.kind === 'bridge'
                            ? 50
                            : 57;
                if (
                    mapSymbol(
                        g,
                        frame,
                        MAP_ICON[pin.kind],
                        x,
                        y,
                        same ? 58 : size * Math.min(1, sc / 154),
                    )
                )
                    continue;
            }
            if (img) {
                marker(
                    g,
                    img,
                    MAP_ICON[pin.kind],
                    x,
                    y,
                    same ? 44 : Math.min(43, Math.max(24, sc * 0.39)),
                );
                continue;
            }
            const [name, color] = MARKERS[pin.kind];
            dot(g, x, y + 1, 13, 'rgba(9,60,68,.3)');
            dot(g, x, y, 12, PAPER);
            dot(g, x, y, 10, color);
            label(g, name, x, y, 12, PAPER);
        }
        if (dist > 1) {
            if (!frame || !pinLabel) {
                g.strokeStyle = '#fff8d8';
                g.lineWidth = 5;
                g.beginPath();
                g.arc(target.x, target.y, 21, 0, Math.PI * 2);
                g.stroke();
                g.lineWidth = 3;
                g.strokeStyle = '#ffbd1a';
                g.save();
                g.shadowColor = '#ffc000';
                g.shadowBlur = 10;
                g.stroke();
                g.restore();
            }
            if (
                pinLabel &&
                target.y > 120 &&
                target.y < 400 &&
                target.x > 0 &&
                target.x < 390
            ) {
                const mid = Math.min(318, Math.max(72, target.x));
                const width = Math.min(132, 18 + pinLabel.length * 13);
                card(mid - width / 2, target.y - 54, width, 22, PAPER);
                g.fillStyle = '#fff5df';
                g.beginPath();
                g.moveTo(mid - 5, target.y - 33);
                g.lineTo(mid, target.y - 25);
                g.lineTo(mid + 6, target.y - 33);
                g.fill();
                label(g, pinLabel, mid, target.y - 43, 12, INK, width - 9);
            }
        }
        for (const item of this.visibleTrophies()) {
            const { x, y } = this.project(item);
            crown(g, x, y - CROWN_OFFSET);
        }
        // 地标与人物同坐标时仍须看得见本人与队友。
        chart(g,b,p=>this.project(p),peers,false,dist>1?this.selected:undefined);
        if (frame) {
            g.restore();
            g.save();
            g.drawImage(
                frame,
                0,
                0,
                frame.width,
                (frame.width * 1386) / 780,
                0,
                0,
                390,
                693,
            );
            label(
                g,
                '已探索 ' + this.explored + ' 个区块',
                248,
                33,
                15,
                '#00736e',
                108,
            );
            for (let i = 0; i < 4; i++)
                if (!this.nearest[i])
                    pill(g, 91 + 73.4 * i, 409, 68, 49, 14, '#fff8ec60');
            // 为逐件定位留出下排热区，图例随掉落列表收起后归位。
            const lx = this.loot.length ? 195 : 168, ly = this.loot.length ? 86 : 374;
            pill(g, lx - 74, ly - 15, 148, 30, 13, '#133d48ec');
            label(g, '● 怪物', lx - 48, ly, 12, '#ffb799', 45);
            label(g, '◆ 精英', lx, ly, 12, '#eac6ff', 45);
            label(g, '┅ 区界', lx + 48, ly, 12, '#ffe397', 45);
            if (!this.zoom) pill(g, 14, 358, 32, 31, 10, '#fff8ec91');
            if (this.zoom === ZOOM.length - 1)
                pill(g, 53, 358, 32, 31, 10, '#fff8ec91');
        } else {
            btn(30, 375, 37, '−', PAPER, this.zoom ? INK : '#9aafb5', 21);
            btn(
                72,
                375,
                37,
                '+',
                PAPER,
                this.zoom < ZOOM.length - 1 ? INK : '#9aafb5',
                21,
            );
            btn(348, 375, 49, '◎', PAPER, INK, 24);
        }
        if (b.timer < this.endedUntil) {
            pill(g, 114, 134, 162, 30, 15, '#10384b');
            label(g, this.ended, 195, 149, 14, '#ffecae');
        }
        if (this.loot.length)
            btn(
                182,
                382,
                112,
                drop && this.loot.length > 1
                    ? '换一件 ' +
                          (this.loot.indexOf(drop) + 1) +
                          '/' +
                          this.loot.length
                    : '地面装备 ' + this.loot.length,
                '#ffe39a',
                INK,
                13,
            );
        if (b.world.waypoint) btn(278, 382, 60, '目的地');
        g.restore();
        if (!frame) {
            if (img)
                NAMES.forEach((name, i) => {
                    const x = 56 + i * 69;
                    card(x - 32, 414, 64, 52, i ? PAPER : TEAL);
                    sprite(g, img, [0, 15, 2, 4, 5][i], x, 429, 31);
                    label(
                        g,
                        name,
                        x,
                        455,
                        13,
                        i === 0 ? PAPER : this.nearest[i - 1] ? INK : '#698485',
                        60,
                    );
                });
            else
                NAMES.forEach((name, i) =>
                    btn(
                        56 + i * 69,
                        440,
                        65,
                        name,
                        i === 0 ? TEAL : PAPER,
                        i === 0 ? PAPER : this.nearest[i - 1] ? INK : '#98b3b6',
                        13,
                    ),
                );
            card(7, 475, 376, 210, PAPER);
        }
        const a = regionAt(b.world, this.selected),
            known = b.world.explored[a.cx + ',' + a.cy];
        const status = known && this.report[frontKey(this.selected)];
        if (frame) {
            if (!known || detail !== 0 || !pinLabel || piece) {
                pill(g, 14, 480, 148, 126, 12, '#fcf8ee');
                const id = piece ? 1 : !known ? 12 : pinLabel ? detail : 13;
                if (piece && wardrobe?.width) {
                    const tile = wardrobe.width / 5, i = wardrobeCell(piece, b.isMage);
                    g.drawImage(wardrobe, i % 5 * tile, Math.floor(i / 5) * tile,
                        tile, tile, 52, 484, 70, 70);
                } else if (img) sprite(g, img, id, 87, 533, 90);
                else mapSymbol(g, frame, id, 87, 533, 80);
                if (drop) timeBadge(g, dropTime(b.drops, drop), 87, 572, true);
            }
            const title = piece
                ? GEAR.qualities[piece.quality] +
                  ' · ' +
                  jobName(pieceName(piece), b.job)
                : pinLabel || (known ? a.name : '迷雾区域');
            label(g, title, 231, 505, 21, '#092f4d', 111);
            label(
                g,
                known ? '危险 ' + a.danger : '未知',
                343,
                505,
                14,
                '#834306',
                42,
            );
            g.textAlign = 'left';
            label(
                g,
                known&&pinLabel&&detail===0?'安全区　·　'+Math.round(dist/10)+' 米':'X  ' +
                    Math.round(this.selected.x) +
                    '    Y  ' +
                    Math.round(this.selected.y),
                178,
                536,
                17,
                TEAL,
                189,
            );
            const state = known&&pinLabel&&detail===0?(distance(this.selected,foot(b.player))<=CAMPS.radius?'已到达营地':'沿绿色路线返回营地'):piece
                ? bagSize(b.inventory) >= GEAR.capacity
                    ? '背包已满，请先腾出空位'
                    : comparePiece(b.inventory, piece)
                : status
                  ? '第 ' +
                    status.wave +
                    ' 波 · ' +
                    (status.health !== undefined
                        ? '首领生命 ' + status.health + '%'
                        : status.phase === 'rest'
                          ? '波次间隔'
                          : '怪潮')
                  : known
                    ? '区域尚未开启怪潮'
                    : '到达后揭开迷雾';
            label(g, state, 178, 565, 16, '#092f4d', 193);
            g.textAlign = 'center';
            if (!b.world.waypoint) pill(g, 18, 619, 141, 46, 20, '#fff9ec44');
            if (dist <= 1) {
                pill(g, 169, 616, 206, 51, 21, '#80a9a5');
                label(g, '轻触地图选点', 272, 642, 18, PAPER);
            }
            if (piece || this.trophies.length || (b.world.waypoint&&(!pinLabel||detail!==0))) {
                label(
                    g,
                    (drop?.boss
                        ? WAVES.monsters[drop.boss].name + '掉落 · '
                        : '') +
                        (dist < 1
                            ? '当前位置'
                            : '直线 ' + Math.round(dist / 10) + ' 米') +
                        (this.trophies.length ? ' · 皇冠是首领掉落' : ''),
                    195,
                    605,
                    12,
                    INK,
                    344,
                );
            }
            g.restore();
            return;
        }
        if (drop) timeBadge(g, dropTime(b.drops, drop), 195, 595, true);
        const illustrated = img && !piece;
        if (illustrated) {
            sprite(
                g,
                img,
                known ? (pinLabel ? detail : a.index === 0 ? 0 : 13) : 12,
                65,
                535,
                103,
            );
            pill(g, 120, 490, 2, 88, 1, '#ded6bb');
        }
        label(
            g,
            (piece
                ? GEAR.qualities[piece.quality] +
                  ' · ' +
                  jobName(pieceName(piece), b.job)
                : pinLabel || (known ? a.name : '迷雾区域')) +
                (known ? ' · 危险 ' + a.danger : ' · 危险未知'),
            illustrated ? 250 : 195,
            503,
            18,
            INK,
            illustrated ? 238 : 320,
        );
        label(
            g,
            (drop?.boss ? WAVES.monsters[drop.boss].name + '掉落 · ' : '') +
                'X ' +
                Math.round(this.selected.x) +
                '    Y ' +
                Math.round(this.selected.y) +
                '     ' +
                (dist < 1
                    ? '当前位置'
                    : '直线 ' + Math.round(dist / 10) + ' 米'),
            illustrated ? 250 : 195,
            535,
            14,
            TEAL,
            illustrated ? 238 : 320,
        );
        label(
            g,
            piece
                ? bagSize(b.inventory) >= GEAR.capacity
                    ? '背包已满，请先腾出空位'
                    : comparePiece(b.inventory, piece)
                : status
                  ? '第 ' +
                    status.wave +
                    ' 波 · ' +
                    (status.health !== undefined
                        ? '首领生命 ' + status.health + '%'
                        : status.phase === 'rest'
                          ? '波次间隔'
                          : '怪潮') +
                    '   黄线分区 · 无人暂停'
                  : known
                    ? '区域尚未开启怪潮'
                    : '到达后揭开迷雾',
            illustrated ? 250 : 195,
            567,
            14,
            INK,
            illustrated ? 238 : 320,
        );
        btn(
            94,
            632,
            136,
            '取消导航',
            PAPER,
            b.world.waypoint ? INK : '#8da8a9',
        );
        btn(
            267,
            632,
            187,
            dist > 1 ? '设为目的地' : '轻触地图选点',
            dist > 1 ? TEAL : '#85aaac',
            PAPER,
            16,
        );
        label(
            g,
            this.trophies.length
                ? '皇冠是首领掉落 · 点地面装备逐件定位'
                : '拖动查看远方 · 蓝色是你 · 金圈是选中地点',
            195,
            670,
            13,
            INK,
            330,
        );
        g.restore();
    }
}
