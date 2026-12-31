import {UPKEEP as U} from '../configs/hazards.ts';
import {disabled,stableItem} from './upkeep.ts';
import {verifyShop,counter,type Workshop} from './workshop.ts';
import { GEAR as C } from '../configs/equipment.ts';
import { RULES } from '../configs/rules.ts';
import { weigh } from './weight.ts';
export type Stat = keyof typeof C.units;
export type Armor = keyof typeof C.armor;
const armors = Object.keys(C.armor) as Armor[];
const proficiency = (job: string) => Object.hasOwn(C.mastery, job)
    ? C.mastery[job as keyof typeof C.mastery] : undefined;
export const mastery = (job: string) => proficiency(job)?.[0];
export const armorName = (armor?: Armor) => armor ? C.armor[armor].name : '';
export function masteryCount(s: GearState, job: string) {
    const armor = mastery(job);
    if (!armor) return 0;
    return s.items.reduce((n, p) => n + Number(
        p.armor === armor && s.worn[p.slot] === p.id,
    ), 0);
}
type Stats = Record<Stat, number>;
export type Piece = {
    used?: number;
    usedMs?: number;
    armor?: Armor;
    id: number;
    uid?: string;
    slot: number;
    set: number;
    quality: number;
    level: number;
    plus: number;
    fail: number;
    affix: Stat;
    amount: number;
    enchant: Stat | null;
    locked?: boolean;
    polished?: boolean;
    recover?: boolean;
};
// 两项独立记录最近一次开启的版本。0 为关闭，旧档不批量迁移。
export type AutoGear = { version: number; wear: number; salvage: number };
export const autoGear = (s: GearState): Readonly<AutoGear> =>
    s.auto ?? { version: 1, wear: 1, salvage: 0 };
