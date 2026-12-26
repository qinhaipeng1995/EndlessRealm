import { advanceMap, postpone, march } from './progress.ts';
import {applyService,type Service} from './services.ts';
import type { Battle, Point } from './battle.ts';
import type { Career } from '../configs/skills.ts';
import { GEAR } from '../configs/equipment.ts';
import { acceptPatrol, turnIn, travel, nearbyCamp } from './camps.ts';
import {
    transact, gearPreview, wearContext,
    salvagePreview,
    salvageBatch,
    type GearState,
    type Action,
    type Stat,
} from './equipment.ts';
import { safePoint } from './navigation.ts';
import { trackedDrop } from './drops.ts';
import { regionAt } from './world.ts';
import { applyQuick, recycleList, type Quick } from './loadout.ts';

import { applySwap, type SwapCommand } from './swap.ts';
import { changeAuto, type AutoCommand } from './autoGear.ts';

export type GearCommand =
    | SwapCommand
    | AutoCommand
    | Quick
    | { type: 'gear'; id: number; verb: Action; context?: string; preview: string; card?: Stat }
    | { type: 'batch'; preview: string };
export type Command =
    | {type:'rally'}
    | {type:'march'; invite?:number}
    | {type:'advanceMap'|'postpone'}
    | Service
    | GearCommand
    | { type: 'learn'; index: number; spent: number }
    | { type:'pair'; recipe:number; version:number; spent:number }
    | { type: 'promote'; job: Career }
    | { type: 'revive'; home?:boolean; bound?:boolean; retreat?: number }
    | { type: 'awaken' }
    | { type: 'accept' | 'turnIn'; origin: string }
    | { type: 'travel'; origin: string; target: string }
    | { type: 'navigate'; target: (Point & { dropId?: number; pieceId?: number }) | null };

export { gearPreview };
export function batchPreview(s: GearState) {
    return salvagePreview(s)
        .map((p) => p.id)
        .join(',');
}

export function applyPartyAction(b: Battle, raw: unknown, serverTime?:number,leader?:Battle): string {
    const invalid = '操作不可用，请刷新后重试';
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid;
    const result=applyCommand(b,raw as Command,serverTime,leader);
    if(!result)b.noticeSet();
    return result;
}
function applyCommand(b:Battle,a:Command,serverTime?:number,leader?:Battle){
    const invalid = '操作不可用，请刷新后重试';
    const s = b.inventory;
    if (a.type === 'revive') {
        if (b.hp > 0 || b.downMs > 0) return '当前无法复活';
        if (!b.revive(a.home===true, a.retreat,a.bound===true)) return invalid;
        return '';
    }
    if (!b.hp) return '请先等待救援或复活';
    if ((a.type === 'swapBack' || a.type === 'gear' || a.type === 'quick') &&
        a.context !== undefined && a.context !== wearContext(b.job, b.level, b.extras[3]))
        return '移速已变化，请重新比较';
    if(a.type==='service')return applyService(b,a);
    if(a.type==='gear'&&['enhance','salvage'].includes(a.verb)||a.type==='quick'&&a.mode==='recycle')
        return '请使用营地或首领精灵服务';
    switch (a.type) {
        case 'advanceMap':return advanceMap(b)?'':'暂时无法换图，下一波重试';
        case 'postpone':return postpone(b)?'':'已错过延迟时间';
        case 'march':return march(b,serverTime,leader,a.invite);
        case 'rally': {
            const now=serverTime;
            if(now===undefined || (b.rally?.until??0)>now)return '暂时无法集合';
            b.rally={x:b.player.x,y:b.player.y,until:now+15000};
            return '';
        }
        case 'pair':
            return b.switchPair(a.recipe,a.version,a.spent);
        case 'swapBack': {
            const error = applySwap(s, b.level, b.job, a);
            if (!error) b.hp = Math.min(b.hp, b.maxHealth);
            return error;
        }
        case 'autoGear':
            return changeAuto(s, b.level, a);
        case 'quick': {
            const issue = applyQuick(s, b.level, b.job, a);
            if (!issue) b.hp = Math.min(b.hp, b.maxHealth);
            return issue;
        }
        case 'learn': {
            if (
                !b.points ||
                b.level - b.points !== a.spent ||
                !b.offers.includes(a.index)
            )
                return '技能选项已更新';
            const n = b.points;
            b.learn(a.index);
            return b.points < n ? '' : invalid;
        }
        case 'promote':
            if (!b.novice || !b.branches.includes(a.job)) return invalid;
            b.promote(a.job);
            return b.novice ? '转职等级不足' : '';
        case 'awaken':
            if (b.awakened > 0) return invalid;
            b.awaken();
            return b.awakened > 0 ? '' : '觉醒能量不足';
        case 'gear': {
            if (
                !Number.isSafeInteger(a.id) ||
                typeof a.verb !== 'string' ||
                !Object.hasOwn(GEAR.unlock, a.verb)
            )
                return invalid;
            if (!a.preview || gearPreview(s, a.id) !== a.preview)
                return '装备状态已变化，请重新确认';
            if (a.verb === 'enchant' && !GEAR.affixes.includes(a.card!))
                return '请选择附魔卡';
            const res = transact(
                s,
                b.level,
                s.revision,
                a.id,
                a.verb,
                Math.random,
                a.card,
            );
            if (!res.ok) return res.message;
            b.hp = Math.min(b.hp, b.maxHealth);
            return '';
        }
        case 'batch':return '请使用分解台';
        case 'navigate': {
            if (a.target === null) {
                delete b.world.waypoint;
                return '';
            }
            if (
                !a.target ||
                ![a.target.x, a.target.y].every(
                    (v) =>
                        Number.isFinite(v) &&
                        Math.abs(v) < Number.MAX_SAFE_INTEGER / 8,
                )
            )
                return invalid;
            const { dropId, pieceId } = a.target;
            if (dropId !== undefined || pieceId !== undefined) {
                const item = dropId !== undefined && trackedDrop(b.drops, dropId, pieceId);
                if (!item) return '该装备已不在地面';
                const { cx, cy } = regionAt(b.world, item);
                if (!b.world.explored[cx + ',' + cy] ||
                    (!item.boss && Math.hypot(item.x - b.player.x, item.y - b.player.y) > GEAR.ground.visibleRadius))
                    return '超出地图可见范围';
                b.world.waypoint = { ...safePoint(b.world, item), dropId, pieceId };
            } else b.world.waypoint = safePoint(b.world, a.target);
            return '';
        }
        case 'accept':
        case 'turnIn':
        case 'travel': {
            if (nearbyCamp(b)?.key !== a.origin || typeof a.origin !== 'string')
                return '请先靠近营地';
            if (a.type === 'travel')
                return typeof a.target === 'string' && travel(b, a.target)
                    ? ''
                    : '暂时无法传送';
            return (a.type === 'accept' ? acceptPatrol(b) : turnIn(b))
                ? ''
                : '委托状态已变化';
        }
        default:
            return invalid;
    }
}
