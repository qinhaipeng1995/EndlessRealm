import type { Battle, Point } from './battle.ts';
import type { Career } from '../configs/skills.ts';
import { GEAR } from '../configs/equipment.ts';
import { acceptPatrol, turnIn, travel, nearbyCamp } from './camps.ts';
import {
    transact,
    salvagePreview,
    salvageBatch,
    type GearState,
    type Action,
    type Stat,
} from './equipment.ts';
import { safePoint } from './navigation.ts';
import { applyQuick, recycleList, type Quick } from './loadout.ts';

export type GearCommand =
    | Quick
    | { type: 'gear'; id: number; verb: Action; preview: string; card?: Stat }
    | { type: 'batch'; preview: string };
export type Command =
    | GearCommand
    | { type: 'learn'; index: number; spent: number }
    | { type: 'promote'; job: Career }
    | { type: 'revive' | 'awaken' }
    | { type: 'accept' | 'turnIn'; origin: string }
    | { type: 'travel'; origin: string; target: string }
    | { type: 'navigate'; target: Point | null };

// 被动获得金币会改变 revision，但不会改变玩家确认过的装备和继承来源。
export function gearPreview(s: GearState, id: number) {
    const p = s.items.find((p) => p.id === id);
    if (!p) return '';
    const source = s.items.find((q) => q.id === s.worn[p.slot]);
    return JSON.stringify([p, source]);
}
export function batchPreview(s: GearState) {
    return salvagePreview(s)
        .map((p) => p.id)
        .join(',');
}

export function applyPartyAction(b: Battle, raw: unknown): string {
    const invalid = '操作不可用，请刷新后重试';
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid;
    const a = raw as Command;
    const s = b.inventory;
    if (a.type === 'revive') {
        if (b.hp > 0 || b.downMs > 0) return '当前无法复活';
        b.revive();
        return '';
    }
    if (!b.hp) return '请先等待救援或复活';
    switch (a.type) {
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
        case 'batch':
            if (!a.preview || batchPreview(s) !== a.preview)
                return '分解清单已变化，请重新确认';
            // 旧客户端的清单没有排除推荐件。整批拒绝，避免与预览反馈不一致。
            if (recycleList(s, b.level, b.job, false, -1).map((p) => p.id).join(',') !== a.preview)
                return '含推荐装备，请改用快捷分解';
            return salvageBatch(s, b.level, s.revision) ? '' : invalid;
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
            b.world.waypoint = safePoint(b.world, a.target);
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
