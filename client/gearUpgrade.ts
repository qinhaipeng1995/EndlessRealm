import { GEAR } from '../configs/equipment.ts';
import { gearStats, type GearState, type Piece } from '../shared/equipment.ts';

// 只有全身至少一项提升且没有损失时才提示，混合收益交给玩家比较。
export function isUpgrade(state: GearState, piece: Piece) {
    const worn = state.worn.slice();
    worn[piece.slot] = piece.id;
    const before = gearStats(state);
    const after = gearStats({ ...state, worn });
    return (
        GEAR.affixes.every((key) => after[key] >= before[key]) &&
        GEAR.affixes.some((key) => after[key] > before[key])
    );
}
