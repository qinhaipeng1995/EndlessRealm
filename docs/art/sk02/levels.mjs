// SK02 审稿计算。只读 SK01 独立副本，用实际三选一顺序枚举四项等级。
import { Battle } from '../../../build/dev16/SK01/current/shared/battle.ts';
import {
    flamePower,
    boltPower,
    moonPower,
    icePower,
} from '../../../build/dev16/SK01/current/shared/skillValues.ts';

const actor = new Battle('剑士', 2026);
const ids = [0, 1, 3, 8];
const recipes = [
    ['焚月剑轮', 0, 2],
    ['霜雷莲华', 3, 1],
    ['天火雷暴', 0, 1],
    ['寒霜剑域', 3, 2],
    ['冰火双生', 3, 0],
    ['御雷飞剑', 1, 2],
];
const earliest = {};
const levels = [2, 3, 4, 5];
const samples = [];
let paths = new Map([['0000', 1]]);
for (let n = 2; n <= 24; n++) {
    actor.level = n;
    actor.points = 1;
    const next = new Map();
    // 被动封顶只影响被动身份，仍占第三个槽位。普攻和被动不计入四种自动技。
    for (const [key, p] of paths) {
        for (const id of actor.offers) {
            const v = key.split('').map(Number);
            const index = ids.indexOf(id);
            if (index >= 0) v[index] = Math.min(5, v[index] + 1);
            const out = v.join('');
            next.set(out, (next.get(out) ?? 0) + p / 3);
        }
    }
    paths = next;
    let original = 0,
        earlier = 0,
        expanded = 0,
        multiple = 0;
    for (const [key, p] of paths) {
        const ranks = key.split('').map(Number);
        const mins = recipes.map(([name, i, j]) => {
            const m = Math.min(ranks[i], ranks[j]);
            for (const level of levels) {
                if (m >= level) (earliest[name] ??= {})[level] ??= n;
            }
            return m;
        });
        for (const level of levels) {
            if (Math.min(...ranks) >= level)
                (earliest['四项齐备'] ??= {})[level] ??= n;
        }
        if (Math.max(...mins.slice(0, 2)) >= 3) original += p;
        if (Math.max(...mins.slice(0, 2)) >= 2) earlier += p;
        if (Math.max(...mins) >= 2) expanded += p;
        if (mins.filter((m) => m >= 2).length >= 2) multiple += p;
    }
    if ([5, 7, 8, 10, 12, 15, 20].includes(n))
        samples.push([
            n,
            ...[original, earlier, expanded, multiple].map((p) =>
                (p * 100).toFixed(2),
            ),
        ]);
}
console.table(earliest);
console.table(samples);
const a = Math.floor(flamePower(2) * 0.12),
    b = Math.floor(boltPower(2) * 0.24);
console.log(
    '2 级附加基础值及持续单目标收益',
    a,
    b,
    a / 3 / (flamePower(2) / 3 + moonPower(2) / 2.3),
    b / 3.6 / (boltPower(2) / 1.75 + (icePower(2) * 3) / 3.6),
);