export type GearState = {
    auto?: AutoGear;
    // 每槽最多一条，current 为 0 时仅保留分解保护。
    swaps?: { slot: number; old: number; current: number }[];
    workshop?: Workshop;
    version: 1;
    items: Piece[];
    worn: number[];
    next: number;
    starterPending?: boolean;
    gold: number;
    stones: number;
    cards: Stats;
    kills: number;
    // 百分之一金币、经验及普通击杀进度。只在首次跨档结算后写入。
    mapCredit?: { gold: number; xp: number; stone: number };
    revision: number;
};
export type Action = keyof typeof C.unlock;
const first = (): Piece => ({
    id: 1,
    slot: 0,
    set: 0,
    quality: 2,
    level: 3,
    plus: 0,
    fail: 0,
    affix: 'attack',
    amount: 0,
    enchant: null,
});
export function createGear(
    legacyGear = false,
    legacyEquipped = false,
): GearState {
    const state: GearState = {
        version: C.version,
        items: [],
        worn: Array(8).fill(0),
        next: 1,
        gold: 0,
        stones: 0,
        cards: blank(),
        kills: 0,
        revision: 0,
    };
    if (legacyGear || legacyEquipped) {
        state.items.push(first());
        state.next = 2;
        if (legacyEquipped) state.worn[0] = 1;
    }
    return state;
}
function valid(n: unknown, max = Number.MAX_SAFE_INTEGER): n is number {
    return (
        typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max
    );
}
export function restoreGear(
    raw: unknown,
    legacyGear = false,
    legacyEquipped = false,
): GearState {
    if (raw === undefined) return createGear(legacyGear, legacyEquipped);
    const s = raw as GearState;
    if (
        !s ||
        s.version !== C.version ||
        !Array.isArray(s.items) ||
        !Array.isArray(s.worn) ||
        s.worn.length !== 8 ||
        ![s.gold, s.stones, s.kills, s.revision, s.next].every((n) =>
            valid(n),
        ) ||
        s.next === 0
    )
        throw Error('装备存档格式异常');
    verifyShop(s.workshop);
    if (s.auto !== undefined) {
        const a = s.auto;
        if (!a || !valid(a.version) || a.version < 1 ||
            !valid(a.wear, a.version) || !valid(a.salvage, a.version) || a.salvage === 1)
            throw Error('自动装备设置异常');
    }
    const ids = new Set<number>();
    const uids = new Set<string>();
    if (s.starterPending !== undefined && typeof s.starterPending !== 'boolean')
        throw Error('初始装备标记异常');
    if (
        s.cards !== undefined &&
        (!s.cards || !C.affixes.every((key) => valid(s.cards[key])))
    )
        throw Error('附魔卡存档异常');
    for (const p of s.items) {
        if (
            !p ||
            !valid(p.id, s.next - 1) ||
            p.id === 0 ||
            (p.id === 1 && s.starterPending) ||
            (p.uid !== undefined &&
                (typeof p.uid !== 'string' ||
                    !p.uid.trim() ||
                    uids.has(p.uid))) ||
            ids.has(p.id) ||
            !valid(p.slot, 7) ||
            (p.used!==undefined&&(p.slot!==0||p.id===1||!valid(p.used,U.full+U.limit+1))) ||
            (p.usedMs!==undefined&&(p.slot!==0||p.id===1||!Number.isFinite(p.usedMs)||p.usedMs<0||p.usedMs>=U.interval)) ||
            (p.armor !== undefined &&
                (p.slot < 1 || p.slot > 4 || !armors.includes(p.armor))) ||
            !valid(p.quality, 5) ||
            !valid(p.level) ||
            !valid(p.set, 2) ||
            !valid(p.plus, C.enhanceOdds.length) ||
            !valid(p.fail, 4) ||
            (p.polished!==undefined&&p.polished!==true)||(p.recover!==undefined&&(p.recover!==true||p.plus<10||p.plus>13))||
            !valid(p.amount) ||
            (p.locked !== undefined && typeof p.locked !== 'boolean') ||
            !C.affixes.includes(p.affix) ||
            (p.enchant !== null && !C.affixes.includes(p.enchant))
        )
            throw Error('装备属性异常');
        ids.add(p.id);
        if (p.uid !== undefined) uids.add(p.uid);
    }
    if (
        s.worn.some(
            (id, slot) =>
                id !== 0 &&
                !s.items.some((p) => p.id === id && p.slot === slot && (!disabled(p)||!s.items.some(q=>q.id===1&&q.slot===0))),
        ) ||
        bagSize(s) > C.capacity
    )
        throw Error('穿戴记录异常');
    if (s.swaps !== undefined) {
        const slots = new Set<number>();
        if (!Array.isArray(s.swaps) || s.swaps.length > 8) throw Error('换装记录异常');
        for (const pair of s.swaps) {
            if (!pair || !valid(pair.slot, 7) || slots.has(pair.slot) ||
                !s.items.some(p => p.id === pair.old && p.slot === pair.slot) ||
                s.worn[pair.slot] === pair.old ||
                (pair.current !== 0 && pair.current !== s.worn[pair.slot]))
                throw Error('换装记录异常');
            slots.add(pair.slot);
        }
    }
    if (s.mapCredit !== undefined) {
        if(!s.mapCredit || typeof s.mapCredit!=='object')throw Error('地图收益余量异常');
        for (const k of ['gold','xp','stone'] as const) {
            const v=s.mapCredit[k];
            if (!Number.isSafeInteger(v)||v<0||v>=100*(k==='stone'?C.stoneEvery:1))
                throw Error('地图收益余量异常');
        }
    }
    return structuredClone({ ...s, cards: s.cards ?? blank() });
}
export const bagSize = (s: GearState) =>
    s.items.length - s.worn.filter(Boolean).length;
export const pieceName = (p: Piece) =>
    C.sets[p.set] + (p.armor ? '·' + armorName(p.armor) : '') +
    C.pieces[p.slot] + (p.plus ? ' +' + p.plus : '');
export const isMage = (job: string) =>
    ['法师', '元素术士', '星界召唤师'].includes(job);
// 职业武器别名不改变装备 ID。
export function jobName(name: string, job: string) {
    if (!isMage(job)) return name;
    for (const set of C.sets)
        name = name.replaceAll(set + C.pieces[0], set + '星杖');
    return name;
}
export const jobIcon = (slot: number, job: string) =>
    slot === 0 && isMage(job) ? 'staff' : C.icons[slot];
