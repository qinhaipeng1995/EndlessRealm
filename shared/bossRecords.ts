import { GEAR } from '../configs/equipment.ts';
import type { BossKind, BossReceipt } from './drops.ts';

const KINDS = ['king', 'elder', 'queen'] as const;
type RecordRow = { count: number; qualities: number[] };
export type BossRecords = Record<BossKind, RecordRow>;

function emptyRow(): RecordRow {
    return { count: 0, qualities: GEAR.qualities.map(() => 0) };
}

// 以实际发奖为准。未出装备仍算一次，拾取、分解和换房不再计数。
export function recordBoss(records: BossRecords, receipt: BossReceipt) {
    const row = records[receipt.source];
    row.count++;
    if (receipt.quality !== undefined) row.qualities[receipt.quality]++;
}

export function mergeBossRecords(
    ...sources: (BossRecords | undefined)[]
): BossRecords {
    const result = { king: emptyRow(), elder: emptyRow(), queen: emptyRow() };
    for (const source of sources) {
        if (source === undefined) continue;
        for (const kind of KINDS) {
            const row = source?.[kind];
            const total = result[kind];
            if (
                !Number.isSafeInteger(row?.count) ||
                row.count < 0 ||
                !Array.isArray(row.qualities) ||
                row.qualities.length !== total.qualities.length ||
                !Number.isSafeInteger(total.count + row.count)
            )
                throw Error('首领奖励记录异常');
            let remaining = row.count;
            for (let i = 0; i < total.qualities.length; i++) {
                const n = row.qualities[i];
                if (!Number.isSafeInteger(n) || n < 0 || n > remaining)
                    throw Error('首领奖励品质异常');
                total.qualities[i] += n;
                remaining -= n;
            }
            total.count += row.count;
        }
    }
    return result;
}
