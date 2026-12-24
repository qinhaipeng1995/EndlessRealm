import type { Battle, Effect, Point } from '../../shared/battle.ts';
import { lightning, moonBlade } from '../skillArt.ts';
import { WIZARD } from '../wearPoses.ts';
import { chainOrigin } from '../castOrigin.ts';

export function drawChainArt(
    g: CanvasRenderingContext2D,
    b: Battle,
    f: Effect,
    quiet: boolean,
    staff?: Point,
    caster=false,
    web=false,
) {
    if (f.time < 0 || f.time >= 480) return;
    if (f.kind === 'moon') moonBlade(g, f, quiet);
    else if (f.kind === 'bolt') {
        if(caster && f.stage!==2 && b.hp>0)staff=chainOrigin(b,f,web);
        const facing = f.castFacing ?? b.facing;
        const tip = WIZARD[6];
        const x = b.isMage
            ? (staff?.x ?? (tip[2] / 444 - 0.5) * 106 * facing)
            : 31 * facing;
        const y = b.isMage
            ? (staff?.y ?? (tip[3] / 444 - 0.91) * 106 + 20)
            : -10;
        lightning(g, f, quiet, x, y);
    }
}
