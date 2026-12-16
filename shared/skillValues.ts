import { RULES as R } from '../configs/battle.ts';
import { SKILLS as S } from '../configs/skills.ts';

// 伤害为装备、转职增伤、等级同步和敌方抗性结算之前的基础值。
export const basicPower = (n: number) => R.attack + n * 6;
export const swordRange = (n: number, job: string) =>
    Math.min(210, R.range + 15 * n) + (job === '御剑使' ? 20 : 0);
export const swordSweep = (n: number) => Math.min(Math.PI, 1.05 + 0.18 * n);
export const starRange = (n: number) => S.starRange + Math.min(40, 5 * n);
export const starSplash = (n: number) => S.splash + Math.min(50, 7 * n);
export const flamePower = (n: number) => 30 + n * 14;
export const flameRadius = (n: number) => Math.min(270, 132 + n * 18);
export const boltPower = (n: number) => 25 + n * 9;
export const boltTargets = (n: number) => n + 2;
export const moonPower = (n: number) => 38 + n * 12;
export const icePower = (n: number, burst = false) =>
    (S.ice.power + S.ice.powerStep * n) * (burst ? 2 : 1);
export const iceRadius = (n: number, burst = false) =>
    Math.min(S.ice.maxRadius, S.ice.radius + S.ice.radiusStep * n) *
    (burst ? 1.5 : 1);
