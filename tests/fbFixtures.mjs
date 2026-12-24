import { counter } from '../shared/workshop.ts';
import { requestService } from '../shared/services.ts';
import { rollLoot } from '../shared/equipment.ts';
import { spawnDrops, nearbyDrops } from '../shared/drops.ts';

export function atCamp(b) {
    b.player = { x: 94, y: 213 };
    counter(b.inventory).essence = 10;
    return b;
}
export const strengthenAtCamp = (b) => requestService(b, { verb: 'strengthen', ids: [1] });
// 旧档地上仍可能有未拾取史诗。用旧版 rollLoot 重建该件，保留实际落地编号、索引和经验。
// 只供重放旧掉落，当前战斗掉胚在 fb01.test.mjs 另验。
export function legacyDrop(d, s, level, boss, x, y, xp, roll, kind) {
    const values = [];
    const piece = rollLoot(structuredClone(s), level, boss, () => {
        const value = roll();
        values.push(value);
        return value;
    });
    if (!piece || piece.quality < 3) return spawnDrops(d, s, level, boss, x, y, xp, () => values.shift(), kind);
    const receipt = spawnDrops(d, s, level, boss, x, y, xp, () => 0, kind);
    const drop = nearbyDrops(d, { x, y }).find((o) => o.piece?.id === piece.id);
    drop.piece = piece;
    if (receipt) receipt.quality = piece.quality;
    return receipt;
}
