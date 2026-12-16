import { Battle } from '../../shared/battle.ts';
import { nearbyCamp, patrolInfo, campVisible } from '../../shared/camps.ts';
import { applyPartyAction, type Command } from '../../shared/partyActions.ts';
import type { Position } from '../../shared/world.ts';
import { GEAR } from '../../configs/equipment.ts';

export type ExploreAction =
    | 'accept'
    | 'turnIn'
    | 'clear'
    | { target: Position }
    | { travel: string };

export function canExplore(b: Battle) {
    return (
        b.started &&
        (campVisible(b) || b.lost.chests.length > 0 || !!b.world.waypoint)
    );
}

// 面板不写入世界。仅本机试玩复制命令会修改的状态，保存成功后交回主循环。
export function exploreAction(
    b: Battle,
    action: ExploreAction,
    save: (next: Battle) => boolean,
) {
    const unchanged = (notice: string) => ({ battle: b, notice });
    if (!b.hp || b.points || !canExplore(b))
        return unchanged('当前无法操作地图');
    const { command, notice } = exploreCommand(b, action);
    const next = Object.assign(new Battle(), b);
    next.world = { ...b.world };
    if (command.type === 'turnIn') {
        next.world.completed = { ...b.world.completed };
        next.inventory = { ...b.inventory, cards: { ...b.inventory.cards } };
    }
    if (command.type === 'travel') next.resting = { ...b.resting };
    const error = applyPartyAction(next, command);
    if (error) return unchanged(error);
    if (command.type === 'navigate') next.checkpoint++;
    if (!save(next)) return unchanged('存档失败，本次操作未生效');
    return { battle: next, notice };
}

export function checkArrival(b: Battle) {
    const p = b.world.waypoint;
    if (!p || Math.hypot(p.x - b.player.x, p.y - b.player.y) >= 25)
        return false;
    delete b.world.waypoint;
    b.checkpoint++;
    return true;
}

export function exploreCommand(b: Battle, action: ExploreAction) {
    const origin = nearbyCamp(b)?.key ?? '';
    let command: Command;
    let notice: string;
    if (action === 'accept' || action === 'turnIn') {
        const task = patrolInfo(b.world);
        notice =
            action === 'turnIn' && task
                ? '金币 +' +
                  task.gold +
                  ' · 强化石 +' +
                  task.stones +
                  ' · ' +
                  GEAR.cards[task.card].name +
                  ' +1'
                : '已接取巡查 · 前往第一处烽火';
        command = { type: action, origin };
    } else if (action !== 'clear' && 'travel' in action) {
        command = { type: 'travel', origin, target: action.travel };
        notice = '已抵达营地';
    } else {
        command = {
            type: 'navigate',
            target: action === 'clear' ? null : action.target,
        };
        notice = action === 'clear' ? '已取消导航' : '已标记目的地';
    }
    return { command, notice };
}
