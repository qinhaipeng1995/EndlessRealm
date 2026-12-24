import type { Battle, Point } from '../../shared/battle.ts';
import { playerOpen } from '../../shared/navigation.ts';

const RAYS = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * Math.PI) / 12;
    return { angle, x: Math.cos(angle), y: Math.sin(angle) };
});
type Circle = Point & { radius: number; inside: boolean };
type Hint = {
    front: string;
    id: number;
    ray: number;
    circles: Circle[];
    sample: Point;
};
const HINTS = new WeakMap<Battle, Hint>();
const distanceSquared = (p: Point, q: Point) =>
    (p.x - q.x) ** 2 + (p.y - q.y) ** 2;

// 射线必须一次离开所有脚下的圈，且不能穿入其他预警。无可靠直线时不提示。
export function escapeRay(b: Battle) {
    const p = b.player;
    let id = -1;
    if (b.hp > 0)
        for (const e of b.enemies) {
            const w = e.warning;
            if (!e.boss || !w || w.left <= 0 || e.hp <= 0) continue;
            const r2 = w.radius * w.radius;
            if (
                distanceSquared(p, w) <= r2 ||
                w.extras?.some((q) => distanceSquared(p, q) <= r2)
            ) {
                id = e.id;
                break;
            }
        }
    if (id < 0) {
        HINTS.delete(b);
        return;
    }
    let hint = HINTS.get(b);
    if (!hint) {
        hint = {
            front: b.front,
            id,
            ray: -1,
            circles: [],
            sample: { x: 0, y: 0 },
        };
        HINTS.set(b, hint);
    }
    if (hint.front !== b.front || hint.id !== id) {
        hint.ray = -1;
        hint.front = b.front;
        hint.id = id;
    }
    const { circles, sample } = hint;
    let count = 0;
    for (const e of b.enemies) {
        const w = e.warning;
        if (!w || w.left <= 0 || e.hp <= 0) continue;
        for (let i = -1; i < (w.extras?.length ?? 0); i++) {
            const q = i < 0 ? w : w.extras![i];
            const circle = (circles[count++] ??= {
                x: 0,
                y: 0,
                radius: 0,
                inside: false,
            });
            circle.x = q.x - p.x;
            circle.y = q.y - p.y;
            circle.radius = w.radius;
            circle.inside = distanceSquared(p, q) <= w.radius * w.radius;
        }
    }
    let best = -1,
        score = Infinity;
    // 优先检查上一帧方向，若差距不足 8 个单位则保持，避免中心附近来回翻转。
    rays: for (let i = -1; i < RAYS.length; i++) {
        const index = i < 0 ? hint.ray : i;
        if (index < 0 || (i >= 0 && index === hint.ray)) continue;
        const dir = RAYS[index];
        let exit = 0,
            entry = Infinity,
            clearance = 30;
        for (let j = 0; j < count; j++) {
            const c = circles[j];
            const projection = c.x * dir.x + c.y * dir.y;
            const side = c.x * dir.y - c.y * dir.x;
            const square = c.radius * c.radius - side * side;
            if (c.inside)
                exit = Math.max(
                    exit,
                    projection + Math.sqrt(Math.max(0, square)),
                );
            else if (projection > 0) {
                if (square >= 0)
                    entry = Math.min(entry, projection - Math.sqrt(square));
                if (projection < 140)
                    clearance = Math.min(
                        clearance,
                        Math.max(0, Math.abs(side) - c.radius),
                    );
            }
        }
        // 给单手操作留出惯性距离，五点星阵优先走两圈之间。
        const cost =
            exit -
            (i < 0 ? 8 : 0) +
            (30 - clearance) * 0.4 +
            Math.max(0, exit + 50 - entry);
        const reach = Math.max(exit + 6, dir.y < -0.5 ? 91 : 70);
        // 超出局部视野的异常旧档半径不能触发无界采样。
        if (!(reach <= 360) || cost >= score || entry <= reach) continue;
        // 与战斗碰撞使用同一张地图，连同箭头所在的短路段一起检查。
        const steps = Math.ceil(reach / 4);
        for (let j = 1; j <= steps; j++) {
            sample.x = p.x + (dir.x * reach * j) / steps;
            sample.y = p.y + (dir.y * reach * j) / steps;
            if (!playerOpen(b.world, sample)) continue rays;
        }
        score = cost;
        best = index;
    }
    hint.ray = best;
    return best < 0 ? undefined : RAYS[best];
}

// 文字提示和箭头共用当帧选出的方向，避免重复搜索地形。
export function shownEscape(b: Battle) {
    const h = HINTS.get(b);
    return h && h.front === b.front ? RAYS[h.ray] : undefined;
}
export function drawBossEscape(g: CanvasRenderingContext2D, b: Battle, dir = escapeRay(b)): void {
    if (!dir) return;
    g.save();
    g.translate(b.player.x, b.player.y);
    g.rotate(dir.angle);
    g.translate((dir.y < -0.5 ? 71 : 50) + 2 * Math.sin(b.timer / 100), 0);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    for (let x = 0; x <= 10; x += 10) {
        g.moveTo(x, -7);
        g.lineTo(x + 6, 0);
        g.lineTo(x, 7);
    }
    g.strokeStyle = '#075453';
    g.lineWidth = 8;
    g.stroke();
    g.strokeStyle = '#aeffed';
    g.lineWidth = 4;
    g.stroke();
    g.restore();
}
