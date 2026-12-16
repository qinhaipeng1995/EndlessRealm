import type { Enemy } from './waves.ts';
import type { WorldState } from './world.ts';
import { moveActor } from './navigation.ts';
import { WAVES } from '../configs/waves.ts';

const { spacing, speed } = WAVES.swarm;
const order: Enemy[] = [];
let dx = new Float64Array(WAVES.maxCount),
    dy = new Float64Array(WAVES.maxCount);
const compare = (a: Enemy, b: Enemy) => a.x - b.x || a.id - b.id;

// 每个战区同步完成。先算全部偏移再移动，原数组顺序仍决定索敌与掉落。
export function spreadSwarm(enemies: Enemy[], ms: number, world?: WorldState) {
    if (ms <= 0 || enemies.length < 2) return;
    order.length = 0;
    for (const e of enemies) if (e.hp > 0) order.push(e);
    order.sort(compare);
    const n = order.length;
    if (n > dx.length) {
        dx = new Float64Array(n);
        dy = new Float64Array(n);
    }
    dx.fill(0, 0, n);
    dy.fill(0, 0, n);
    for (let i = 0; i < n; i++) {
        const a = order[i];
        for (let j = i + 1; j < n; j++) {
            const b = order[j];
            let x = b.x - a.x,
                y = b.y - a.y;
            if (x >= spacing) break;
            const dd = x * x + y * y;
            if (dd >= spacing * spacing) continue;
            const d = Math.sqrt(dd);
            if (d === 0) {
                // 完全重叠时用敌人编号取固定方向，不消费掉落随机数。
                const angle = (a.id * 31 + b.id) * 2.39996;
                x = Math.cos(angle);
                y = Math.sin(angle);
            }
            const weight = ((spacing - d) * 0.5) / (d || 1);
            dx[i] -= x * weight;
            dy[i] -= y * weight;
            dx[j] += x * weight;
            dy[j] += y * weight;
        }
    }
    const limit = (speed * Math.min(ms, 50)) / 1000;
    for (let i = 0; i < n; i++) {
        const e = order[i];
        if (
            e.warning ||
            e.boss ||
            e.via ||
            e.strike?.type === 'dash' ||
            (!dx[i] && !dy[i])
        )
            continue;
        const ratio = Math.min(1, limit / Math.hypot(dx[i], dy[i]));
        const x = dx[i] * ratio,
            y = dy[i] * ratio;
        if (world) moveActor(world, e, x, y);
        else {
            e.x += x;
            e.y += y;
        }
    }
    order.length = 0;
}
