import type { Battle, Point } from '../../shared/battle.ts';
import { foot, span, zoneX, zoneY } from '../../shared/boundaries.ts';
import { planRoute } from '../../shared/route.ts';
import { campAt } from '../../shared/camps.ts';
import { regionAt } from '../../shared/world.ts';
import { riverX, riverIndex, bridgeBand, bridgeY } from '../../shared/navigation.ts';
import type { Peer } from '../partyView.ts';
import type { Paper } from './adventureArt.ts';
import { white, teal } from './adventureArt.ts';
type Project = (p: Point) => Point;
type Pen = CanvasRenderingContext2D;
export function dot(g: Pen, x: number, y: number, r: number, c: string) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
    g.lineWidth = r > 5 ? 2 : 1.2;
    g.strokeStyle = white;
    g.stroke();
}
const pathCache = new WeakMap<Battle, { key:string; to: Point; px: number; py: number; points: Point[] }>();
function directions(b: Battle, to: Point) {
    const prev = pathCache.get(b);
    const key=JSON.stringify(b.world.danger);
    if (prev && prev.key===key && prev.to === to && Math.hypot(prev.px - b.player.x, prev.py - b.player.y) < 18)
        return prev.points;
    const points = planRoute(b.world, b.player, to);
    pathCache.set(b, { points, key, to, px: b.player.x, py: b.player.y });
    return points;
}
export function chart(
    g: Pen,
    b: Battle,
    project: Project,
    peers: readonly Peer[],
    small: boolean,
    to?: Point,
) {
    g.save();
    const home = project(b.player);
    const color = (x: number, y: number, r: number, c: string) => dot(g, x, y, r, c);
    const x0 = zoneX(b.player.x) * span + 195,
        y0 = zoneY(b.player.y) * span + 345;
    const corner = project({ x: x0 - span / 2, y: y0 - span / 2 }),
        far = project({ x: x0 + span / 2, y: y0 + span / 2 });
    g.strokeStyle = '#864923';
    g.lineWidth = 4;
    g.strokeRect(corner.x, corner.y, far.x - corner.x, far.y - corner.y);
    g.strokeStyle = '#ffe787';
    g.lineWidth = 2;
    g.setLineDash([6, 5]);
    g.strokeRect(corner.x, corner.y, far.x - corner.x, far.y - corner.y);
    g.setLineDash([]);
    if (to) {
        g.beginPath();
        g.moveTo(home.x, home.y);
        for (const step of directions(b, to)) {
            const p = project(step);
            g.lineTo(p.x, p.y);
        }
        g.lineWidth = small ? 4 : 7;
        g.strokeStyle = '#fffde5';
        g.stroke();
        g.lineWidth = small ? 2 : 3.5;
        g.strokeStyle = teal;
        g.stroke();
    }
    for(const t of b.world.danger??[]){
        const m=regionAt(b.world,t);
        if(!b.world.explored[m.cx+','+m.cy])continue;
        const p=project(t);
        g.save();g.translate(p.x,p.y);g.scale(small?.66:1,small?.66:1);
        g.beginPath();g.moveTo(0,-10);g.lineTo(-9,7);g.lineTo(9,7);g.closePath();
        g.fillStyle='#ffca4b';g.fill();g.strokeStyle='#813319';g.lineWidth=1.7;g.stroke();
        g.fillStyle='#813319';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText('!',0,5);g.restore();
    }
    const cells = new Set<number>();
    for (const e of b.enemies) {
        if (e.hp <= 0) continue;
        const p = project(e);
        if (
            small
                ? Math.hypot(p.x - 57, p.y - 119) > 48
                : p.x < 0 || p.x > 390 || p.y < 35 || p.y > 490
        )
            continue;
        const r = regionAt(b.world, e);
        if (!b.world.explored[r.cx + ',' + r.cy]) continue;
        const k = Math.round(p.x / 8) * 1000 + Math.round(p.y / 8);
        if (!e.boss && !e.elite && cells.has(k)) continue;
        cells.add(k);
        if (e.boss) {
            g.textAlign = 'center';
            g.fillStyle = '#9e3620';
            g.font = 'bold 20px sans-serif';
            g.fillText('♛', p.x, p.y);
        } else if (e.elite) {
            g.save();
            g.translate(p.x, p.y);
            g.rotate(Math.PI / 4);
            g.fillStyle = '#ac45d4';
            g.fillRect(-5, -5, 10, 10);
            g.strokeStyle = white;
            g.lineWidth = 1.5;
            g.strokeRect(-5, -5, 10, 10);
            g.restore();
        } else color(p.x, p.y, small ? 2.8 : 4.5, '#ef5136');
    }
    for (const m of peers) {
        const p = project(m.player);
        color(p.x, p.y, small ? 6 : 10, '#097dba');
        g.fillStyle = white;
        g.textAlign = 'center';
        g.font = 'bold ' + (small ? 9 : 13) + 'px sans-serif';
        g.fillText(String(m.seat), p.x, p.y);
    }
    const s = b.world.spirit;
    if (s && !s.away && !s.fallback && s.until > b.timer) {
        const p = project(s);
        color(p.x, p.y, small ? 6 : 10, '#04ab85');
    }
    g.translate(home.x, home.y);
    g.rotate(b.heading + Math.PI / 2);
    const r = small ? 9 : 14;
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(0.73 * r, 0.8 * r);
    g.lineTo(0, 0.45 * r);
    g.lineTo(-0.73 * r, 0.8 * r);
    g.closePath();
    g.fillStyle = '#079add';
    g.fill();
    g.strokeStyle = white;
    g.lineWidth = 2;
    g.stroke();
    g.restore();
}
export function miniMap(d: Paper, peers: readonly Peer[], open: () => void, local = -1) {
    const { b, g } = d,
        at = b.player;
    g.save();
    dot(g, 57, 119, 46, '#acd976');
    g.clip();
    const project = (p: Point) => ({ x: 57 + (p.x - at.x) * 0.147, y: 119 + (p.y - at.y) * 0.147 });
    if (local < 0) {
        const i = riverIndex(at.x);
        g.beginPath();
        for (let n = -330; n <= 345; n += 15) {
            const y = at.y + n,
                p = project({ x: riverX(b.world.seed, i, y), y });
            g.lineTo(p.x, p.y);
        }
        for (const [w, c] of [
            [13, '#ffedac'],
            [10, '#2ac1ce'],
            [6, '#63dde0'],
        ] as const) {
            g.lineWidth = w;
            g.strokeStyle = c;
            g.stroke();
        }
        const k = bridgeBand(i, at.y),
            y = bridgeY(i, k),
            pt = project({ x: riverX(b.world.seed, i, y), y });
        d.box(pt.x - 9, pt.y - 4, 18, 8, 2, '#f8c870', '#ebaa6a', '#85542c');
        const a = regionAt(b.world, at);
        for (let x = a.cx - 1; x <= a.cx + 1; x++)
            for (let y = a.cy - 1; y <= a.cy + 1; y++) {
                if (!b.world.explored[x + ',' + y]) continue;
                const camp = campAt(b.world, x, y);
                if (!camp) continue;
                const p = project(camp);
                dot(g, p.x, p.y, 13, '#189f7766');
                d.cut('camp', 0, 2, p.x - 11, p.y - 11, 22);
            }
        chart(g, b, project, peers, true, b.world.waypoint);
    } else {
        g.beginPath();
        g.moveTo(57, 119);
        g.lineTo(local % 2 ? 78 : 36, local < 2 ? 98 : 137);
        g.strokeStyle = teal;
        g.lineWidth = 3;
        g.stroke();
        for (let i = 0; i < 4; i++) d.friend(i, i % 2 ? 65 : 23, i < 2 ? 84 : 125, 27);
        dot(g, 57, 119, 5, '#068dde');
    }
    g.restore();
    d.badge(48, 64, 19, 19, '北', '', 11);
    d.badge(15, 151, 85, 25, '▧  地图', '', 13);
    d.hit(10, 66, 96, 112, open);
}
export function zoneEdge(g: Pen, b: Battle) {
    const o = foot(b.player);
    const x = zoneX(b.player.x) * span + 195,
        y = zoneY(b.player.y) * span + 345 + o.y - b.player.y;
    g.save();
    g.strokeStyle = '#67421b99';
    g.lineWidth = 5;
    const box = () =>
        g.strokeRect(195 + x - span / 2 - b.player.x, 345 + y - span / 2 - b.player.y, span, span);
    box();
    g.strokeStyle = '#ffe079';
    g.lineWidth = 2;
    g.setLineDash([8, 6]);
    box();
    g.setLineDash([]);
    // 营地安全圈已随场景绘在人物和建筑下方。
    g.restore();
}
export function routeArrow(g: Pen, b: Battle, angle: number, distance: number) {
    if (
        b.warning ||
        b.enemies.some(
            (e) =>
                e.warning &&
                Math.hypot(e.warning.x - b.player.x, e.warning.y - b.player.y) <
                    e.warning.radius + 150,
        )
    )
        return;
    const r = Math.min(distance, 148);
    if (r < 55) return;
    g.save();
    g.translate(195, 345);
    g.rotate(angle);
    g.shadowColor = '#155223';
    g.shadowBlur = 3;
    for (let x = 52; x < r - 22; x += 14) dot(g, x, 0, 1.65, '#faffd9');
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(r - 13, -12);
    g.lineTo(r, 0);
    g.lineTo(r - 13, 12);
    g.strokeStyle = '#247554';
    g.lineWidth = 8;
    g.stroke();
    g.strokeStyle = '#fbffb7';
    g.lineWidth = 5;
    g.stroke();
    g.restore();
}