const blank = (): Stats => ({ attack: 0, defense: 0, hp: 0 });
export function pieceStats(p: Piece, job = '', full = false) {
    const stats = blank();
    if(disabled(p))return stats;
    stats[C.main[p.slot]] = Math.round(
        ((C.values[p.slot] + Math.floor(p.level / 5)) *
            C.multiplier[p.quality] *
            (100 + 10 * p.plus)) /
            10000,
    );
    stats[p.affix] += C.units[p.affix] * p.amount;
    if (p.armor) {
        const ratio = C.armor[p.armor];
        for (const k of C.affixes) stats[k] = Math.round(stats[k] * ratio[k] / 100);
    }
    if(p.polished)stats[C.main[p.slot]]+=C.main[p.slot]==='hp'?3:1;
    if (p.enchant) stats[p.enchant] += C.cardPower * C.units[p.enchant];
    if(p.slot===0&&(p.used??0)>=U.full)stats.attack=Math.round(stats.attack*U.power/100);
    // 单件详情展示该件的精通贡献。整套结算在 gearStats 中汇总后再取整。
    if (job && p.armor) {
        const bonus = masteryBonus(masteryBase(p, stats, job), full ? 4 : 1);
        for (const k of C.affixes) stats[k] += bonus[k];
    }
    return stats;
}
// 仅擅长防具的指定属性参与精通；先排除固定附魔。
export function masteryBase(p: Piece, part: Stats, job: string) {
    const spec = proficiency(job);
    const base = blank();
    if (spec && spec[0] === p.armor) {
        for (const k of C.affixes) {
            if (spec.some((v) => v === k))
                base[k] = part[k] - (p.enchant === k ? C.cardPower * C.units[k] : 0);
        }
    }
    return base;
}
export function masteryBonus(base: Stats, trained: number) {
    // 逐件 5% 与满四件额外 5% 按相同基数加算，最后取整，避免小额词条逐件丢失。
    const percent = C.masteryPercent * (trained === 4 ? 2 : 1);
    const bonus = blank();
    for (const k of C.affixes) bonus[k] = Math.round(base[k] * percent / 100);
    return bonus;
}
export function gearStats(s: GearState, job = '') {
    const base = blank();
    const stats = blank(),
        counts = [0, 0, 0];
    for (const p of s.items) {
        if (s.worn[p.slot] !== p.id||disabled(p)) continue;
        counts[p.set]++;
        const part = pieceStats(p);
        if (p.armor) {
            const trained = masteryBase(p, part, job);
            for (const k of C.affixes) base[k] += trained[k];
        }
        for (const k of C.affixes) stats[k] += part[k];
    }
    const bonus = masteryBonus(base, masteryCount(s, job));
    for (const k of C.affixes) stats[k] += bonus[k];
    addSetStats(stats, counts);
    return stats;
}
export function addSetStats(stats: Stats, counts: number[]) {
    for (const n of counts) {
        if (n >= C.setBonus[0]) stats.attack += 4;
        if (n >= C.setBonus[1]) stats.hp += 30;
        if (n >= C.setBonus[2]) stats.defense += 15;
    }
    return stats;
}
export function protectedGear(s: GearState, id: number) {
    return s.swaps?.find(pair => pair.old === id);
}

// 只在背包、穿戴发生改变时调用。手动换走后再穿回来也不能沿用原换回指令。
export function pruneSwaps(s: GearState) {
    if (!s.swaps) return;
    s.swaps = s.swaps.filter(pair => {
        if (!s.items.some(p => p.id === pair.old) || s.worn[pair.slot] === pair.old) return false;
        if (s.worn[pair.slot] !== pair.current) pair.current = 0;
        return true;
    });
    if (!s.swaps.length) delete s.swaps;
}

export function reserveSword(s: GearState) {
    if (s.next !== 1 && !s.starterPending) return;
    if (s.next === 1) s.next++;
    delete s.starterPending;
    s.revision++;
    return first();
}
export function rollLoot(
    s: GearState,
    level: number,
    boss: boolean,
    random = Math.random,
    rate = 100,
) {
    if (boss) rate = 100;
    if(rate<100) s.mapCredit ??= {gold:0,xp:0,stone:s.kills%C.stoneEvery*100};
    const balance=s.mapCredit;
    const coins=(balance?.gold??0)+C.gold*rate*(boss?10:1);
    s.gold+=Math.floor(coins/100);
    if(balance) balance.gold=coins%100;
    s.kills++;
    s.revision++;
    if (balance) {
        balance.stone+=rate;
        if (boss) s.stones+=5;
        else if (balance.stone>=C.stoneEvery*100) s.stones++;
        balance.stone%=C.stoneEvery*100;
    } else if (boss || s.kills % C.stoneEvery === 0) s.stones += boss ? 5 : 1;
    // 卡片作为永久材料单独堆叠，首领必掉，低等级可提前积累。
    if (boss || random() * 10000 < C.cardDrop * rate/100) {
        const key = C.affixes[Math.floor(random() * C.affixes.length)];
        s.cards[key]++;
    }
    if (level < C.firstLevel) return;
    if (s.next === 1 || s.starterPending) return reserveSword(s);
    if (!boss && random() * 10000 >= C.drop * rate/100) return;
    const pick = (n: number) => Math.floor(random() * n);
    const roll = pick(10000);
    const quality = Math.max(
        boss ? C.bossFloor : 0,
        C.thresholds.findIndex((value) => value > roll),
    );
    // 细分原八个等概率区间，原部位与后续随机数序列保持不变。
    const slotRoll = pick(8 * armors.length);
    const p: Piece = {
        ...first(),
        id: s.next++,
        level,
        quality,
        slot: Math.floor(slotRoll / armors.length),
        set: pick(3),
        affix: C.affixes[pick(3)],
        amount: 1 + pick(quality + 1),
    };
    if (p.slot >= 1 && p.slot <= 4) p.armor = armors[slotRoll % armors.length];
    return p;
}
// 历史一次性发奖接口，只供旧版兼容测试；战斗一律改用 spawnDrops。
export function awardGear(
    s: GearState,
    level: number,
    boss: boolean,
    random = Math.random,
) {
    if (bagSize(s) >= C.capacity) return '背包已满，请分解装备';
    const p = rollLoot(s, level, boss, random);
    if (!p) return '';
    s.items.push(p);
    return pieceName(p);
}
// 预览依赖全身穿戴，其他槽位变化也会改变换装后的速度。金币变化不影响确认。
export function gearPreview(s: GearState, id: number) {
    const p = s.items.find(p=>p.id===id);
    return p ? JSON.stringify([p, s.worn, s.items.filter(q=>s.worn[q.slot]===q.id)],stableItem) : '';
}
export const wearContext = (job: string, level: number, steps=0) => job + '/' + level + '/' + steps;

