import { WAVES } from '../../configs/waves.ts';
import type { Enemy } from '../../shared/waves.ts';

const TITLES = { king: '震地', elder: '裂地', queen: '星落' };
const species = (e: Enemy) =>
    e.kind === 'queen' ? 'queen' : e.kind === 'elder' ? 'elder' : 'king';

// 已经显示的普通预警在半血后仍按普通判定结束。战斗区域以发招瞬间为准。
export function bossPose(e: Enemy) {
    if (!e.boss) return -1;
    const i = e.kind === 'queen' ? 2 : e.kind === 'elder' ? 1 : 0;
    if (e.warning) {
        // 果冻王落地前先举臂，复用原本的起跳帧。
        if (e.kind === 'king' && e.warning.left <= 260) return i + 3;
        if (
            e.enraged &&
            (e.warning.powered ?? e.warning.radius > WAVES.attacks[species(e)].radius) &&
            e.warning.left > e.warning.total * 0.48
        )
            return i + 6;
        return i;
    }
    if (e.strike) return i + 3;
    if (e.enraged) return i + 6;
    return -1;
}
export function phaseText(e: Enemy) {
    const mark = e.warning;
    if (mark) {
        const n = 1 + (mark.extras?.length ?? 0);
        // 老存档只保存判定半径，按发招数据恢复阶段文案。
        const powered = mark.powered ?? mark.radius > WAVES.attacks[species(e)].radius;
        return (
            (powered ? '强化' : '') +
            TITLES[species(e)] +
            (n > 1 ? ' ×' + n : '') +
            ' · ' +
            (Math.ceil(mark.left / 100) / 10).toFixed(1) +
            ' 秒'
        );
    }
    if (e.strike) return TITLES[species(e)] + ' · 收招';
    return e.enraged ? '狂暴 · 范围扩大' : '半血进入狂暴';
}
