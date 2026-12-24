import type { Battle } from '../../shared/battle.ts';
import { applyPartyAction } from '../../shared/partyActions.ts';
import type { AutoCommand } from '../../shared/autoGear.ts';
import type { SwapCommand } from '../../shared/swap.ts';
import type { Quick } from '../../shared/loadout.ts';
import {
    restoreGear, wearContext,
    salvageBatch,
    transact,
    type Action,
    type Stat,
} from '../../shared/equipment.ts';

export type GearCommand = {
    action: Action | 'batch';
    id: number;
    preview?: string;
    context?: string;
    revision: number;
    card?: Stat;
};

// 仅用于本地预览。视图只提供带版本的意图，联机须改由服务端校验与提交。
export function applyGear(b: Battle, c: GearCommand | Quick | AutoCommand | SwapCommand, save: () => boolean) {
    const before = b.inventory;
    const hp = b.hp;
    // 自动设置不消耗资产，可以在暂存升级选项时调整。
    if (!hp) return '请先复活或等待救援';
    if ('action' in c && ['salvage','enhance','batch'].includes(c.action)) return '请前往营地或首领精灵';
    if ('revision' in c && before.revision !== c.revision) return '装备已变化，请重新选择';
    if ('context' in c && c.context !== undefined && c.context!==wearContext(b.job,b.level,b.extras[3])) return '移速已变化，请重新比较';
    const next = restoreGear(before);
    let message: string;
    if ('type' in c) {
        const marks=b.milestones;
    b.inventory = next;
    b.noticeSet();
        try {
            const error = applyPartyAction(b, c);
            if (error) return error;
        } finally {
            b.inventory = before;
        b.milestones=marks;
            b.hp = hp;
        }
        message = c.type === 'swapBack' ? '已换回' : c.type === 'autoGear' ? '设置已同步' : c.mode === 'recycle'
            ? '已分解 ' + (before.items.length - next.items.length) + ' 件 · 晶石 +' + (next.stones - before.stones)
            : '已一键穿戴';
    } else if (c.action === 'batch') {
        const stones = next.stones;
        const count = salvageBatch(next, b.level, c.revision);
        if (!count) return '没有可批量分解的装备';
        message = '已分解 ' + count + ' 件 · 强化石 +' + (next.stones - stones);
    } else {
        const result = transact(
            next,
            b.level,
            c.revision,
            c.id,
            c.action,
            Math.random,
            c.card,
        );
        if (!result.ok) return result.message;
        message =
            c.action === 'toggle'
                ? next.worn.includes(c.id)
                    ? '已穿戴'
                    : '已卸下'
                : result.message;
    }
    b.inventory = next;
    b.hp = Math.min(hp, b.maxHealth);
    let written = false;
    try {
        written = save();
    } catch {
        written = false;
    }
    if (!written) {
        b.inventory = before;
        b.hp = hp;
        return '保存失败，未应用本次操作';
    }
    return message;
}