export function comparePiece(s: GearState, p: Piece, job = '') {
    const before = gearStats(s, job);
    const worn = s.worn.slice();
    worn[p.slot] = worn[p.slot] === p.id ? 0 : p.id;
    const items = s.items.some((i) => i.id === p.id)
        ? s.items
        : [...s.items, p];
    const after = gearStats({ ...s, worn, items }, job);
    const { loss } = weigh(s, p, job);
    return (
        C.affixes
            .filter((k) => before[k] !== after[k])
            .map((k) => {
                const diff = after[k] - before[k];
                return C.labels[k] + ' ' + (diff > 0 ? '+' : '') + diff;
            })
            .join(' · ') || '属性不变'
    ) + (loss ? '　移速 ' + (loss > 0 ? '-' : '+') + Math.abs(loss) + '%' : '');
}
export function quote(p: Piece, action: Action) {
    const cost =
        action === 'enhance'
            ? C.goldStep * (p.plus + 1)
            : action === 'enchant'
              ? C.enchantCost
              : action === 'reroll'
                ? C.rerollCost
                : 0;
    const stones =
        action === 'enhance'
            ? 1 + Math.floor(p.plus / 3)
            : action === 'enchant'
              ? 3
              : 0;
    const odds = C.enhanceOdds[p.plus] ?? 0;
    return { cost, stones, odds };
}
export function transact(
    s: GearState,
    level: number,
    revision: number,
    id: number,
    action: Action,
    random = Math.random,
    card?: Stat,
) {
    const reject = (message: string) => ({ ok: false, message });
    if (revision !== s.revision) return reject('物品已更新，请重新选择');
    if (!valid(level) || level < C.unlock[action]) return reject('等级不足');
    const p = s.items.find((i) => i.id === id);
    if (!p) return reject('装备不存在');
    if(disabled(p)&&action!=='lock'&&!(action==='toggle'&&s.worn[0]===p.id))return reject('装备停用，请先重铸');
    const worn = s.worn[p.slot] === id;
    const source = s.items.find((i) => i.id === s.worn[p.slot]);
    if(action==='inherit'&&source&&disabled(source))return reject('请先重铸原件');
    const { cost, stones, odds } = quote(p, action);
    if (s.gold < cost || s.stones < stones) return reject('金币或强化石不足');
    let message = '已更新';
    switch (action) {
        case 'lock':
            p.locked = !p.locked;
            message = p.locked ? '已锁定，禁止分解' : '已解锁，可分解';
            break;
        case 'toggle':
            if (!worn && level < p.level) return reject('穿戴等级不足');
            if (worn && bagSize(s) >= C.capacity) return reject('背包已满');
            s.worn[p.slot] = worn ? 0 : id;
            break;
        case 'enhance':
            if (p.plus >= C.enhanceOdds.length) return reject('已满级');
            if (random() * 10000 < odds) {
                p.plus++;
                p.fail = 0;
                message = '强化成功';
            } else {
                p.fail = 0;
                message = '强化未成功，装备保留';
            }
            break;
        case 'inherit':
            if (
                !source ||
                worn ||
                (!source.plus && !source.enchant && !source.fail)
            )
                return reject('请先穿戴有强化或附魔的同部位装备');
            if (p.plus || p.enchant || p.fail)
                return reject('仅可继承到无强化及附魔的装备');
            p.plus = source.plus;
            p.fail = source.fail;
            if(source.recover){p.recover=true;delete source.recover;}
            p.enchant = source.enchant;
            source.plus = source.fail = 0;
            source.enchant = null;
            message = '已转移强化与附魔';
            break;
        case 'salvage':
            if (p.locked) return reject('请先解锁装备');
            if (worn) return reject('请先卸下装备');
            if (p.id === 1) return reject('初始晨风剑不可分解');
            s.items.splice(s.items.indexOf(p), 1);
            s.stones += p.quality + 1;
            message = '获得强化石 × ' + (p.quality + 1);
            break;
        case 'enchant': {
            // 旧版调用方未指定卡时，只允许使用唯一可选种类。
            const choices = C.affixes.filter(
                (k) => k !== p.enchant && s.cards[k] > 0,
            );
            const key = card ?? (choices.length === 1 ? choices[0] : undefined);
            if (!key || !C.affixes.includes(key))
                return reject('请选择一张附魔卡');
            if (key === p.enchant) return reject('已附魔相同效果');
            if (!s.cards[key]) return reject('附魔卡不足');
            s.cards[key]--;
            p.enchant = key;
            message = C.cards[key].name + '附魔成功';
            break;
        }
        case 'reroll': {
            const candidates = C.affixes.filter((k) => k !== p.affix);
            const key = candidates[Math.floor(random() * candidates.length)];
            const amount = 1 + Math.floor(random() * (p.quality + 1));
            p.affix = key;
            p.amount = amount;
            message = '获得' + C.labels[key] + '加成';
            break;
        }
        default:
            return reject('操作无效');
    }
    if (action === 'toggle' || action === 'salvage') pruneSwaps(s);
    s.gold -= cost;
    s.stones -= stones;
    s.revision++;
    return { ok: true, message };
}

