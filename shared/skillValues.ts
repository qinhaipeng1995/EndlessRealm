import { RULES as R } from '../configs/battle.ts';
import { SKILLS as S } from '../configs/skills.ts';

// 伤害为装备、转职增伤、等级同步和敌方抗性结算之前的基础值。
export const basicPower = (n: number) => R.attack + n * 6;
export const swordRange = (n: number, job: string) =>
    Math.min(165, R.range + 8 * n) + (job === '御剑使' ? 25 : 0);
export const swordSweep = (n: number) => Math.min(Math.PI / 2, (75 + 3 * n) * Math.PI / 180);
export const starRange = (n: number) => S.starRange + Math.min(20, 4 * n);
export const starSplash = (n: number) => S.splash + Math.min(21, 4 * n);
export const flamePower = (n: number) => 30 + n * 14;
export const flameRadius = (n: number) => Math.min(190, 140 + n * 10);
export const boltPower = (n: number) => 25 + n * 9;
export type Recipe = typeof S.fusion.recipes[number];
// 四个原技只能形成三种互不重叠的完整搭配。只记偏好，等级永远从原技推导。
export function groupOf(id:number) {
    return S.fusion.groups.findIndex(g=>(g as readonly number[]).includes(id));
}
export function eligible(ranks: readonly number[],id:number) {
    const r=S.fusion.recipes[id];
    return r ? fusionTier(ranks[r.source],ranks[r.carrier]) : 0;
}
export function activeGroup(ranks: readonly number[], preferred?:number) {
    const present=(group:number)=>S.fusion.groups[group]?.some(i=>eligible(ranks,i));
    if(preferred!==undefined && Number.isInteger(preferred) && present(preferred))return preferred;
    return S.fusion.groups.findIndex((_,i)=>present(i));
}
export function activeIds(ranks: readonly number[], group:number) {
    return (S.fusion.groups[group]??[]).filter(i=>eligible(ranks,i));
}

// 两项等级是唯一依据，预览和实战共用。原招超过五级时只封顶附加威力。
export function fusionTier(source: number, carrier: number): number {
    const n = Math.min(source, carrier);
    const levels = S.fusion.thresholds;
    for (let i: number = levels.length; i > 0; i--)
        if (n >= levels[i - 1]) return i;
    return 0;
}
export function fusionPower(recipe: Recipe, source: number, tier: number, carrier = source) {
    if (!tier) return 0;
    const n = Math.min(source, S.fusion.thresholds[2]);
    const base = recipe.source === 0 ? flamePower(n) : boltPower(n);
    return Math.floor(base * (Math.min(source, carrier) === 2 ? recipe.early : recipe.bonus[tier - 1]) / 10000);
}
export const boltTargets = (n: number) => Math.min(8, n + 2);
export const moonPower = (n: number) => 38 + n * 12;
export const icePower = (n: number, burst = false) =>
    (S.ice.power + S.ice.powerStep * n) * (burst ? 2 : 1);
export const iceRadius = (n: number, burst = false) =>
    Math.min(burst ? 90 : S.ice.maxRadius, S.ice.radius + S.ice.radiusStep * n) *
    (burst ? 1.5 : 1);
