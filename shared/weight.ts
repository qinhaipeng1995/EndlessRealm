import { RULES } from '../configs/battle.ts';
import type { GearState, Piece } from './equipment.ts';

// 槽位顺序与 GEAR.slots、存档一致。缺少甲种的历史防具只按轻甲计重。
const minimum = [5, 2, 4, 3, 1, 1, 1, 1];
const mass = {
    cloth: minimum,
    leather: [5, 3, 6, 4, 2, 1, 1, 1],
    light: [5, 4, 8, 5, 3, 1, 1, 1],
    heavy: [5, 6, 12, 9, 5, 1, 1, 1],
};
export const weight = (p?: Piece) => p ? mass[p.armor ?? 'light'][p.slot] : 0;
export const load = (s: GearState, worn = s.worn) =>
    s.items.reduce((n, p) => worn[p.slot] === p.id ? n + weight(p) : n, 0);
export const limit = (job: string) => job === '血怒战士' ? 35 : 32;
export const drag = (total: number, job: string) => Math.min(8, Math.max(0, total - limit(job)));
export const moveSpeed = (total: number, job: string, steps: number) =>
    RULES.speed * (100 + steps * 5 - drag(total, job)) / 100;

// 预留只约束自动穿戴，不参与行走和手动换装。即使之前已手动超重，仍可等重替换或减重。
export function weigh(s: GearState, p: Piece, job: string, before = load(s)) {
    const old = s.items.find(q => q.id === s.worn[p.slot]);
    const after = before - weight(old) + (old?.id === p.id ? 0 : weight(p));
    const loss = drag(after, job) - drag(before, job);
    const reserve = s.worn.reduce((n, id, i) => !id && i !== p.slot ? n + minimum[i] : n, 0);
    const held = !loss && weight(p) > (old ? weight(old) : minimum[p.slot]) &&
        after + reserve > limit(job) ? reserve : 0;
    return { before, after, loss, held };
}
export function lighter(s: GearState, p: Piece, job: string, before = load(s)) {
    return before > limit(job) && s.worn[p.slot] !== p.id && weigh(s,p,job,before).loss < 0;
}
export const speedText = (total: number, job: string, steps: number) =>
    Math.round(moveSpeed(total,job,steps) * 10) / 10;
export function loadText(before: number, after: number, job: string, steps: number) {
    const diff = drag(before, job) - drag(after, job);
    return '负重 ' + before + ' → ' + after + '　移速 ' + speedText(before,job,steps) +
        ' → ' + speedText(after,job,steps) + (diff ? ' (' + (diff>0?'+':'') + diff + '%)' : '');
}