// 分解产精粹：按件种类取 configs/rules.ts 的 essence 表，未接入分解事务。
export type SalvageKind = 'weapon' | 'armor' | 'fragment' | 'ore' | 'broken';
export function salvageEssence(kind: SalvageKind, region = 1) {
    const r = RULES.essence;
    if (kind === 'fragment')
        return r.fragmentByRegion[Math.min(5, Math.max(0, region - 1))];
    if (kind === 'broken') return r.brokenFragment;
    if (kind === 'ore') return r.oreSlot;
    return kind === 'weapon' ? r.weapon : r.armor;
}

// 单件售价（金币）：沿用既有公式，数值待策划确认。
export function sellValue(p: Piece) {
    const r = RULES.sell;
    return Math.max(1, Math.round((r.base + p.level * r.perLevel) * (1 + p.quality * r.perQuality)));
}

// 按品质统计可售件数与总价：锁定、初始剑与已穿戴的跳过。
export function sellSummary(s: GearState) {
    const out = [0, 0, 0, 0, 0, 0].map(() => ({ count: 0, gold: 0 }));
    for (const p of s.items) {
        if (p.locked || p.id === 1 || s.worn.includes(p.id)) continue;
        out[p.quality].count++;
        out[p.quality].gold += sellValue(p);
    }
    return out;
}

// 背包按品质批量售卖：锁定、初始剑与已穿戴的跳过。
export function sellAll(s: GearState, quality: number) {
    let count = 0;
    let gold = 0;
    const keep: Piece[] = [];
    for (const p of s.items) {
        if (p.locked || p.id === 1 || p.quality !== quality || s.worn.includes(p.id)) {
            keep.push(p);
            continue;
        }
        gold += sellValue(p);
        count++;
    }
    if (!count) return { count: 0, gold: 0 };
    s.items = keep;
    s.gold += gold;
    s.revision++;
    return { count, gold };
}
export function toggleWeapon(s: GearState, level: number = C.firstLevel) {
    const id = s.worn[0] || s.items.find((p) => p.slot === 0)?.id;
    if (id) transact(s, level, s.revision, id, 'toggle');
}
export function salvagePreview(s: GearState) {
    return s.items.filter(
        (p) =>
            p.id !== 1 &&
            !protectedGear(s, p.id) &&
            p.quality < 2 &&
            !p.locked && !disabled(p) &&
            !s.worn.includes(p.id) &&
            !p.plus &&
            !p.fail && !p.polished &&
            !p.enchant,
    );
}
export function salvageBatch(s: GearState, level: number, revision: number) {
    if (level < C.unlock.salvage || revision !== s.revision) return 0;
    const eligible = new Set(salvagePreview(s));
    if (!eligible.size) return 0;
    for (const p of eligible) s.stones += p.quality + 1;
    s.items = s.items.filter((p) => !eligible.has(p));
    s.revision++;
    return eligible.size;
}
