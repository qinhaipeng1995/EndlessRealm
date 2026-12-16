import { regionTrait, type Enemy } from '../shared/waves.ts';

export function regionForm(e: Enemy) {
    const variant = e.variant;
    if (!variant || e.boss || regionTrait(variant)?.kind !== e.kind) return 0;
    return variant === 6 && e.hp * 2 <= e.max ? 7 : variant;
}

export function regionPose(e: Enemy, time: number, reduced: boolean) {
    if (e.flash > 0) return 3;
    if (e.warning) return 2;
    if (reduced) return 0;
    return Math.sin(time * (e.kind === 'sprinter' ? 0.009 : 0.005) + e.id * 4) >
        0
        ? 1
        : 0;
}

export function regionHint(e: Enemy) {
    switch (regionForm(e)) {
        case 1:
            return '远处加速 · 用元素攻击';
        case 2:
            return e.restored
                ? '回复已用 · 用物理攻击'
                : '半血回复一次 · 用物理攻击';
        case 3:
            return '走出冰爆圈 · 用物理攻击';
        case 4:
            return '贴近喷火 · 用物理攻击';
        case 5:
            return e.followUp ? '留意第二次冲锋' : '连续冲锋 · 用元素攻击';
        case 6:
            return '紫盾 · 用元素攻击';
        case 7:
            return '蓝盾加速 · 改用物理攻击';
        default:
            return '';
    }
}
