import {
    playerOpen as isWalkable,
    safePlayer as safePoint,
    bridgeTarget,
} from './navigation.ts';
import type { WorldState, Position } from './world.ts';

const step = 20,
    limit = 54,
    side = limit * 2 + 1;
const dist = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);
function clear(w: WorldState, a: Position, b: Position) {
    for (const t of w.danger??[]) {
        const from={x:a.x,y:a.y+28},to={x:b.x,y:b.y+28};
        const x=b.x-a.x,y=b.y-a.y;
        const dot=(from.x-t.x)*x+(from.y-t.y)*y;
        if(dist(from,t)<=t.r+9&&dot>=0&&dist(to,t)>dist(from,t))continue;
        const f=Math.max(0,Math.min(1,-dot/(x*x+y*y||1)));
        if(Math.hypot(from.x+f*x-t.x,from.y+f*y-t.y)<=t.r+9)return false;
    }
    const n = Math.ceil(dist(a, b) / 2);
    for (let i = 1; i <= n; i++)
        if (
            !isWalkable(w, {
                x: a.x + ((b.x - a.x) * i) / n,
                y: a.y + ((b.y - a.y) * i) / n,
            })
        )
            return false;
    return true;
}
// 以当前位置为中心的局部导航。每次只搜索约两座桥的距离，避免导航到远区时无限扩大。
export function planRoute(w: WorldState, p: Position, to: Position) {
    const d = dist(p, to);
    const goal =
        d > 780
            ? safePoint(w, {
                  x: p.x + (780 * (to.x - p.x)) / d,
                  y: p.y + (780 * (to.y - p.y)) / d,
              })
            : isWalkable(w, to)
              ? to
              : safePoint(w, to);
    if (clear(w, p, goal)) return [goal];
    const start = limit * side + limit,
        queue = [start],
        parents = new Int32Array(side * side).fill(-1);
    parents[start] = start;
    const point = (id: number) => ({
        x: p.x + ((id % side) - limit) * step,
        y: p.y + (Math.floor(id / side) - limit) * step,
    });
    let end = -1;
    for (let i = 0; i < queue.length; i++) {
        const id = queue[i],
            a = point(id);
        if (dist(a, goal) < 32 && clear(w, a, goal)) {
            end = id;
            break;
        }
        for (const k of [id - 1, id + 1, id - side, id + side]) {
            if (
                k < 0 ||
                k >= parents.length ||
                parents[k] !== -1 ||
                Math.abs((id % side) - (k % side)) > 1
            )
                continue;
            if (!clear(w, a, point(k))) continue;
            parents[k] = id;
            queue.push(k);
        }
    }
    if (end < 0) return [bridgeTarget(w, p, goal)];
    const path = [goal];
    while (end !== start) {
        path.push(point(end));
        end = parents[end];
    }
    return path.reverse();
}
export function navigator() {
    let prior = '',seed = -1,
        target: Position | undefined,
        route: Position[] = [];
    let last: Position | undefined;
    return (w: WorldState, p: Position, to: Position) => {
        const key=(w.danger??[]).map(t=>t.x+','+t.y).join('|');
        if (
            key!==prior || w.seed !== seed ||
            target !== to ||
            !route.length ||
            !last ||
            dist(p, last) > 350
        ) {
            prior=key;seed = w.seed;
            target = to;
            last = { ...p };
            route = planRoute(w, p, to);
        }
        if (!clear(w, p, route[0])) {
            route = planRoute(w, p, to);
            last = { ...p };
        }
        for (let i = Math.min(route.length - 1, 10); i > 0; i--) {
            if (clear(w, p, route[i])) {
                route.splice(0, i);
                break;
            }
        }
        if (route.length === 1 && dist(p, route[0]) < 15 && route[0] !== to)
            last = undefined;
        return route[0];
    };
}
