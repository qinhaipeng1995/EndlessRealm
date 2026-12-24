import { GEAR } from '../configs/equipment.ts';
import { RECIPES as R } from '../configs/recipes.ts';
import type { Armor, Piece, GearState } from './equipment.ts';
export type Workshop = {
    version: 1;
    serial: number;
    essence: number;
    shards: number[];
    blanks: number[];
    supply: number[];
    order?: { key: number; mask: number };
    abyss: number;
};
export function emptyShop(): Workshop {
    return {
        version: 1,
        serial: 0,
        essence: 0,
        shards: [0, 0, 0],
        blanks: [0, 0, 0],
        supply: R.mats.map(() => 0),
        abyss: 0,
    };
}
export const readShop = (s: GearState) => s.workshop ?? emptyShop();
export const counter = (s: GearState) => (s.workshop ??= emptyShop());
export function verifyShop(m?: Workshop) {
    if (m === undefined) return;
    const ok = (n: number) => Number.isSafeInteger(n) && n >= 0;
    const arr = (a: number[], n: number) => Array.isArray(a) && a.length === n && a.every(ok);
    if (
        !m ||
        m.version !== 1 ||
        !ok(m.serial) ||
        !ok(m.essence) ||
        !arr(m.shards, 3) ||
        !arr(m.blanks, 3) ||
        !arr(m.supply, R.mats.length) ||
        !ok(m.abyss) ||
        m.abyss > 2 ||
        (m.order !== undefined &&
            (!m.order || !recipe(m.order.key)?.high || !ok(m.order.mask) || m.order.mask > 7))
    )
        throw Error('材料袋数据异常');
}
export function recipe(key: number) {
    if (!Number.isInteger(key) || key < 0 || key >= 360) return;
    const set = Math.floor(key / 120),
        part = Math.floor(key / 6) % 20,
        q = key % 6;
    const [name, mat, unit] = R.parts[part];
    const slot = part === 0 ? 0 : part <= 16 ? Math.ceil(part / 4) : part - 12;
    const armor =
        part >= 1 && part <= 16
            ? (['cloth', 'leather', 'light', 'heavy'] as Armor[])[(part - 1) % 4]
            : undefined;
    const count = unit * (q + 1),
        fee = R.cost[q],
        marks = R.marks[q];
    return {
        key,
        set,
        slot,
        part,
        q,
        armor,
        name: GEAR.sets[set] + name,
        mat,
        index: R.mats.indexOf(mat),
        count,
        fee,
        total: fee + count * R.price,
        marks,
        frags: marks * 5,
        goal: R.quest[q],
        high: q >= 3,
    };
}
export type Plan = NonNullable<ReturnType<typeof recipe>>;
export function orderReady(m: Workshop, r: Plan) {
    if (!r.high) return true;
    if (m.order?.key !== r.key) return false;
    return [1, 2, 4].filter((k) => m.order!.mask & k).length >= r.q - 2;
}
export function earnFragments(s: GearState, region: number, kind: string) {
    const m = counter(s);
    const set = region >= 6 ? m.abyss : Math.floor(region / 2);
    m.shards[set] += 3;
    if (m.order) m.order.mask |= kind === 'elder' ? 2 : kind === 'queen' ? 4 : 1;
    return set;
}
export function strengthen(p: Piece, risk = false) {
    const target = p.plus + 1;
    const odds = GEAR.enhanceOdds[p.plus] ?? 0;
    const split = target >= 12,
        adventure = split && risk && !p.recover;
    const essence = p.recover ? 0 : split && !adventure ? 6 : Math.ceil(target / 5);
    return {
        target,
        odds: p.recover ? 10000 : odds,
        split,
        adventure,
        essence,
        gold: target * GEAR.goldStep,
    };
}
export const valueOf = (p: Piece, mode: 'sell' | 'dismantle') =>
    mode === 'sell' ? R.sell[p.quality] : 2 ** p.quality;
