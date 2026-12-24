import {disabled} from './upkeep.ts';
import { GEAR } from '../configs/equipment.ts';
import {
    armorName, gearPreview, wearContext, gearStats, jobName, mastery, masteryCount, pieceName,
    protectedGear, pruneSwaps, type GearState, type Piece,
} from './equipment.ts';
import { quickPreview } from './loadout.ts';

import { loadText, weigh } from './weight.ts';

export type WearCommand = { type:'gear'; verb:'toggle'; id:number; preview:string; context:string };
export type SwapCommand = { type: 'swapBack'; context?:string; old: number; preview: string };
export const swapName = (p: Piece, job: string) => jobName(pieceName(p), job);
const fingerprint = (s: GearState, level: number, job: string, id: number) =>
    quickPreview(s, level, job, 'balanced', false, id);

export function swapIssue(s: GearState, level: number, job: string, c: SwapCommand) {
    const pair = protectedGear(s, c.old);
    const old = s.items.find(p => p.id === c.old);
    if(old&&disabled(old))return '请先重铸原件';
    if (!pair?.current || !old || pair.current !== s.worn[old.slot] ||
        c.preview !== fingerprint(s, level, job, c.old)) return '本次换装记录已失效';
    const now = s.items.find(p => p.id === pair.current);
    if (!now || now.slot !== old.slot) return '装备已变化';
    if (now.locked) return '请先解锁当前装备';
    if (level < old.level || level < GEAR.firstLevel) return '穿戴等级不足';
    if (!Number.isSafeInteger(s.revision + 1)) return '装备版本已达上限';
    return '';
}

export function applySwap(s: GearState, level: number, job: string, c: SwapCommand) {
    const error = swapIssue(s, level, job, c);
    if (error) return error;
    const pair = protectedGear(s, c.old)!;
    s.worn[pair.slot] = pair.old;
    pruneSwaps(s);
    s.revision++;
    return '';
}

export function swapView(s: GearState, level: number, job: string, id: number, steps=0) {
    const pair = s.swaps?.find(p => p.current && (p.current === id || p.old === id));
    if (!pair) return;
    const old = s.items.find(p => p.id === pair.old);
    const now = s.items.find(p => p.id === pair.current);
    if (!old || !now || s.worn[old.slot] !== now.id) return;
    return comparison(s,level,job,steps,now,old,false);
}

// 有负重取舍的手动穿戴复用对比画面，提交普通穿戴命令，不创建换回记录。
export function loadView(s: GearState, level: number, job: string, id: number, steps=0) {
    const item = s.items.find(p=>p.id===id);
    if (!item || s.worn[item.slot]===id || item.level>level) return;
    const now = s.items.find(p=>p.id===s.worn[item.slot]);
    const {loss,held} = weigh(s,item,job);
    if (now && (loss || held)) return comparison(s,level,job,steps,now,item,true);
}

export function viewIssue(s: GearState, level:number, job:string, steps:number, v:SwapView) {
    const c = v.command;
    if (c.context !== wearContext(job,level,steps)) return '角色已变化，请重新比较';
    if (c.type==='swapBack') return swapIssue(s,level,job,c);
    return c.preview===gearPreview(s,c.id) ? '' : '装备状态已变化，请重新比较';
}

function comparison(s:GearState,level:number,job:string,steps:number,now:Piece,old:Piece,manual:boolean) {
    const context = wearContext(job,level,steps);
    const command: WearCommand | SwapCommand = manual
        ? {type:'gear',verb:'toggle',id:old.id,preview:gearPreview(s,old.id),context}
        : {type:'swapBack',old:old.id,preview:fingerprint(s,level,job,old.id),context};
    const w = weigh(s,old,job);
    const future = {...s, worn:s.worn.slice()};
    future.worn[old.slot] = old.id;
    const changes: string[] = [];
    for (const set of new Set([old.set, now.set])) {
        const tier = (v: GearState) => {
            const count = s.items.filter(p => p.set === set && v.worn[p.slot] === p.id).length;
            return GEAR.setBonus.filter(n => n <= count).pop() ?? 0;
        };
        const a = tier(s), b = tier(future);
        if (a !== b) changes.push(GEAR.sets[set] + ' ' + a + '→' + b + '件');
    }
    const a = masteryCount(s, job), b = masteryCount(future, job);
    const trained = armorName(mastery(job)) + '精通 ' + a + (a === b ? '/4 不变' : '→' + b + '/4');
    return {
        command, now, old, job, manual, weight:loadText(w.before,w.after,job,steps), loss:w.loss, held:w.held, before:gearStats(s, job), after:gearStats(future, job),
        bonus: changes.join(' · ') || '套装奖励不变', trained,
        message: (manual?'已穿上':'已换回') + swapName(old,job), returned:swapName(now,job) + '已放回背包',
    };
}
export type SwapView = NonNullable<ReturnType<typeof swapView>>;
