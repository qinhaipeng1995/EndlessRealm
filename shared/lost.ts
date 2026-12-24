import { LOST as C } from '../configs/lost.ts';
import { GEAR } from '../configs/equipment.ts';
import {
    type GearState,
    type Piece,
    bagSize,
    restoreGear, pruneSwaps,
} from './equipment.ts';
import type { Drops } from './drops.ts';

type Position = { x: number; y: number };
export type Chest = Position & { leaveFirst?:boolean; id: number; items: Piece[]; stones: number };
export type Lost = {
    version: 1;
    next: number;
    chests: Chest[];
    deathMessage: string | null;
};
export function createLost(): Lost {
    return { version: C.version, next: 1, chests: [], deathMessage: null };
}
function checkPoint(p: Position) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y))
        throw Error('遗失宝箱位置异常');
}
function contents(gear: number, stones: number) {
    return [gear ? '装备 × ' + gear : '', stones ? '强化石 × ' + stones : '']
        .filter(Boolean)
        .join('、');
}
// 死亡状态随存档持久化。恢复页重复显示或断线重试不能二次扣除。
export function onDeath(
    lost: Lost,
    inventory: GearState,
    player: Position,
    random = Math.random,
): string | undefined {
    if (lost.deathMessage !== null) return lost.deathMessage;
    checkPoint(player);
    const candidates = inventory.items.filter(
        (p) => p.id !== 1 && !inventory.worn.includes(p.id),
    );
    const count = Math.floor((candidates.length * C.gearRate) / 10000);
    const stones = Math.floor((inventory.stones * C.stoneRate) / 10000);
    if (!count && !stones) {
        lost.deathMessage = '本次没有遗失物品';
        return lost.deathMessage;
    }
    for (let i = 0; i < count; i++) {
        const j = i + Math.floor(random() * (candidates.length - i));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const items = candidates.slice(0, count);
    const remaining = inventory.items.filter((p) => !items.includes(p));
    const chest: Chest = {
        id: lost.next++,
        x: player.x,
        y: player.y,
        items,
        stones,
    };
    const old = lost.chests.length >= C.limit ? lost.chests.shift() : undefined;
    if (old) {
        chest.items.push(...old.items);
        chest.stones += old.stones;
    }
    inventory.stones -= stones;
    inventory.items = remaining;
    pruneSwaps(inventory);
    inventory.revision++;
    lost.chests.push(chest);
    lost.deathMessage =
        '原地遗失 ' +
        contents(count, stones) +
        (old ? '，最早的宝箱已并入此箱' : '');
    return lost.deathMessage;
}

const fullNotified = new WeakSet<Chest>();
// 每个存活帧调用。背包不足时先返还强化石和可容纳的装备，余下物品继续留在原地。
export function recover(
    lost: Lost,
    inventory: GearState,
    player: Position,
): string | undefined {
    lost.deathMessage = null;
    if (!lost.chests.length) return;
    checkPoint(player);
    let pieces = 0,
        stones = 0,
        full = false,
        notify = false;
    for (let i = lost.chests.length - 1; i >= 0; i--) {
        const chest = lost.chests[i];
        if (
            Math.hypot(player.x - chest.x, player.y - chest.y) > C.recoverRadius
        ) {
            delete chest.leaveFirst;
            fullNotified.delete(chest);
            continue;
        }
        if(chest.leaveFirst)continue;
        const taken = chest.items.splice(
            0,
            Math.max(0, GEAR.capacity - bagSize(inventory)),
        );
        pieces += taken.length;
        inventory.items.push(...taken);
        stones += chest.stones;
        inventory.stones += chest.stones;
        chest.stones = 0;
        if (!chest.items.length) lost.chests.splice(i, 1);
        else {
            full = true;
            if (!fullNotified.has(chest)) notify = true;
            fullNotified.add(chest);
        }
    }
    if (pieces || stones) {
        inventory.revision++;
        return (
            '找回 ' +
            contents(pieces, stones) +
            (full ? '，其余仍在宝箱中' : '')
        );
    }
    if (notify) return '背包已满，请腾出空间后找回';
}
export function restoreLost(
    raw: unknown,
    inventory: GearState,
    drops: Drops,
): Lost {
    if (raw === undefined) return createLost();
    const saved = raw as Lost;
    if (
        !saved ||
        saved.version !== C.version ||
        !Number.isSafeInteger(saved.next) ||
        saved.next < 1 ||
        !Array.isArray(saved.chests) ||
        saved.chests.length > C.limit ||
        !(saved.deathMessage === null || typeof saved.deathMessage === 'string')
    )
        throw Error('遗失物存档异常');
    let last = 0,
        totalStones = inventory.stones;
    const ids = new Set(inventory.items.map((p) => p.id));
    if (saved.chests.length)
        for (const bucket of Object.values(drops.cells)) {
            for (const d of Object.values(bucket))
                if (d.piece) ids.add(d.piece.id);
        }
    for (const chest of saved.chests) {
        if (
            !chest ||
            !Number.isSafeInteger(chest.id) ||
            chest.id <= last ||
            chest.id >= saved.next ||
            !Number.isSafeInteger(chest.stones) ||
            chest.stones < 0 ||
            !Array.isArray(chest.items) ||
            (!chest.items.length && !chest.stones)
        )
            throw Error('遗失宝箱记录异常');
        checkPoint(chest);
        last = chest.id;
        totalStones += chest.stones;
        if (!Number.isSafeInteger(totalStones)) throw Error('强化石数量异常');
        for (const piece of chest.items) {
            if (!piece || piece.id === 1 || ids.has(piece.id))
                throw Error('遗失装备无效或重复');
            restoreGear({
                ...inventory,
                swaps: undefined,
                items: [piece],
                worn: Array(8).fill(0),
            });
            ids.add(piece.id);
        }
    }
    return structuredClone(saved);
}
