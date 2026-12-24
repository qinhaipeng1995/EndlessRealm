import { FEEDBACK } from '../configs/feedback.ts';
import type { BossKind } from './drops.ts';

const damage = () => Array<number>(16).fill(0);
export function journal() {
    return {
        clean: '',
        elapsed: 0,
        kills: 0,
        chain: 0,
        peak: 0,
        lastKill: 0,
        front: '',
        explored: 0,
        gold: 0,
        stones: 0,
        stored: 0,
        worn: 0,
        broken: 0,
        blanks: 0,
        shards: 0,
        damage: damage(),
        target: '',
        started: 0,
        hits: damage(),
        paused: undefined as undefined | Record<string, { target: string; started: number; hits: number[] }>,
        last: undefined as undefined | { kind: BossKind; damage: number[]; elapsed: number },
    };
}
export type Journal = ReturnType<typeof journal>;

// 战区同时只保留一名首领。仅在交手对象切换时暂存其他战区的个人记录。
// 沿用当前目标字段，旧房间快照没有 paused 也可直接续战。
function front(target: string) {
    return target.slice(0, target.lastIndexOf(':'));
}
function resume(j: Journal, target: string) {
    const key = front(target);
    const pending = j.paused?.[key];
    if (j.paused) delete j.paused[key];
    return pending?.target === target ? pending : undefined;
}

// 仅在实际扣血点记账。普攻、召唤物、飞剑、流血各占一列，合招占第 10～15 列。
export function deal(j: Journal, target: string, source: number, hp: number, amount: number) {
    const value = Math.max(0, Math.min(hp, amount));
    if (!value) return;
    const i = source < 0 ? 2 : source;
    j.damage[i] += value;
    if (!target) return;
    if (target !== j.target) {
        if (j.target && front(j.target) !== front(target)) {
            (j.paused ??= {})[front(j.target)] = { target: j.target, started: j.started, hits: j.hits };
        }
        const pending = resume(j, target);
        j.target = target;
        j.started = pending?.started ?? j.elapsed;
        j.hits = pending?.hits ?? damage();
    }
    j.hits[i] += value;
}
export function victory(j: Journal, target: string, kind: BossKind) {
    // 队友补刀时，本人可能尚未对切回的目标打出下一击。
    const record = j.target === target ? j : resume(j, target);
    j.last = {
        kind,
        damage: record ? record.hits.slice() : damage(),
        elapsed: record ? j.elapsed - record.started : 0,
    };
    if (record === j) j.target = '';
    j.shards += 3;
}
export function defeatEnemy(j: Journal, front: string) {
    if (j.front !== front || j.elapsed - j.lastKill >= FEEDBACK.chainMs) j.chain = 0;
    j.kills++;
    j.peak = Math.max(j.peak, ++j.chain);
    j.front = front;
    j.lastKill = j.elapsed;
}
export function total(values: number[]) {
    return values.reduce((n, x) => n + x, 0);
}
