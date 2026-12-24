import type { Battle, Effect } from '../../shared/battle.ts';
import { fireWheel, frostLotus } from '../skillArt.ts';

export function drawElementRing(
    g: CanvasRenderingContext2D,
    b: Battle,
    f: Effect,
    quiet: boolean,
) {
    if (!(f.amount > 0) || f.time < 0 || f.time >= 480) return;
    const overlay =
        !f.spell &&
        b.effects.some((e) => e.spell === 'twin' || e.spell === 'blaze');
    if (f.kind === 'ice') frostLotus(g, f, quiet || overlay);
    if (f.kind === 'ring' && f.angle !== 1) fireWheel(g, f, quiet || overlay);
}
