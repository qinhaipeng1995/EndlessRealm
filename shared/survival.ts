import { WAVES } from '../configs/waves.ts';
import { GEAR } from '../configs/equipment.ts';
import { RULES } from '../configs/battle.ts';
import { SURVIVAL } from '../configs/survival.ts';
import type { Battle } from './battle.ts';
import { weigh } from './weight.ts';
import { gearStats, type GearState, type Piece } from './equipment.ts';

// 仅比较穿戴前后的真实整套属性。保留攻击和现有防御，不替玩家取舍套装。
export function protectionOption(s: GearState, level: number, job = '') {
    if (level < GEAR.firstLevel) return;
    const base = gearStats(s, job);
    let best:
        | { piece: Piece; hp: number; defense: number; score: number }
        | undefined;
    const worn = s.worn.slice();
    for (const piece of s.items) {
        const slot = piece.slot;
        if (piece.level > level || worn[slot] === piece.id) continue;
        worn[slot] = piece.id;
        const next = gearStats({ ...s, worn }, job);
        worn[slot] = s.worn[slot];
        const hp = next.hp - base.hp;
        const defense = next.defense - base.defense;
        if (
            hp < 0 ||
            defense < 0 ||
            next.attack < base.attack ||
            weigh(s,piece,job).loss > 0 ||
            !(hp || defense)
        )
            continue;
        // 优先补空位，同类提升按有效生命排序。分数仅用于推荐顺序。
        const score = (RULES.introHP + next.hp) * (100 + next.defense);
        const empty = !worn[slot];
        if (
            !best ||
            (empty !== !worn[best.piece.slot] ? empty : score > best.score)
        )
            best = { piece, hp, defense, score };
    }
    return best;
}

const cache = new WeakMap<
    GearState,
    {
        revision: number;
        level: number;
        job: string;
        pick: ReturnType<typeof protectionOption>;
    }
>();

export function protectionHint(b: Battle) {
    if (
        b.level < GEAR.firstLevel ||
        b.hp <= 0 ||
        
        ((b.shield <= 0 || b.hp !== b.maxHealth) &&
            b.hp * 10000 > b.maxHealth * SURVIVAL.lowHealth)
    )
        return;
    const inv = b.inventory;
    let entry = cache.get(inv);
    if (!entry || entry.revision !== inv.revision ||
        entry.level !== b.level || entry.job !== b.job) {
        entry = {
            revision: inv.revision,
            level: b.level,
            job: b.job,
            pick: protectionOption(inv, b.level, b.job),
        };
        cache.set(inv, entry);
    }
    return entry.pick;
}

const MOVES = {
    poison:['毒池','看到毒瓶先离开红圈，离池后每秒消退一层'],
    sweep: ['弧光横扫', '侧移躲横扫'],
    ring: ['空心雷环', '贴近或退到圈外'],
    bean: ['种子', '看到虚线后，往侧面移开'],
    bat: ['月牙', '避开扇形弹道，留意两侧月牙'],
    touch: ['近身', '绕开怪群，别贴着敌人走'],
    dash: ['冲锋', '朝冲锋路线的侧面移动'],
    slam: ['震地', '在落地前走出红圈'],
    fault: ['裂地', '横向离开整排落点'],
    star: ['星落', '穿过落点间的空隙'],
    shot: ['远射', '离开落点，留意相邻红圈'],
} as const;

export function defeatInfo(b: Battle) {
    const f = b.defeat;
    if (
        b.hp > 0 ||
        !f ||
        typeof f.enemy !== 'string' ||
        !f.enemy ||
        f.enemy.length > 12 ||
        !Object.prototype.hasOwnProperty.call(MOVES, f.move) ||
        !Number.isSafeInteger(f.amount) ||
        f.amount <= 0
    )
        return;
    const region = WAVES.regions.find(t=>t?.name===f.enemy);
    const [move, tip] =
        region?.kind==='jelly'&&f.move==='shot'?['喷火','火圈以果冻为中心，看到蓄力就拉开']:
        region?.kind==='spark'&&f.move==='shot'?['冰爆','脚下冰爆锁定后，继续走出红圈']:
        region?.kind==='ram'&&f.move==='dash'?['连冲','侧移避开第一冲，等第二个落点再走']:
        MOVES[f.move];
    return {
        title: f.enemy + ' · ' + move + (f.move==='poison'?' '+f.layers+'层':'') + '  剩余 ' + f.amount + ' 点生命耗尽',
        tip,
    };
}
