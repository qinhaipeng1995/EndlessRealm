import { constrain } from './contact.ts';
import type { Enemy } from './waves.ts';
import type { WorldState } from './world.ts';
import { moveActor } from './navigation.ts';
import { WAVES } from '../configs/waves.ts';

const { radius, outline, passes, speed } = WAVES.swarm;
const CELL = 2 * Math.max(...Object.values(radius), ...Object.values(outline));
const order: Enemy[] = [];
const compare = (a: Enemy, b: Enemy) => a.id - b.id;
const heads = new Map<number, number>();

function buffers(size: number) {
    return {
        next: new Int32Array(size),
        r: new Float64Array(size),
        fixed: new Uint8Array(size),
        dx: new Float64Array(size),
        dy: new Float64Array(size),
        remaining: new Float64Array(size),
    };
}
let scratch = buffers(WAVES.maxCount);

function bodyRadius(e: Enemy) {
    const size = e.via ? radius : outline;
    if (e.boss) return size.boss;
    if (e.elite) return size.elite;
    if (e.kind === 'jelly') return size.jelly;
    if (e.kind === 'sprinter') return size.sprinter;
    if (e.kind === 'shell' || e.kind === 'guard') return size.heavy;
    return size.normal;
}

function separate(i: number, j: number) {
    const { r, fixed, dx, dy } = scratch;
    const a = order[i], b = order[j];
    let x = b.x - a.x, y = b.y - a.y;
    const gap = r[i] + r[j];
    const dd = x * x + y * y;
    if (dd >= gap * gap) return;
    // 保持预警和冲锋落点。寻桥者相对普通怪优先，互相之间仍要排队。
    const holdA = fixed[i] || (a.via && !b.via);
    const holdB = fixed[j] || (b.via && !a.via);
    if (holdA && holdB) return;
    const d = Math.sqrt(dd);
    if (!d) {
        const angle = (a.id * 31 + b.id) * 2.39996;
        x = Math.cos(angle);
        y = Math.sin(angle);
    } else if (d < gap * 0.85 && !a.via && !b.via) {
        // 纵队前后夹挤时，纯径向推力可能完全抵消。沿固定侧向分流。
        const side = a.id % 2 ? 0.3 : -0.3;
        const tangent = x * side;
        x -= y * side;
        y += tangent;
    }
    const weight = ((gap - d) * (holdA || holdB ? 1 : 0.5)) / (d || 1);
    if (!holdA) {
        dx[i] -= x * weight;
        dy[i] -= y * weight;
    }
    if (!holdB) {
        dx[j] += x * weight;
        dy[j] += y * weight;
    }
}

// 每个战区同步完成，按编号遍历临时引用，不改原数组索敌与掉落顺序。
export function spreadSwarm(enemies: Enemy[], ms: number, world?: WorldState, players?: {x:number;y:number}[]) {
    if (ms <= 0 || enemies.length < 2) return;
    order.length = 0;
    for (const e of enemies) if (e.hp > 0) order.push(e);
    order.sort(compare);
    const n = order.length;
    if (n > scratch.r.length) scratch = buffers(n);
    const { next, r, fixed, dx, dy, remaining } = scratch;
    remaining.fill((speed * Math.min(ms, 50)) / 1000, 0, n);
    for (let i = 0; i < n; i++) {
        const e = order[i];
        r[i] = bodyRadius(e);
        fixed[i] = e.swing || e.warning || e.cast || e.bottle || e.boss || e.strike?.type === 'dash' ? 1 : 0;
    }
    for (let pass = 0; pass < passes; pass++) {
        heads.clear();
        dx.fill(0, 0, n);
        dy.fill(0, 0, n);
        for (let i = 0; i < n; i++) {
            const a = order[i];
            const cell = Math.floor(a.x / CELL) + Math.floor(a.y / CELL) * 65536;
            // 只查已入格的编号，每对只算一次。远处同键仍按真实距离判定。
            for (let row = -1; row <= 1; row++) {
                for (let col = -1; col <= 1; col++) {
                    const k = cell + row * 65536 + col;
                    for (let j = heads.get(k) ?? -1; j >= 0; j = next[j])
                        separate(i, j);
                }
            }
            next[i] = heads.get(cell) ?? -1;
            heads.set(cell, i);
        }
        let moved = false;
        for (let i = 0; i < n; i++) {
            const length = Math.sqrt(dx[i] ** 2 + dy[i] ** 2);
            if (!remaining[i] || length < 1e-6) continue;
            const step = Math.min(length, remaining[i]);
            remaining[i] -= step;
            const x = dx[i] * (step / length), y = dy[i] * (step / length);
            const e = order[i];
            const ox=e.x,oy=e.y;
            if (world) moveActor(world, e, x, y);
            else {
                e.x += x;
                e.y += y;
            }
            if(players)constrain(e,ox,oy,players,world);
            moved = true;
        }
        if (!moved) break;
    }
    order.length = 0;
}
