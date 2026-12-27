import { bossDrops, nearbyDrops, type Drop } from '../../shared/drops.ts';
import { WAVES } from '../../configs/waves.ts';
import {
    bagSize,
    comparePiece,
    jobName,
    pieceName,
} from '../../shared/equipment.ts';
import { GEAR } from '../../configs/equipment.ts';
import type { Battle } from '../../shared/battle.ts';
import { frontKey, reportFronts } from '../../shared/fronts.ts';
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
import { label, pill } from './hud.ts';

export type MapAction = 'close' | 'camp' | 'clear' | { target: Position };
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
function tile(g: Pen, b: Battle, cx: number, cy: number, scale: number) {
    const key = cx + ',' + cy,
        seed = terrainHash(b.world.seed, cx, cy);
    if (!b.world.explored[key]) {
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
        else dot(g, x, y - 5, 2.5, area.index === 4 ? '#ffb434' : '#ffface');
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
    g.lineCap = 'round';
    g.lineWidth = (CHANNEL * 200) / S;
    g.strokeStyle = '#a3f4ed';
    g.stroke();
    g.lineWidth = (CHANNEL * 155) / S;
    g.strokeStyle = '#41b8e0';
    g.stroke();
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
    private zoom = 2;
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
                    Math.abs(x - CX) <= HALF + 12 &&
                    Math.abs(y - CROWN_OFFSET - CY) <= HALF + 12
                );
            });
        }
        return this.visible;
    }
    private selectedDrop?: Drop;
    private sampled = -Infinity;
    private refreshLoot(b: Battle, force = false) {
        if (!force && b.timer >= this.sampled && b.timer - this.sampled < 250)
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
        this.trophies = this.loot.filter((d) => d.boss);
        this.viewZoom = -1;
        if (this.selectedDrop) {
            const current = this.selectedDrop;
            const next = this.loot.find(
                (d) => d.id === current.id && d.piece?.id === current.piece?.id,
            );
            if (this.selected === this.selectedDrop)
                this.selected = next ?? { ...b.player };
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
        this.selected = b.world.waypoint ?? this.center;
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
                [b.front || frontKey(b.player)]: b,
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
        if (Math.abs(y - 632) < 26) {
            if (Math.abs(x - 94) < 68 && b.world.waypoint) return 'clear';
            if (this.selectedDrop && this.selected === this.selectedDrop) {
                this.refreshLoot(b, true);
                if (!this.selectedDrop) return;
            }
            if (Math.abs(x - 267) < 94 && distance(this.selected, b.player) > 1)
                return { target: { x: this.selected.x, y: this.selected.y } };
        }
        if (Math.abs(y - 440) < 23) {
            const i = Math.round((x - 56) / 69);
            if (i === 0) return 'camp';
            const p = this.nearest[i - 1];
            if (p) this.center = this.selected = p;
            return;
        }
        if (Math.abs(x - CX) > HALF || Math.abs(y - CY) > HALF) return;
        if (Math.abs(y - 382) < 23) {
            if (Math.abs(x - 49) < 23) {
                this.zoom = Math.max(0, this.zoom - 1);
                return;
            }
            if (Math.abs(x - 96) < 23) {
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
            if (Math.abs(x - 338) < 27) {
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
        if (!d || d.moved || Math.abs(x - CX) > HALF || Math.abs(y - CY) > HALF)
            return;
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
    draw(g: Pen, b: Battle) {
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(12,45,60,.65)';
        g.fillRect(-1000, -1000, 2390, 2693);
        pill(g, 10, 6, 370, 681, 26, '#e0f5ee');
        label(g, '世界地图', 85, 35, 22, INK);
        label(g, '已探索 ' + this.explored + ' 个区块', 228, 36, 14, TEAL, 151);
        const btn = (
            x: number,
            y: number,
            w: number,
            text: string,
            bg = PAPER,
            fg = INK,
            size = 14,
        ) => {
            pill(g, x - w / 2, y - 20, w, 40, 14, bg);
            label(g, text, x, y, size, fg, w - 5);
        };
        btn(348, 34, 42, '×', PAPER, INK, 24);
        const sc = ZOOM[this.zoom],
            r = Math.ceil(HALF / sc) + 1;
        const { cx, cy } = regionAt(b.world, this.center);
        g.save();
        pill(g, 24, 67, 342, 342, 18, '#4b7b87');
        g.clip();
        for (let i = cx - r; i <= cx + r; i++)
            for (let j = cy - r; j <= cy + r; j++) {
                const p = this.project(centerOf(i, j));
                if (
                    Math.abs(p.x - CX) > HALF + sc / 2 ||
                    Math.abs(p.y - CY) > HALF + sc / 2
                )
                    continue;
                g.save();
                g.translate(p.x - sc / 2, p.y - sc / 2);
                g.scale(sc / 100, sc / 100);
                tile(g, b, i, j, sc);
                g.restore();
            }
        this.refreshLoot(b);
        const drop =
            this.selected === this.selectedDrop ? this.selectedDrop : undefined;
        const piece = drop?.piece;
        const target = this.project(this.selected),
            player = this.project(b.player);
        const dist = distance(this.selected, b.player);
        if (dist > 1) {
            g.beginPath();
            g.moveTo(player.x, player.y);
            g.lineTo(target.x, target.y);
            g.strokeStyle = '#fff7cf';
            g.lineWidth = 2;
            g.stroke();
        }
        let pinLabel = '';
        for (const pin of this.pins) {
            const same = distance(pin, this.selected) < 0.1;
            if (same) pinLabel = pin.label;
            const { x, y } = this.project(pin);
            if (Math.abs(x - CX) > HALF + 15 || Math.abs(y - CY) > HALF + 15)
                continue;
            const [name, color] = MARKERS[pin.kind];
            dot(g, x, y + 1, 13, 'rgba(9,60,68,.3)');
            dot(g, x, y, 12, PAPER);
            dot(g, x, y, 10, color);
            label(g, name, x, y, 12, PAPER);
        }
        dot(g, player.x, player.y, 7, PAPER);
        dot(g, player.x, player.y, 5, '#007fdb');
        if (dist > 1) {
            g.strokeStyle = '#fff8d8';
            g.lineWidth = 5;
            g.beginPath();
            g.arc(target.x, target.y, 15, 0, Math.PI * 2);
            g.stroke();
            g.lineWidth = 3;
            g.strokeStyle = '#ed7b16';
            g.stroke();
        }
        for (const item of this.visibleTrophies()) {
            const { x, y } = this.project(item);
            crown(g, x, y - CROWN_OFFSET);
        }
        btn(49, 382, 41, '−', PAPER, this.zoom ? INK : '#9aafb5', 21);
        btn(
            96,
            382,
            41,
            '+',
            PAPER,
            this.zoom < ZOOM.length - 1 ? INK : '#9aafb5',
            21,
        );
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
        btn(338, 382, 49, '我');
        g.restore();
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
        pill(g, 24, 472, 342, 117, 17, PAPER);
        const a = regionAt(b.world, this.selected),
            known = b.world.explored[a.cx + ',' + a.cy];
        const status = known && this.report[frontKey(this.selected)];
        label(
            g,
            (piece
                ? GEAR.qualities[piece.quality] +
                  ' · ' +
                  jobName(pieceName(piece), b.job)
                : pinLabel || (known ? a.name : '迷雾区域')) +
                (known ? ' · 危险 ' + a.danger : ' · 危险未知'),
            195,
            495,
            18,
            INK,
            320,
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
            195,
            528,
            14,
            TEAL,
            320,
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
            195,
            561,
            14,
            INK,
            320,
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
                : '拖动查看远方 · 蓝点是你 · 橙圈是选中地点',
            195,
            670,
            13,
            INK,
            330,
        );
        g.restore();
    }
}
