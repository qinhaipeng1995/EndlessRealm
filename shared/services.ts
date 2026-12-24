import {roadside} from './expedition.ts';
import {disabled,maintenance} from './upkeep.ts';
import { GEAR as G } from '../configs/equipment.ts';
import { RECIPES as R } from '../configs/recipes.ts';
import type { Battle } from './battle.ts';
import { bagSize, pruneSwaps, restoreGear, type Piece } from './equipment.ts';
import { station } from './boundaries.ts';
import { nearbyCamp, travel } from './camps.ts';
import {
    counter,
    readShop,
    recipe,
    orderReady,
    strengthen,
    valueOf,
    verifyShop,
} from './workshop.ts';
import { recycleList } from './loadout.ts';
export type Intent = {
    verb:
        | 'repair'
        | 'recast'
        | 'sell'
        | 'dismantle'
        | 'buy'
        | 'polish'
        | 'strengthen'
        | 'order'
        | 'forge'
        | 'abyss'
        | 'bind'
        | 'port';
    key?: number;
    ids?: number[];
    amount?: number;
    path?: 'blank' | 'risk';
    destination?: string;
    confirmedSingle?: boolean;
};
export type Service = Intent & { type: 'service'; source: string; serial: number; quote: string };
export const place = (b: Battle) =>
    String(
        station(b) ||
            (b.world.spirit?.fallback && !b.world.spirit.away && b.timer < b.world.spirit.until
                ? 'fallback'
                : ''),
    );
const fingerprint = (b: Battle, a: Intent) =>
    JSON.stringify([
        a.verb, a.path, a.key, a.amount, a.destination, a.confirmedSingle,
        a.verb==='repair'||a.verb==='recast'?[b.inventory.revision,b.inventory.gold]:null,
        b.level,
        b.job,
        b.inventory.worn, b.inventory.swaps, b.extras?.[3],
        (a.ids ?? []).map((id) => b.inventory.items.find((p) => p.id === id)),
        readShop(b.inventory),
    ]);
function source(b:Battle,a:Intent){
    // 野外只承认当前区块握芯单件报价，不能借此开放其他营地服务。
    if(a.verb==='buy'&&a.key===0&&a.amount===1){
        const road=roadside(b);
        if(road?.kind===0)return 'trail:'+road.key;
    }
    return place(b);
}
export function requestService(b: Battle, intent: Intent): Service {
    return {
        ...intent,
        type: 'service',
        source: source(b,intent),
        serial: readShop(b.inventory).serial,
        quote: fingerprint(b, intent),
    };
}
export function protectedReason(b: Battle, p: Piece) {
    return p.id === 1
        ? '初始武器受保护'
        : p.locked
          ? '请先解锁'
          : b.inventory.worn.includes(p.id)
            ? '请先卸下'
            : '';
}
export function eligible(b: Battle) {
    return recycleList(b.inventory, b.level, b.job, false, -1);
}
const valid = (n: unknown, max: number) =>
    typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max;
