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
export const boltTargets = (n: number) => Math.min(8, n + 2);
export const moonPower = (n: number) => 38 + n * 12;
export const icePower = (n: number, burst = false) =>
    (S.ice.power + S.ice.powerStep * n) * (burst ? 2 : 1);
export const iceRadius = (n: number, burst = false) =>
    Math.min(burst ? 90 : S.ice.maxRadius, S.ice.radius + S.ice.radiusStep * n) *
    (burst ? 1.5 : 1);
