import type { Enemy, EnemyKind } from '../../shared/waves.ts';

type Motion = { lift: number; squash: number; tilt: number; offset: number };
const POSES = new WeakMap<Enemy, Motion>();
const PERIOD: Record<EnemyKind, number> = {
    jelly: 872,
    sprinter: 532,
    shell: 1200,
    spark: 1520,
    ram: 610,
    guard: 936,
    king: 1320,
    elder: 1660,
    queen: 1940,
};
const TAU = Math.PI * 2;

// 返回当前帧姿态，渲染端当帧消费。全程使用世界时钟，切屏、重连无需补模拟。
export function monsterMotion(
    e: Enemy,
    time: number,
    face: number,
    quiet: boolean,
): Motion {
    let pose = POSES.get(e);
    if (!pose) {
        pose = { lift: 0, squash: 0, tilt: 0, offset: 0 };
        POSES.set(e, pose);
    }
    const mark = e.warning;
    let lift = 0,
        squash = 0,
        tilt = 0,
        offset = 0;
    if (mark) {
        // 冲锋最后 200 毫秒由战斗层实际移动，视觉层全程锁定地面锚点。
        const t = Math.max(
            0,
            Math.min(1, 1 - mark.left / Math.max(1, mark.total)),
        );
        const tension = t * (2 - t);
        switch (mark.type) {
            case 'dash':
                squash = mark.left > 200 ? 0.15 * tension : -0.055;
                tilt = mark.left > 200 ? -0.095 * tension : 0.19;
                break;
            case 'shot':
                squash = -0.095 * tension;
                tilt = -0.11 * tension;
                break;
            case 'slam':
                squash = 0.17 * tension;
                break;
            case 'fault':
                squash = 0.052 * tension;
                tilt = 0.075 * tension;
                break;
            case 'star':
                squash = -0.08 * tension;
                tilt = -0.055 * tension;
                break;
        }
    } else {
        const kind =
            e.boss && e.kind !== 'elder' && e.kind !== 'queen'
                ? 'king'
                : e.kind;
        const phase = (time / PERIOD[kind] + Math.abs(e.id) * 0.381966) % 1;
        const stride = Math.sin(TAU * phase);
        switch (kind) {
            case 'jelly':
            case 'sprinter':
            case 'king': {
                const rabbit = kind === 'sprinter',
                    heavy = kind === 'king';
                const flight = rabbit ? 0.74 : heavy ? 0.4 : 0.58;
                if (phase < flight) {
                    const t = phase / flight;
                    const arch = 4 * t * (1 - t);
                    lift = arch * (rabbit ? 13 : heavy ? 3 : 6);
                    squash = -arch * (rabbit ? 0.074 : 0.032);
                    tilt = (2 * t - 1) * arch * (rabbit ? 0.22 : 0.09);
                } else {
                    const t = (phase - flight) / (1 - flight);
                    squash =
                        4 *
                        t *
                        (1 - t) *
                        (rabbit ? 0.115 : heavy ? 0.04 : 0.082);
                }
                break;
            }
            case 'shell':
            case 'elder':
                tilt = stride * (kind === 'elder' ? 0.026 : 0.056);
                lift = stride * stride * (kind === 'elder' ? 0.6 : 1.5);
                break;
            case 'spark':
            case 'queen':
                lift = kind === 'queen' ? 5 + 3 * stride : 7 + 4 * stride;
                tilt =
                    (kind === 'queen' ? 0.045 : 0.105) * Math.cos(TAU * phase);
                break;
            case 'guard':
                lift = Math.abs(stride) * 2.5;
                tilt = stride * 0.07;
                squash = 0.032 * (1 - Math.abs(stride));
                break;
            case 'ram':
                lift = stride * stride * 3.2;
                tilt = 0.065 + 0.05 * stride;
                squash = 0.05 - 0.068 * stride * stride;
                break;
        }
        if (e.elite && !e.boss) {
            lift *= 0.8;
            tilt *= 0.72;
        }
        if (quiet && !e.boss) {
            lift *= 0.72;
            tilt *= 0.5;
        }
    }
    if (e.flash > 0) {
        const t = 1 - Math.min(1, e.flash / 165);
        const shock = 4 * t * (1 - t) * (e.boss ? 0.32 : e.elite ? 0.65 : 1);
        squash += (0.14 - squash) * shock;
        tilt -= shock * 0.105;
        if (!mark) {
            lift *= 1 - shock;
            offset = -shock * (quiet ? 1.6 : 3);
            if (e.kind === 'jelly' && !e.boss && !quiet) {
                // 与职业模型共用 165ms 的阻尼波形，前半压扁，后半上弹。
                const spring = Math.sin(t * TAU) * (1 - t);
                squash = Math.max(-0.15, Math.min(0.15, squash * (1 - shock) + spring * 0.2));
                lift += Math.max(0, -spring) * 13;
            }
        }
    }
    pose.lift = lift;
    pose.squash = squash;
    pose.tilt = tilt * face;
    pose.offset = offset === 0 ? 0 : offset * face;
    return pose;
}
