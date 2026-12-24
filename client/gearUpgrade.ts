import { GEAR } from '../configs/equipment.ts';
import { gearStats, type GearState, type Piece } from '../shared/equipment.ts';

// 只有全身至少一项提升且没有损失时才提示，混合收益交给玩家比较。
import { weigh } from '../shared/weight.ts';
export function isUpgrade(state: GearState, piece: Piece, job = '', level = Infinity) {
    if (piece.level > level || weigh(state,piece,job).loss > 0) return false;
    const worn = state.worn.slice();
    worn[piece.slot] = piece.id;
    const before = gearStats(state, job);
    const after = gearStats({ ...state, worn }, job);
    return (
        GEAR.affixes.every((key) => after[key] >= before[key]) &&
        GEAR.affixes.some((key) => after[key] > before[key])
    );
}
