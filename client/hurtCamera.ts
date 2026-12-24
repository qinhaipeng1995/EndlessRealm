import type { Battle } from '../shared/battle.ts';
import { hurtAge } from './hurtFlash.ts';

const TIMES = [0, 17, 30, 65, 90, 110];
const OFFSETS = [0, -3.4, -4, 2, -0.6, 0];
const skipped = new WeakMap<Battle, number>();
const accelerated = new WeakMap<Battle, { at: number; start: number }>();

// 暂停会冻结离线计时，联机快照会替换特效对象。用战斗时刻认出同一次旧伤。
export function feedbackAge(b: Battle, blocked: boolean, onlineAge?: number, rate = 1) {
    const age = hurtAge(b);
    const at = Math.round(b.timer - age);
    if (blocked || b.hp <= 0 || b.shield > 0) {
        if (age !== Infinity) skipped.set(b, at);
        accelerated.delete(b);
        return Infinity;
    }
    if (skipped.get(b) === at) return Infinity;
    const hit = accelerated.get(b);
    if (hit) {
        const real = Math.max(0, Date.now() - hit.start);
        if ((age === Infinity || hit.at === at) && real < 150) return real;
        accelerated.delete(b);
        if (hit.at === at) {
            skipped.set(b, at);
            return Infinity;
        }
    }
    // 联机插值时刻本身不代表发生受击。只有本机倍速延长的余光可越过原效果生命周期。
    if (age === Infinity) return Infinity;
    if (rate > 1) {
        accelerated.set(b, { at, start: Date.now() - age / rate });
        return age / rate;
    }
    return onlineAge ?? age;
}

export function crowdedOrWarned(b: Battle) {
    return b.enemies.length > 24 || b.enemies.some(e => e.warning &&
        (e.boss || Math.hypot(e.x - b.player.x, e.y - b.player.y) < 230));
}

// 只保存画面偏移。红闪、镜头共用同一时刻，触控坐标和战斗状态不动。
export class HurtCamera {
    x = 0;
    y = 0;
    active = false;

    sample(b: Battle, ms: number) {
        this.x = this.y = 0;
        this.active = ms >= 0 && ms < 110;
        if (!this.active || !ms) return;
        let i = 1;
        while (ms > TIMES[i]) i++;
        const u = (ms - TIMES[i - 1]) / (TIMES[i] - TIMES[i - 1]);
        const weight = u * u * (3 - 2 * u);
        const x = OFFSETS[i - 1] + (OFFSETS[i] - OFFSETS[i - 1]) * weight;
        this.x = crowdedOrWarned(b) ? x / 2 : x;
        this.y = -this.x * 0.375;
    }
}
