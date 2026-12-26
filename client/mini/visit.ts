import { Battle } from '../../shared/battle.ts';
import { applyPartyAction, type Command } from '../../shared/partyActions.ts';
import { updateShelter } from '../../shared/boundaries.ts';
// 本地事务先在旁本结算。联机统一由房间服务器提交与去重。
export function localAction(b: Battle, cmd: Command, write: (next: Battle) => boolean) {
    const move = cmd.type === 'advanceMap' || cmd.type === 'revive' || (cmd.type === 'service' && cmd.verb === 'port');
    const next = Object.assign(new Battle(), b);
    next.world = structuredClone(b.world);
    if(b.route) next.route={...b.route};
    next.inventory = structuredClone(b.inventory);
    if(cmd.type==='turnIn')next.journal={...b.journal};
    if(cmd.type==='learn'){
        next.ranks=[...b.ranks];next.extras=[...b.extras];next.benefits=structuredClone(b.benefits)
    }
    if (move) {
        next.journal=structuredClone(b.journal);
        next.waves = structuredClone(b.waves);
        next.resting = structuredClone(b.resting);
        next.enemies = structuredClone(b.enemies);
        next.lost = structuredClone(b.lost);
        next.effects = structuredClone(b.effects);
    }
    const error = applyPartyAction(next, cmd);
    if (error) return error;
    try {
        if (write(next)) {
            if (move) b.clearCast();
            Object.assign(b, next);
            return '';
        }
    } catch {}
    return '保存失败，未应用本次操作';
}
export function visitClock(b: Battle, ms: number) {
    const s = b.world.spirit;
    if (!s || s.away || !b.hp) return;
    s.until -= Math.max(0, ms);
    updateShelter(b);
}