const stale = '报价已失效，请重新选择';
export function applyService(b: Battle, a: Service, random = Math.random): string {
    const inv = b.inventory;
    const local = source(b,a);
    if (!b.hp || !local || local !== a.source || (local === 'fallback' && a.verb !== 'port'))
        return '请前往营地或当前首领精灵';
    if (
        a.ids !== undefined &&
        (!Array.isArray(a.ids) ||
            a.ids.length > 40 ||
            !a.ids.every((n) => valid(n, Number.MAX_SAFE_INTEGER)) ||
            new Set(a.ids).size !== a.ids.length)
    )
        return stale;
    if (a.serial !== readShop(inv).serial || a.quote !== fingerprint(b, a)) return stale;
    const next = restoreGear(inv),
        m = counter(next);
    if (!Number.isSafeInteger(m.serial + 1) || !Number.isSafeInteger(next.revision + 1))
        return stale;
    const ids = a.ids ?? [],
        selected = next.items.filter((p) => ids.includes(p.id)),
        p = selected[0];
    if (selected.length !== ids.length) return stale;
    const r = recipe(a.key ?? -1);
    switch (a.verb) {
        case 'repair':
        case 'recast': {
            if(!p||p.slot!==0||p.id===1||ids.length!==1)return '请选择一把可保养的武器';
            const q=maintenance(p);
            if(!q.fee||q.broken!==(a.verb==='recast'))return stale;
            if(next.gold<q.fee)return '金币不足';
            if(m.supply[0]<q.cores)return '握芯不足，请向商人购买';
            next.gold-=q.fee;
            m.supply[0]-=q.cores;
            delete p.used;
            delete p.usedMs;
            break;
        }
        case 'bind': {
            const c = nearbyCamp(b);
            if (!c) return '请先进入营地';
            b.world.boundCamp = c.key;
            break;
        }
        case 'port':
            if (typeof a.destination !== 'string' || !travel(b, a.destination))
                return '营地不可用，请另选目的地';
            break;
        case 'sell':
        case 'dismantle': {
            if (b.level < 3 || !p) return '3 级起可处理闲置装备';
            const batch = ids.length === 1 && a.confirmedSingle === true ? null : new Set(eligible(b).map((t) => t.id));
            let sum = 0;
            for (const item of selected) {
                const why = protectedReason(b, item);
                if (why) return why;
                if(disabled(item)&&(batch||a.verb==='sell'||a.confirmedSingle!==true))return '待重铸原件受保护，请逐件确认分解';
                if (batch && !batch.has(item.id)) return '含保护或高品质装备，请逐件确认';
                sum += valueOf(item, a.verb);
            }
            if (a.verb === 'sell') next.gold += sum;
            else m.essence += sum;
            next.items = next.items.filter((t) => !ids.includes(t.id));
            pruneSwaps(next);
            break;
        }
        case 'abyss':
            if (!valid(a.key, 2)) return stale;
            m.abyss = a.key!;
            break;
        case 'buy': {
            if (!r || !valid(a.amount, 999) || !a.amount) return '购买数量无效';
            const cost = a.amount * R.price;
            if (next.gold < cost) return '金币不足';
            next.gold -= cost;
            m.supply[r.index] += a.amount;
            break;
        }
        case 'order':
            if (!r?.high || !Object.values(b.world.completed ?? {}).some(Boolean))
                return '请先完成一次营地巡查';
            if (m.order) return '请先完成已接取的委托';
            m.order = { key: r.key, mask: 0 };
            break;
        case 'forge': {
            if (!r || b.level < 3 || next.next < 2 || next.starterPending)
                return '请先领取 3 级初始武器';
            if (bagSize(next) >= G.capacity) return '背包已满，请空出一格';
            if (
                !orderReady(m, r) ||
                (r.high && !Object.values(b.world.completed ?? {}).some(Boolean))
            )
                return '请先完成制作委托';
            if (next.gold < r.fee || m.supply[r.index] < r.count) return '金币或辅料不足';
            if (a.path === 'blank') {
                if (!r.high || !m.blanks[r.q - 3]) return '没有同阶装备胚';
                m.blanks[r.q - 3]--;
            } else {
                if (m.shards[r.set] < r.frags) return '碎片不足';
                m.shards[r.set] -= r.frags;
            }
            if (r.high) delete m.order;
            m.supply[r.index] -= r.count;
            next.gold -= r.fee;
            next.items.push({
                id: next.next++,
                slot: r.slot,
                set: r.set,
                quality: r.q,
                level: b.level,
                ...(r.armor ? { armor: r.armor } : {}),
                plus: 0,
                fail: 0,
                affix: G.affixes[Math.floor(random() * 3)],
                amount: 1 + Math.floor(random() * (r.q + 1)),
                enchant: null,
            });
            break;
        }
        case 'polish':
        case 'strengthen': {
            if (!p || ids.length !== 1 || b.level < G.unlock.enhance) return '10 级起可强化';
            if(disabled(p))return '请先重铸原件';
            if (a.verb === 'polish') {
                if (p.polished) return '已打磨过这件装备';
                if (next.stones < 3) return '还需 ' + (3 - next.stones) + ' 晶石';
                next.stones -= 3;
                p.polished = true;
                break;
            }
            if (p.plus >= G.enhanceOdds.length) return '已满级';
            const { gold, essence, odds, adventure } = strengthen(p, a.path === 'risk');
            if (next.gold < gold || m.essence < essence)
                return next.gold < gold ? '金币不足' : '精粹不足，请找分解师';
            next.gold -= gold;
            m.essence -= essence;
            p.fail = 0; // 兼容旧档字段，不再累积失败。
            if (p.recover) {
                p.plus++;
                delete p.recover;
            } else if (random() * 10000 < odds) {
                p.plus++;
            } else {
                if (adventure) {
                    p.plus--;
                    p.recover = true;
                }
            }
            break;
        }
        default:
            return '未知服务';
    }
    m.serial++;
    next.revision++;
    if (!Number.isSafeInteger(next.gold) || !Number.isSafeInteger(next.next))
        return '资产数量已达上限';
    try {
        verifyShop(m);
    } catch {
        return '材料数量已达上限';
    }
    if(a.verb==='strengthen')b.milestones=(b.milestones??0)|1;
    b.inventory = next;
    b.hp = Math.min(b.hp, b.maxHealth);
    b.checkpoint++;
    return '';
}
