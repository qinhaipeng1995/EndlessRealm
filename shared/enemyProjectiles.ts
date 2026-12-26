import {blockedLine} from './boundaries.ts';
import type {WorldState} from './world.ts';
import type { Enemy } from './waves.ts';
import { RANGED as R } from '../configs/ranged.ts';

type Point = { x: number; y: number };
export type Shooter = 'bean' | 'bat';
export type Cast = { angle: number; left: number };
export type Missile = Point & {
    vx: number; vy: number; left: number; damage: number;
    source: Enemy;
};

export function release(shots: Missile[], e: Enemy, angle: number, damage: number) {
    const spec = R[e.ranged!];
    if (shots.length + spec.spread.length > R.cap) return;
    const source = { ...e, cast: undefined };
    for (const offset of spec.spread) {
        const a = angle + offset;
        shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * spec.velocity,
            vy: Math.sin(a) * spec.velocity, left: R.duration, damage, source });
    }
}

// 检查整段轨迹，选沿射线最先相交的玩家。同一步沿用战区最大伤害规则。
export function fly(shots: Missile[], players: Point[], ms: number, damage: number[], sources?: Enemy[],world?:WorldState,rings:readonly Point[]=[],members?:readonly {combatSeat?:number}[]) {
    for (let i = shots.length - 1; i >= 0; --i) {
        const b = shots[i];
        const dt = Math.min(ms, b.left) / 1000;
        const dx = b.vx * dt, dy = b.vy * dt, len = dx * dx + dy * dy;
        if(world&&blockedLine(world,b,{x:b.x+dx,y:b.y+dy},rings,!!b.source?.pursuit)){shots.splice(i,1);continue;}
        let first = Infinity, index = -1;
        for (let j = 0; j < players.length; j++) {
            if(b.source?.pursuit && b.source.pursuit.seat!==(members?.[j]?.combatSeat??j))continue;
            const x = players[j].x - b.x, y = players[j].y - b.y;
            const c = x*x + y*y - R.hit*R.hit;
            const dot = x*dx + y*dy;
            const disc = dot*dot - len*c;
            if (c > 0 && (disc < 0 || dot <= 0 || !len)) continue;
            const t = c <= 0 ? 0 : (dot - Math.sqrt(disc)) / len;
            if (t <= 1 && t < first) { first = t; index = j; }
        }
        b.x += dx;
        b.y += dy;
        b.left -= ms;
        if (index >= 0 && b.damage > damage[index]) {
            damage[index] = b.damage;
            if (sources) sources[index] = b.source;
        }
        if (index >= 0 || b.left <= 0) shots.splice(i, 1);
    }
}
