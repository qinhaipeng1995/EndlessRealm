import { RUINS } from '../configs/ruins.ts';
import { ruinAt, ruinStage, ruinTarget } from '../shared/ruins.ts';
import {
    CHUNK_SIZE,
    centerOf,
    regionAt,
    terrainHash,
    type WorldState,
    type Position,
} from '../shared/world.ts';
import type { Lost } from '../shared/lost.ts';
import { frontKey, type FrontReport } from '../shared/fronts.ts';
import { discoveredCamps, patrolInfo } from '../shared/camps.ts';
import {
    bridgeY,
    bridgeBand,
    riverX,
    riverIndex,
    CHANNEL,
    safePoint,
} from '../shared/navigation.ts';
import { landmarkAt } from '../shared/landmarks.ts';
import { drawMarker } from './landmarks.ts';
import {
    MAP_ICON,
    marker,
    scenery,
    sprite,
    riverPaint,
    meadow,
    mapSymbol,
} from './mapArt.ts';

type Pen = CanvasRenderingContext2D;
const width = 340,
    height = 362;
function dot(g: Pen, x: number, y: number, r: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
}
function triangle(g: Pen, x: number, y: number, r: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y - r);
    g.lineTo(x + r, y + r);
    g.lineTo(x - r, y + r);
    g.closePath();
    g.fill();
}
function cloud(g: Pen, x: number, y: number, r: number) {
    g.fillStyle = '#ffffff59';
    g.beginPath();
    g.roundRect(x - r, y, r * 2, r * 0.56, r * 0.28);
    g.fill();
    dot(g, x - r * 0.28, y, r * 0.43, '#ffffff47');
    dot(g, x + r * 0.26, y, r * 0.32, '#ffffff47');
}
function terrain(g: Pen, index: number, color: string, seed: number) {
    // 统一在 100×100 的局部坐标绘制区块，含各生态独有的地标轮廓。
    const grad = g.createLinearGradient(15, 0, 82, 96);
    grad.addColorStop(0, '#ffffff4d');
    grad.addColorStop(0.62, '#ffffff00');
    grad.addColorStop(1, '#0c4d5236');
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(0, 0, 100, 100, 9);
    g.fill();
    g.fillStyle = grad;
    g.fill();
    for (let i = 0; i < 18; i++) {
        const n = terrainHash(seed, i, 0);
        const x = 8 + (n % 85),
            y = 8 + ((n >>> 9) % 85);
        dot(g, x, y, 1 + (n % 3), '#13575722');
        dot(g, x - 1, y - 1, n % 3, '#ffffff99');
    }
    if (index < 2) {
        for (let i = 0; i < (index ? 11 : 5); i++) {
            const x = 10 + (terrainHash(seed, 1, i) % 79),
                y = 18 + (terrainHash(seed, 2, i) % 66);
            dot(g, x + 1, y + 4, 6, '#1e634550');
            triangle(g, x, y - 2, 7, '#108466');
            triangle(g, x, y - 7, 5, '#5ad48a');
        }
    } else if (index === 2) {
        for (const x of [29, 51, 73]) {
            g.fillStyle = '#645c8f';
            g.fillRect(x - 7, 34, 14, 32);
            triangle(g, x, 25, 10, '#4c487a');
            dot(g, x, 42, 3, '#ffe396');
        }
        g.fillStyle = '#736799';
        g.fillRect(20, 51, 62, 15);
    } else if (index === 6) {
        for (let i = 5; i >= 0; i--)
            dot(
                g,
                48 + i,
                49 + i,
                6 + i * 5,
                [
                    '#271453',
                    '#493586',
                    '#6654b2',
                    '#aa7fed',
                    '#d1a4ff',
                    '#9666e5',
                ][i],
            );
    } else {
        for (const [x, y, r] of [
            [30, 51, 20],
            [62, 39, 27],
            [77, 65, 15],
        ]) {
            triangle(
                g,
                x,
                y,
                r,
                index === 3 ? '#518ab6' : index === 4 ? '#973f50' : '#be835b',
            );
            triangle(
                g,
                x,
                y - r * 0.57,
                r * 0.44,
                index === 4 ? '#ffca49' : '#fff2d7',
            );
        }
    }
}
type MapPin = Position & {
    kind:
        | 'chest'
        | 'spring'
        | 'origin'
        | 'lost'
        | 'camp'
        | 'bridge'
        | 'patrol'
        | 'ruin';
    label: string;
};
// 打开面板时只扫描已探索区，避免泄露迷雾内的奖励与跨地图信息。
export function mapPins(world: WorldState, lost?: Lost, level = 1): MapPin[] {
    const pins: MapPin[] = [];
    const known = (p: Position) => {
        const { cx, cy } = regionAt(world, p);
        return world.explored[cx + ',' + cy];
    };
    for (const key of Object.keys(world.explored)) {
        const [cx, cy] = key.split(',').map(Number);
        if (!Number.isSafeInteger(cx) || !Number.isSafeInteger(cy)) continue;
        const landmark = landmarkAt(world, cx, cy);
        if (landmark) pins.push(landmark);
        const center = centerOf(cx, cy),
            i = riverIndex(center.x),
            k = bridgeBand(i, center.y);
        const y = bridgeY(i, k),
            x = riverX(world.seed, i, y);
        if (
            Math.abs(x - center.x) <= CHUNK_SIZE / 2 &&
            Math.abs(y - center.y) <= CHUNK_SIZE / 2
        ) {
            const actual = regionAt(world, { x, y });
            if (actual.cx === cx && actual.cy === cy)
                pins.push({
                    kind: 'bridge',
                    x,
                    y,
                    label: i === 0 && k === 0 ? '晨曦石桥' : '溪流木桥',
                });
        }
    }
    for (const camp of discoveredCamps(world)) {
        if (known(camp))
            pins.push({ kind: 'camp', x: camp.x, y: camp.y, label: camp.name });
    }
    const origin = centerOf(0, 0);
    if (known(origin))
        pins.push({ kind: 'origin', ...origin, label: '晨曦谷 · 出生地' });
    for (const chest of lost?.chests ?? []) {
        if (known(chest))
            pins.push({
                kind: 'lost',
                x: chest.x,
                y: chest.y,
                label: '遗失箱 ' + chest.id,
            });
    }
    if (level >= RUINS.unlock) {
        // 出生营地给出东西两条传闻。已探索到的其他石碑也可以追踪。
        const keys = new Set([
            '-1,0',
            '1,0',
            ...Object.keys(world.explored),
            ...Object.keys(world.ruins ?? {}),
        ]);
        for (const key of keys) {
            const [cx, cy] = key.split(',').map(Number);
            const r = ruinAt(world, cx, cy);
            if (!r || r.key !== key) continue;
            const target = ruinTarget(world, r);
            if (!target) continue;
            const stage = ruinStage(world, r);
            pins.push({
                ...target,
                kind: 'ruin',
                label:
                    stage === 0
                        ? '星纹石碑'
                        : stage === 7
                          ? '星辉秘匣'
                          : stage === 1
                            ? '星辉遗迹'
                            : '星印 1/2',
            });
        }
    }
    const patrol = patrolInfo(world);
    if (patrol) {
        // 委托已告知目的地，仅显示坐标旗标，不提前暴露迷雾里的地形与奖励。
        pins.push({
            x: patrol.target.x,
            y: patrol.target.y,
            kind: 'patrol',
            label: patrol.done
                ? '委托 · 回营交付'
                : patrol.stage === 2
                  ? '委托 · 守住烽火'
                  : '委托 · 烽火 ' + (patrol.stage + 1),
        });
    }
    return pins;
}
function symbol(
    g: Pen,
    item: MapPin,
    p: Position,
    selected: boolean,
    world: WorldState,
) {
    const colors = {
        origin: '#0c9b92',
        ruin: '#4457aa',
        patrol: '#6453bf',
        camp: '#f79b45',
        bridge: '#99624b',
        lost: '#c84d84',
        chest: '#fff6e8',
        spring: '#f2fffe',
    };
    dot(g, p.x, p.y + 2, 13, '#123e4438');
    dot(g, p.x, p.y, selected ? 15 : 12, selected ? '#ffbf40' : 'white');
    dot(g, p.x, p.y, 10, colors[item.kind]);
    g.save();
    g.translate(p.x, p.y);
    g.fillStyle = 'white';
    g.strokeStyle = 'white';
    g.lineWidth = 1.5;
    g.lineCap = 'round';
    switch (item.kind) {
        case 'ruin':
            g.beginPath();
            g.fillStyle = '#ffe77f';
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4,
                    r = i % 2 ? 3 : 8;
                g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            g.fill();
            break;
        case 'patrol':
            g.fillRect(-4, -6, 1.8, 13);
            g.beginPath();
            g.moveTo(-3, -6);
            g.lineTo(6, -2);
            g.lineTo(-3, 1);
            g.fill();
            break;
        case 'chest':
        case 'spring':
            drawMarker(g, item.kind, 0, 0, 0.4, regionAt(world, item).index);
            break;
        case 'lost':
            g.fillRect(-7, -4, 14, 9);
            g.fillStyle = colors.lost;
            g.fillRect(-7, -1, 14, 1.5);
            g.fillRect(-1.5, -2, 3, 4);
            break;
        case 'origin':
            triangle(g, 0, -3, 6, 'white');
            g.fillRect(-4, -1, 8, 6);
            g.fillStyle = colors.origin;
            g.fillRect(-1, 2, 2, 4);
            break;
        case 'camp':
            triangle(g, 0, 0, 6, 'white');
            triangle(g, 0, 3, 3, colors.camp);
            break;
        case 'bridge':
            g.rotate(-0.32);
            for (let n = -5; n <= 5; n += 3) g.fillRect(n, -4, 2, 8);
            g.fillRect(-7, -4, 14, 1);
            g.fillRect(-7, 3, 14, 1);
    }
    g.restore();
}
function waterways(g: Pen, world: WorldState, center: Position, scale: number) {
    const i = riverIndex(center.x);
    const left = center.x - CHUNK_SIZE / 2,
        top = center.y - CHUNK_SIZE / 2;
    g.save();
    g.beginPath();
    g.rect(0, 0, scale, scale);
    g.clip();
    g.scale(scale / CHUNK_SIZE, scale / CHUNK_SIZE);
    g.beginPath();
    let start = true;
    for (let y = top - 40; y <= top + CHUNK_SIZE + 40; y += 10) {
        const x = riverX(world.seed, i, y);
        if (!Number.isFinite(x)) {
            start = true;
            continue;
        }
        if (start) g.moveTo(x - left, y - top);
        else g.lineTo(x - left, y - top);
        start = false;
    }
    riverPaint(g, CHANNEL);
    g.restore();
}
// 只在已探索区块内描边，不推测迷雾内的地形、怪物和波次。
function frontEdges(g: Pen, cx: number, cy: number, size: number) {
    const key = frontKey(centerOf(cx, cy));
    const edge = (dx: number, dy: number, x: number, y: number) => {
        if (frontKey(centerOf(cx + dx, cy + dy)) === key) return;
        g.moveTo(x, y);
        g.lineTo(x + Math.abs(dy) * size, y + Math.abs(dx) * size);
    };
    g.beginPath();
    edge(-1, 0, 0, 0);
    edge(1, 0, size, 0);
    edge(0, -1, 0, 0);
    edge(0, 1, 0, size);
    g.strokeStyle = '#35556e';
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = '#ffdf78';
    g.lineWidth = 2;
    g.setLineDash([6, 3]);
    g.stroke();
}
export function showMap(
    panel: HTMLElement,
    world: WorldState,
    player: Position,
    close: () => void,
    lost?: Lost,
    report: FrontReport = {},
    level = 1,
) {
    panel.innerHTML = `<div class="world-map">
        <header><div>世界地图<small></small></div><button data-do="exit">返回</button></header>
        <div class="sheet"><canvas width="680" height="724" aria-label="探索地图"></canvas>
            <div class="guide">拖动查看 · 轻触标记目的地</div>
            <div class="tools"><button data-do="in" aria-label="放大">+</button><button data-do="out" aria-label="缩小">−</button><button data-do="home" class="center">定位</button></div>
        </div>
        <nav><button data-do="origin">回家</button><button data-do="camp">营地</button><button data-do="bridge">桥梁</button><button data-do="lost">遗失箱</button><button data-do="patrol">委托</button><button data-do="ruin">遗迹</button></nav>
        <footer><div class="place"></div><div class="distance"></div></footer>
        <div class="front-rule">黄线分区 · 各区独立推进怪潮，无人时暂停</div>
        <div class="actions"><button data-do="goal">看目标</button><button data-do="clear">清除</button><button class="go" data-do="set">设为目的地</button></div>
    </div>`;
    const canvas = panel.querySelector('canvas')!;
    const sheet = new Image();
    let art: HTMLImageElement | undefined;
    sheet.onload = () => {
        art = sheet;
        if (canvas.isConnected) paint();
    };
    sheet.src = 'client/assets/map_sprites.webp';
    const frame = new Image();
    frame.onload = () => {
        if (canvas.isConnected) paint();
    };
    frame.src = 'client/assets/map_frame.webp';
    const g = canvas.getContext('2d')!;
    const button = (id: string) =>
        panel.querySelector<HTMLButtonElement>('[data-do="' + id + '"]')!;
    const current = regionAt(world, player);
    panel.querySelector('small')!.textContent =
        current.name +
        ' · 已探索 ' +
        Object.keys(world.explored).length +
        ' 区块';
    let center = { ...player },
        target = { ...(world.waypoint ?? player) },
        scale = 114;
    const project = (p: Position) => ({
        x: width / 2 + ((p.x - center.x) * scale) / CHUNK_SIZE,
        y: height / 2 + ((p.y - center.y) * scale) / CHUNK_SIZE,
    });
    const unproject = (p: Position) => ({
        x: center.x + ((p.x - width / 2) * CHUNK_SIZE) / scale,
        y: center.y + ((p.y - height / 2) * CHUNK_SIZE) / scale,
    });
    const pins = mapPins(world, lost, level);
    const byBlock = new Map<string, MapPin[]>();
    for (const item of pins) {
        const r = regionAt(world, item),
            key = r.cx + ',' + r.cy;
        if (!byBlock.has(key)) byBlock.set(key, []);
        byBlock.get(key)!.push(item);
    }
    const landmarks: MapPin[] = [];
    const distanceToPlayer = (p: Position) =>
        Math.hypot(player.x - p.x, player.y - p.y);
    for (const kind of [
        'origin',
        'camp',
        'bridge',
        'lost',
        'patrol',
        'ruin',
    ] as const) {
        const items = pins
            .filter((p) => p.kind === kind)
            .sort(
                (a, b) =>
                    Number(a.label === '星纹石碑') -
                        Number(b.label === '星纹石碑') ||
                    distanceToPlayer(a) - distanceToPlayer(b),
            );
        const control = button(kind);
        control.hidden = items.length === 0;
        if (!items.length) continue;
        let cursor = 0;
        control.onclick = () => {
            const item = items[cursor];
            cursor = (cursor + 1) % items.length;
            target = { x: item.x, y: item.y };
            center = { ...target };
            paint();
        };
    }
    function paint() {
        landmarks.length = 0;
        g.setTransform(2, 0, 0, 2, 0, 0);
        const water = g.createLinearGradient(0, 0, 0, height);
        water.addColorStop(0, '#a6dae3');
        water.addColorStop(1, '#74b8c8');
        g.fillStyle = water;
        g.fillRect(0, 0, width, height);
        const { cx, cy } = regionAt(world, center);
        const n = Math.ceil((height * 0.5) / scale) + 1;
        for (let i = -n; i <= n; i++)
            for (let j = -n; j <= n; j++) {
                const x = cx + i,
                    y = cy + j;
                const data = centerOf(x, y),
                    p = project(data);
                const seed = terrainHash(world.seed, x, y);
                const items = byBlock.get(x + ',' + y);
                if (items) landmarks.push(...items);
                if (!world.explored[x + ',' + y]) {
                    if (art) {
                        sprite(g, art, 12, p.x, p.y, scale * 1.3);
                        continue;
                    }
                    cloud(g, p.x, p.y, scale * (0.19 + (seed % 8) * 0.01));
                    cloud(
                        g,
                        p.x + scale * 0.38,
                        p.y - scale * 0.37,
                        scale * 0.13,
                    );
                    continue;
                }
                const r = regionAt(world, data);
                g.save();
                g.translate(p.x - scale / 2, p.y - scale / 2);
                g.scale(scale / 100, scale / 100);
                if (frame.naturalWidth && r.index < 2)
                    meadow(g, frame, x, y, r.index);
                else if (art) scenery(g, art, r.index, r.color, seed);
                else terrain(g, r.index, r.color, seed);
                g.restore();
                g.save();
                g.translate(p.x - scale / 2, p.y - scale / 2);
                waterways(g, world, data, scale);
                frontEdges(g, x, y, scale);
                g.restore();
                if (scale >= 86) {
                    g.textAlign = 'center';
                    g.font = 'bold 12px system-ui';
                    g.strokeStyle = '#174449ad';
                    g.lineWidth = 4;
                    g.lineJoin = 'round';
                    g.strokeText(r.name, p.x, p.y + scale * 0.35);
                    g.fillStyle = 'white';
                    g.fillText(r.name, p.x, p.y + scale * 0.35);
                }
            }
        const a = project(player),
            b = project(target);
        const dist = Math.round(
            Math.hypot(player.x - target.x, player.y - target.y),
        );
        if (dist > 0) {
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(b.x, b.y);
            g.strokeStyle = '#fffbe4';
            g.lineWidth = 3;
            g.setLineDash([5, 5]);
            g.stroke();
            g.setLineDash([]);
            dot(g, b.x, b.y, 10, 'white');
            dot(g, b.x, b.y, 7, '#f48138');
            dot(g, b.x, b.y, 3, '#ffe7a4');
        }
        let landmarkLabel = '';
        for (const item of landmarks) {
            const selected = item.x === target.x && item.y === target.y;
            if (selected) landmarkLabel = item.label;
            if (art) {
                const p = project(item);
                if (selected) {
                    dot(g, p.x, p.y, 21, '#ffca29');
                    dot(g, p.x, p.y, 18, '#fff6cf');
                }
                if (
                    frame.naturalWidth &&
                    mapSymbol(
                        g,
                        frame,
                        MAP_ICON[item.kind],
                        p.x,
                        p.y,
                        selected
                            ? 48
                            : Math.min(43, Math.max(23, scale * 0.35)),
                    )
                )
                    continue;
                marker(
                    g,
                    art,
                    MAP_ICON[item.kind],
                    p.x,
                    p.y,
                    selected ? 43 : Math.min(40, Math.max(23, scale * 0.35)),
                );
            } else symbol(g, item, project(item), selected, world);
        }
        const near = landmarks.some(
            (p) => (distanceToPlayer(p) * scale) / CHUNK_SIZE < 22,
        );
        if (art) marker(g, art, 14, a.x, a.y, near ? 24 : 38);
        else {
            dot(g, a.x, a.y, near ? 8 : 15, '#12a4ce42');
            dot(g, a.x, a.y, near ? 6 : 10, 'white');
            dot(g, a.x, a.y, near ? 4 : 7, '#067bad');
        }
        const r = regionAt(world, target);
        if (!landmarkLabel)
            landmarkLabel =
                byBlock
                    .get(r.cx + ',' + r.cy)
                    ?.find((i) => i.x === target.x && i.y === target.y)
                    ?.label ?? '';
        const label = world.explored[r.cx + ',' + r.cy]
            ? (landmarkLabel || r.name) + ' · 危险 ' + r.danger
            : (landmarkLabel || '迷雾区域') + ' · 危险未知';
        const place = panel.querySelector('.place')!;
        const coords = document.createElement('small');
        coords.textContent =
            'X ' + Math.round(target.x) + '　Y ' + Math.round(target.y);
        place.replaceChildren(document.createTextNode(label), coords);
        const area = document.createElement('small');
        const status = world.explored[r.cx + ',' + r.cy]
            ? report[frontKey(target)]
            : undefined;
        panel.querySelector('.front-rule')!.textContent = status
            ? '第 ' +
              status.wave +
              ' 波 · ' +
              (status.health !== undefined
                  ? '首领生命 ' + status.health + '%'
                  : status.phase === 'rest'
                    ? '波次间隔'
                    : '怪潮') +
              '　黄线分区 · 无人暂停'
            : '黄线分区 · 各区独立推进怪潮，无人时暂停';
        area.textContent = world.explored[r.cx + ',' + r.cy]
            ? '区域 (' + frontKey(target) + ')'
            : '区域未知';
        panel
            .querySelector('.distance')!
            .replaceChildren(
                dist ? '直线 ' + Math.round(dist / 10) + 'm' : '当前位置',
                area,
            );
        button('goal').hidden = button('clear').hidden = !world.waypoint;
        button('set').disabled = dist === 0;
        button('set').textContent = dist ? '设为目的地' : '轻触地图选点';
    }
    function zoom(k: number) {
        scale = Math.max(40, Math.min(312, scale * k));
        paint();
    }
    button('exit').onclick = close;
    button('in').onclick = () => zoom(1.35);
    button('out').onclick = () => zoom(1 / 1.35);
    button('home').onclick = () => {
        center = { ...player };
        target = { ...player };
        paint();
    };
    button('goal').onclick = () => {
        if (world.waypoint) {
            center = { ...world.waypoint };
            target = { ...center };
            paint();
        }
    };
    button('clear').onclick = () => {
        delete world.waypoint;
        button('home').click();
    };
    button('set').onclick = () => {
        world.waypoint = safePoint(world, target);
        close();
    };
    canvas.onwheel = (e) => {
        e.preventDefault();
        zoom(e.deltaY > 0 ? 0.85 : 1.18);
    };
    const local = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        return {
            x: ((e.clientX - r.left) * width) / r.width,
            y: ((e.clientY - r.top) * height) / r.height,
        };
    };
    let drag:
        | { id: number; start: Position; origin: Position; moved: boolean }
        | undefined;
    const pointers = new Map<number, Position>();
    let pinch:
        | { anchor: Position; distance: number; scale: number }
        | undefined;
    function fingers() {
        const [a, b] = pointers.values();
        return {
            middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
            distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        };
    }
    canvas.onpointerdown = (e) => {
        if (pointers.size >= 2) return;
        canvas.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, local(e));
        if (pointers.size === 2) {
            const { middle, distance } = fingers();
            pinch = { anchor: unproject(middle), distance, scale };
            drag = undefined;
            return;
        }
        drag = {
            id: e.pointerId,
            start: local(e),
            origin: center,
            moved: false,
        };
    };
    canvas.onpointermove = (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, local(e));
        if (pinch) {
            const { middle, distance } = fingers();
            scale = Math.min(
                312,
                Math.max(40, (pinch.scale * distance) / pinch.distance),
            );
            center = {
                x:
                    pinch.anchor.x -
                    ((middle.x - width / 2) * CHUNK_SIZE) / scale,
                y:
                    pinch.anchor.y -
                    ((middle.y - height / 2) * CHUNK_SIZE) / scale,
            };
            paint();
            return;
        }
        if (!drag || drag.id !== e.pointerId) return;
        const p = local(e),
            dx = drag.start.x - p.x,
            dy = drag.start.y - p.y;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        center = {
            x: drag.origin.x + (dx * CHUNK_SIZE) / scale,
            y: drag.origin.y + (dy * CHUNK_SIZE) / scale,
        };
        paint();
    };
    canvas.onpointerup = (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        if (!drag.moved) {
            const tap = local(e);
            target = unproject(tap);
            let nearest = 18;
            for (const item of landmarks) {
                const q = project(item);
                const d = Math.hypot(tap.x - q.x, tap.y - q.y);
                if (d <= nearest) {
                    nearest = d;
                    target = { x: item.x, y: item.y };
                }
            }
        }
        drag = undefined;
        paint();
    };
    canvas.onlostpointercapture = (e) => {
        if (!pointers.delete(e.pointerId)) return;
        pinch = undefined;
        if (pointers.size === 1) {
            const [id, start] = pointers.entries().next().value!;
            drag = { id, start, origin: center, moved: true };
        }
        if (drag?.id === e.pointerId) drag = undefined;
    };
    paint();
}
