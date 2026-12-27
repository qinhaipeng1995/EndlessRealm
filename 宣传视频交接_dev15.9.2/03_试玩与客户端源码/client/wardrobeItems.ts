import type { Piece } from '../shared/equipment.ts';

const CELLS = [0, 2, 3, 4, 5, 6, 7, 8];
// 只调整总览的展示顺序，协议中的八个下标保持不变。
export const JADE_ORDER = [0, 2, 3, 6, 1, 7, 4, 5] as const;
export function wardrobeCell(piece: Piece, mage: boolean) {
    const index =
        mage && piece.slot === 0
            ? 1
            : mage && piece.slot === 2
              ? 9
              : CELLS[piece.slot];
    return piece.set * 10 + index;
}
