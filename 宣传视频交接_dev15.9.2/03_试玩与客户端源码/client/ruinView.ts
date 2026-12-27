import type { Battle } from '../shared/battle.ts';
import { landmarkAt } from '../shared/landmarks.ts';
import { RUINS } from '../configs/ruins.ts';
import { regionAt, type Position } from '../shared/world.ts';
import { ruinAt, ruinStage, ruinTarget } from '../shared/ruins.ts';
type Pen = CanvasRenderingContext2D;
const images = new Map<string, HTMLImageElement>();
function star(g: Pen, r: number, color: string) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
        const n = i % 2 ? r * 0.39 : r;
        g.lineTo(
            n * Math.cos((Math.PI * i) / 4),
            n * Math.sin((Math.PI * i) / 4),
        );
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = '#fffbdc';
    g.stroke();
}
function relic(g: Pen, name: string, size: number, y: number) {
    let img = images.get(name);
    if (!img) {
        img = new Image();
        img.src = 'client/assets/ruin_' + name + '.svg';
        images.set(name, img);
    }
    g.save();
    g.translate(0, y);
    g.fillStyle = '#17344345';
    g.beginPath();
    g.ellipse(0, 0, size * 0.43, size * 0.112, 0, 0, Math.PI * 2);
    g.fill();
    if (img.naturalWidth) g.drawImage(img, -size / 2, -size * 0.86, size, size);
    else star(g, 15, '#eca734');
    g.restore();
}
function seal(g: Pen, x: number, y: number, lit: boolean, bob: number) {
    g.save();
    g.translate(x, y);
    g.fillStyle = lit ? '#ffdd61ae' : '#2821718f';
    g.strokeStyle = lit ? '#fff6b0' : '#d9faff';
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(0, 0, 25, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = lit ? '#ffe97d' : '#465cb8';
    g.beginPath();
    g.ellipse(0, 0, 19, 11.5, 0, 0, Math.PI * 2);
    g.fill();
    if (lit) {
        g.strokeStyle = '#77552f';
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-7, 0);
        g.lineTo(-2, 5);
        g.lineTo(7, -5);
        g.stroke();
    } else {
        g.translate(0, -7 + bob);
        star(g, 13, '#79dbff');
    }
    g.restore();
}
function tag(g: Pen, title: string, y: number) {
    g.fillStyle = '#192c57e6';
    g.beginPath();
    g.roundRect(-45, y, 90, 20, 10);
    g.fill();
    g.fillStyle = '#fff1a3';
    g.textAlign = 'center';
    g.font = 'bold 12px system-ui';
    g.fillText(title, 0, y + 14);
}
const dist = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);
export function isRuinGoal(b: Battle, goal: Position) {
    const { cx, cy } = regionAt(b.world, goal);
    const r = ruinAt(b.world, cx, cy);
    if (!r) return false;
    const target = ruinTarget(b.world, r);
    return !!target && target.x === goal.x && target.y === goal.y;
}
export function drawRuins(g: Pen, b: Battle, time: number, reduced: boolean) {
    if (b.level < RUINS.unlock) return '';
    const w = b.world,
        p = b.player,
        area = regionAt(w, p);
    const quiet = b.enemies.some((e) => !!e.warning);
    const bob = reduced || quiet ? 0 : Math.sin(time / 360) * 2.3;
    let hint = '';
    for (let x = area.cx - 1; x <= area.cx + 1; x++)
        for (let y = area.cy - 1; y <= area.cy + 1; y++) {
            const r = ruinAt(w, x, y);
            if (!r) continue;
            const stage = ruinStage(w, r),
                clue = !stage;
            const spot = clue ? r.clue : r.gate;
            const block = regionAt(w, spot);
            if (
                block.cx !== x ||
                block.cy !== y ||
                Math.abs(spot.x - p.x) > 300 ||
                Math.abs(spot.y - p.y) > 440
            )
                continue;
            const close = dist(p, spot) < 182;
            g.save();
            g.translate(spot.x, spot.y);
            if (quiet) g.globalAlpha = 0.72;
            if (stage === 8) {
                relic(g, 'open', 98, -24);
                if (close && !quiet && dist(p, spot) > 90) tag(g, '已探索', 15);
            } else if (clue) {
                relic(g, 'clue', 66, 10);
                if (!quiet) tag(g, '星纹石碑', -69 + bob);
                if (close) hint = '靠近石碑，寻找星辉遗迹';
            } else {
                const opened = stage === 7;
                const y0 = r.west.y - spot.y;
                g.strokeStyle = opened ? '#ffe576' : '#ddebff';
                g.lineWidth = 2;
                g.setLineDash([4, 4]);
                g.beginPath();
                g.moveTo(-RUINS.sealOffset, y0);
                g.lineTo(0, -6);
                g.lineTo(RUINS.sealOffset, y0);
                g.stroke();
                g.setLineDash([]);
                relic(g, opened ? 'open' : 'gate', 98, opened ? -24 : -6);
                seal(g, -RUINS.sealOffset, y0, !!(stage & 2), bob);
                seal(g, RUINS.sealOffset, y0, !!(stage & 4), bob);
                if (opened) relic(g, 'cache', 62, 14 + bob);
                if (!quiet) {
                    const yTag = opened ? -135 : -112;
                    const item = landmarkAt(w, x, y);
                    if (
                        item &&
                        Math.abs(item.x - spot.x) < 74 &&
                        Math.abs(item.y - spot.y - yTag - 10) < 44
                    ) {
                        g.translate(item.x > spot.x ? -39 : 39, 0);
                    }
                    tag(
                        g,
                        opened
                            ? '星辉秘匣'
                            : '星印  ' + (stage === 1 ? '0' : '1') + ' / 2',
                        yTag,
                    );
                }
                if (close)
                    hint = opened
                        ? '靠近秘匣领取奖励'
                        : stage === 1
                          ? '走到两侧星印上，解除封印'
                          : '点亮另一枚星印';
            }
            g.restore();
        }
    return quiet ? '' : hint;
}
